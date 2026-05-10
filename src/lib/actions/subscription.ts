"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { recordConsent } from "@/lib/consent-log";
import { logAuditEvent } from "@/lib/audit";
import { rateLimitWithCleanup } from "@/lib/rate-limit";
import { headers } from "next/headers";
import { createPayment } from "@/lib/yookassa";
import { CLUB_PLAN } from "@/lib/subscription";

const subscribeSchema = z.object({
  consent: z.literal("on", { message: "Без согласия оплатить нельзя" }),
  // Отдельный consent на recurring per ФЗ-376 (15.10.2025, действует с 01.03.2026).
  consentRecurring: z.literal("on", {
    message: "Без согласия на регулярное списание подписку нельзя оформить",
  }),
});

export type SubscribeState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"consent" | "consentRecurring", string>>;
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

// =============================================================================
// SUBSCRIBE — first payment + save_payment_method
// =============================================================================

export async function subscribeToClubAction(
  _prev: SubscribeState | undefined,
  fd: FormData,
): Promise<SubscribeState> {
  const session = await requireAuth("/club/subscribe");
  const userId = (session.user as { id?: string }).id as string;
  const email = (session.user as { email?: string | null }).email as string;
  const ip = await clientIp();

  const rl = rateLimitWithCleanup(`club-subscribe:${userId}:${ip}`, 4, 600);
  if (!rl.allowed) {
    return { error: `Слишком много попыток. Подождите ${Math.ceil(rl.resetIn / 60)} мин.` };
  }

  const parsed = subscribeSchema.safeParse({
    consent: fd.get("consent"),
    consentRecurring: fd.get("consentRecurring"),
  });
  if (!parsed.success) {
    return {
      error: "Подтвердите оба согласия",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])),
    };
  }

  // Reuse an existing INCOMPLETE/PAST_DUE row for retries; otherwise new row.
  let sub = await prisma.subscription.findFirst({
    where: { userId, status: { in: ["INCOMPLETE", "EXPIRED", "CANCELED"] } },
    orderBy: { createdAt: "desc" },
  });
  if (!sub) {
    sub = await prisma.subscription.create({
      data: { userId, plan: CLUB_PLAN.id, status: "INCOMPLETE", amountRub: CLUB_PLAN.amountRub },
    });
  } else if (sub.status !== "INCOMPLETE") {
    sub = await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: "INCOMPLETE", canceledAt: null, cancelReason: null, failedChargeCount: 0 },
    });
  }

  await recordConsent({ userId, email, consentType: "PRIVACY" });
  await recordConsent({ userId, email, consentType: "RECURRING" });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true, name: true },
  });

  let confirmationUrl: string;
  try {
    const payment = await createPayment({
      amountRub: CLUB_PLAN.amountRub,
      description: `${CLUB_PLAN.title} — первая оплата`,
      returnUrl: `${publicAppUrl()}/club?subscribed=1`,
      metadata: { subscriptionId: sub.id, userId, kind: "subscription_initial" },
      receipt: {
        customer: user?.phone ? { email, phone: user.phone } : { email },
        items: [
          {
            description: "Подписка «Клуб выпускниц» — 30 дней",
            quantity: "1.00",
            amount: { value: CLUB_PLAN.amountRub.toFixed(2), currency: "RUB" },
            vat_code: 1,
            payment_mode: "full_payment",
            payment_subject: "service",
          },
        ],
      },
      // ФЗ-376 backed by RECURRING consent above.
      savePaymentMethod: true,
    });
    confirmationUrl = payment.confirmationUrl;
    if (!payment.mocked) {
      // Real ЮKassa — wait for webhook to flip status to ACTIVE.
    } else {
      // Mock mode: simulate immediate success so UX flow is testable end-to-end.
      const start = new Date();
      const end = new Date(start.getTime() + CLUB_PLAN.periodDays * 24 * 60 * 60 * 1000);
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          status: "ACTIVE",
          paymentMethodId: `mock_method_${userId.slice(-8)}`,
          currentPeriodStart: start,
          currentPeriodEnd: end,
          lastChargeAt: start,
        },
      });
      await prisma.subscriptionInvoice.create({
        data: {
          subscriptionId: sub.id,
          paymentId: payment.id,
          amountRub: CLUB_PLAN.amountRub,
          status: "SUCCEEDED",
          periodStart: start,
          periodEnd: end,
          paidAt: start,
        },
      });
    }
  } catch (e) {
    console.error("[subscribe] payment failed", e);
    return { error: "Не удалось создать платёж. Попробуйте ещё раз через минуту." };
  }

  await logAuditEvent({
    userId,
    eventType: "subscription.subscribe_initiated",
    targetType: "Subscription",
    targetId: sub.id,
  });

  redirect(confirmationUrl);
}

// =============================================================================
// CANCEL — one-click electronic refusal (ФЗ-376 requirement)
// =============================================================================

export async function cancelSubscriptionAction(reason?: string) {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;

  const sub = await prisma.subscription.findFirst({
    where: { userId, status: { in: ["ACTIVE", "PAST_DUE", "INCOMPLETE"] } },
    orderBy: { createdAt: "desc" },
  });
  if (!sub) return { ok: false, error: "Активной подписки не найдено" };

  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      status: "CANCELED",
      canceledAt: new Date(),
      cancelReason: reason?.slice(0, 240) ?? null,
    },
  });
  await logAuditEvent({
    userId,
    eventType: "subscription.canceled",
    targetType: "Subscription",
    targetId: sub.id,
    metadata: { reason: reason ?? "" },
  });
  revalidatePath("/account/subscription");
  return { ok: true };
}
