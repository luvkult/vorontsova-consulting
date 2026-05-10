"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth-helpers";
import { recordConsent } from "@/lib/consent-log";
import { logAuditEvent } from "@/lib/audit";
import { rateLimitWithCleanup } from "@/lib/rate-limit";
import { headers } from "next/headers";
import { createPayment } from "@/lib/yookassa";

const checkoutSchema = z.object({
  courseId: z.string().cuid(),
  name: z.string().trim().min(2).max(80),
  email: z.string().email(),
  phone: z
    .string()
    .optional()
    .transform((v) => (v ? v.replace(/[^\d+]/g, "") : v))
    .refine(
      (v) => !v || /^\+?7\d{10}$/.test(v),
      "Телефон в формате +7 (___) ___-__-__",
    ),
  consent: z.literal("on", { message: "Без согласия оплатить нельзя" }),
});

export type CheckoutState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "phone" | "consent", string>>;
  values?: { name?: string; email?: string; phone?: string };
};

async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

function publicAppUrl() {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    "http://localhost:3000"
  );
}

export async function createCheckoutAction(
  _prev: CheckoutState | undefined,
  fd: FormData,
): Promise<CheckoutState> {
  const ip = await clientIp();
  const echo = {
    name: String(fd.get("name") ?? ""),
    email: String(fd.get("email") ?? ""),
    phone: String(fd.get("phone") ?? ""),
  };

  const rl = rateLimitWithCleanup(`checkout:${ip}`, 8, 600);
  if (!rl.allowed) {
    return {
      error: `Слишком много попыток. Попробуйте через ${Math.ceil(rl.resetIn / 60)} мин.`,
      values: echo,
    };
  }

  const parsed = checkoutSchema.safeParse({
    courseId: fd.get("courseId"),
    name: fd.get("name"),
    email: fd.get("email"),
    phone: fd.get("phone"),
    consent: fd.get("consent"),
  });
  if (!parsed.success) {
    return {
      error: "Проверьте поля",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((i) => [i.path[0], i.message]),
      ),
      values: echo,
    };
  }

  const { courseId, name, email, phone } = parsed.data;
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, slug: true, title: true, priceRub: true, isPublished: true },
  });
  if (!course || !course.isPublished) {
    return { error: "Курс не найден или снят с продажи", values: echo };
  }

  const session = await getSession();
  // Guest checkout allowed — link purchase to existing User if email matches,
  // otherwise create a User stub so /account works after first sign-in via reset-password.
  let userId = session?.user
    ? ((session.user as { id?: string }).id ?? null)
    : null;
  if (!userId) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) userId = existing.id;
    else {
      const created = await prisma.user.create({
        data: { email, name, phone: phone || null, emailVerified: null },
      });
      userId = created.id;
    }
  }

  // Record privacy consent BEFORE any payment creation — required by ФЗ-152 art. 9 п. 4.
  await recordConsent({ userId, email, consentType: "PRIVACY" });

  // Create the PENDING purchase row first so webhook can find it via metadata.purchaseId.
  const purchase = await prisma.coursePurchase.create({
    data: {
      userId: userId!,
      courseId: course.id,
      status: "PENDING",
      amountRub: course.priceRub,
    },
  });

  const appUrl = publicAppUrl();
  let confirmationUrl: string;
  try {
    const payment = await createPayment({
      amountRub: course.priceRub,
      description: `Оплата курса «${course.title}»`,
      returnUrl: `${appUrl}/checkout/success?purchase=${purchase.id}`,
      metadata: { purchaseId: purchase.id, userId: userId!, courseId: course.id },
      receipt: {
        // ФФД 1.2: ЮKassa отправит чек на email клиента.
        customer: phone ? { email, phone } : { email },
        items: [
          {
            description: `Курс «${course.title}»`.slice(0, 128),
            quantity: "1.00",
            amount: { value: course.priceRub.toFixed(2), currency: "RUB" },
            // 1 = без НДС (УСН, доп. образование 85.41.9).
            vat_code: 1,
            payment_mode: "full_payment",
            // Цифровая образовательная услуга → service.
            payment_subject: "service",
          },
        ],
      },
    });
    confirmationUrl = payment.confirmationUrl;
    if (!payment.mocked) {
      await prisma.coursePurchase.update({
        where: { id: purchase.id },
        data: { paymentId: payment.id },
      });
    }
  } catch (e) {
    console.error("[checkout] create payment failed", e);
    await prisma.coursePurchase.update({
      where: { id: purchase.id },
      data: { status: "EXPIRED" },
    });
    return { error: "Не удалось создать платёж. Попробуйте ещё раз через минуту.", values: echo };
  }

  await logAuditEvent({
    userId: userId!,
    eventType: "checkout.created",
    targetType: "CoursePurchase",
    targetId: purchase.id,
    metadata: { courseId: course.id, amountRub: course.priceRub },
  });

  redirect(confirmationUrl);
}

// Mock-only: завершить оплату вручную без реальной ЮKassa (когда yookassaConfigured=false).
// Используется на /checkout/success?mock=1 чтобы локально протестировать UX без webhook'а.
export async function markPurchasePaidMock(purchaseId: string) {
  const purchase = await prisma.coursePurchase.findUnique({ where: { id: purchaseId } });
  if (!purchase || purchase.status === "PAID") return;
  await prisma.coursePurchase.update({
    where: { id: purchaseId },
    data: {
      status: "PAID",
      paidAt: new Date(),
      unlockBaseAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
  });
  await logAuditEvent({
    userId: purchase.userId,
    eventType: "course.purchased.mock",
    targetType: "CoursePurchase",
    targetId: purchase.id,
  });
}
