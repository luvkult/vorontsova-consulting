import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { isYookassaIpAllowed } from "@/lib/webhook-ip";
import { logAuditEvent } from "@/lib/audit";
import { generateToken } from "@/lib/auth-tokens";
import { sendCoursePurchaseWelcome } from "@/lib/email";

// Always Node.js runtime — Prisma not edge-safe, raw IP only via Node headers.
export const runtime = "nodejs";

type YooKassaEvent = {
  event: string;
  object: {
    id: string;
    status: string;
    amount?: { value: string; currency: string };
    metadata?: Record<string, string>;
    payment_method?: { id?: string; saved?: boolean; type?: string };
  };
};

async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export async function POST(req: Request) {
  const ip = await getClientIp();
  if (!isYookassaIpAllowed(ip)) {
    console.warn(`[yookassa webhook] rejected non-allowlisted IP: ${ip}`);
    return NextResponse.json({ ok: false, reason: "ip" }, { status: 403 });
  }

  let body: YooKassaEvent;
  try {
    body = (await req.json()) as YooKassaEvent;
  } catch {
    return NextResponse.json({ ok: false, reason: "json" }, { status: 400 });
  }
  console.info(`[yookassa webhook] event=${body?.event} id=${body?.object?.id} status=${body?.object?.status} metadata=${JSON.stringify(body?.object?.metadata ?? {})}`);
  const externalId = body?.object?.id;
  const eventType = body?.event;
  if (!externalId || !eventType) {
    console.warn(`[yookassa webhook] bad shape: ${JSON.stringify(body).slice(0, 200)}`);
    return NextResponse.json({ ok: false, reason: "shape" }, { status: 400 });
  }

  // Idempotency — duplicate deliveries hit the unique (source, externalId) and
  // we ack 200 without re-running the side effect.
  try {
    await prisma.webhookEvent.create({
      data: { source: "yookassa", externalId, eventType, payload: body as never },
    });
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "P2002") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    console.error("[yookassa webhook] persist failed", e);
    // Don't reject — we still want to attempt the side effect to avoid stuck
    // payments if WebhookEvent table is unavailable for some reason.
  }

  const purchaseId = body.object.metadata?.purchaseId;
  const subscriptionId = body.object.metadata?.subscriptionId;
  const savedMethodId = body.object.payment_method?.saved
    ? body.object.payment_method?.id ?? null
    : null;

  // SUBSCRIPTION FLOW (saved method captured) ----------------------------------
  if (subscriptionId && eventType === "payment.succeeded") {
    const sub = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (sub) {
      const start = sub.currentPeriodEnd && sub.currentPeriodEnd > new Date()
        ? sub.currentPeriodEnd
        : new Date();
      const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          status: "ACTIVE",
          paymentMethodId: savedMethodId ?? sub.paymentMethodId,
          currentPeriodStart: start,
          currentPeriodEnd: end,
          failedChargeCount: 0,
          lastChargeAt: new Date(),
        },
      });
      await prisma.subscriptionInvoice.create({
        data: {
          subscriptionId: sub.id,
          paymentId: externalId,
          amountRub: sub.amountRub,
          status: "SUCCEEDED",
          periodStart: start,
          periodEnd: end,
          paidAt: new Date(),
        },
      });
      await logAuditEvent({
        userId: sub.userId,
        eventType: "subscription.charged",
        targetType: "Subscription",
        targetId: sub.id,
      });
    }
    return NextResponse.json({ ok: true });
  }

  if (subscriptionId && eventType === "payment.canceled") {
    const sub = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (sub) {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          status: sub.status === "ACTIVE" ? "PAST_DUE" : "INCOMPLETE",
          failedChargeCount: { increment: 1 },
        },
      });
      await prisma.subscriptionInvoice.create({
        data: {
          subscriptionId: sub.id,
          paymentId: externalId,
          amountRub: sub.amountRub,
          status: "FAILED",
          periodStart: sub.currentPeriodEnd ?? new Date(),
          periodEnd: sub.currentPeriodEnd ?? new Date(),
          failureReason: "yookassa.payment.canceled",
        },
      });
    }
    return NextResponse.json({ ok: true });
  }

  // ONE-TIME COURSE PURCHASE FLOW (Phase D) ------------------------------------
  if (!purchaseId) {
    await logAuditEvent({
      eventType: `webhook.${eventType}`,
      targetType: "WebhookEvent",
      targetId: externalId,
      metadata: { reason: "no_purchase_id" },
    });
    return NextResponse.json({ ok: true });
  }

  if (eventType === "payment.succeeded") {
    const purchase = await prisma.coursePurchase.findUnique({
      where: { id: purchaseId },
      include: { user: true, course: { select: { title: true, slug: true } } },
    });
    if (purchase && purchase.status !== "PAID") {
      // If user already has a PAID purchase for the same course (re-payment,
      // refunded-then-rebought) the (userId, courseId, status) unique would
      // explode. Drop the previous PAID first so this latest purchase wins.
      await prisma.coursePurchase.deleteMany({
        where: {
          userId: purchase.userId,
          courseId: purchase.courseId,
          status: "PAID",
          NOT: { id: purchaseId },
        },
      });
      await prisma.coursePurchase.update({
        where: { id: purchaseId },
        data: {
          status: "PAID",
          paymentId: externalId,
          paidAt: new Date(),
          unlockBaseAt: new Date(),
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      });
      await logAuditEvent({
        userId: purchase.userId,
        eventType: "course.purchased",
        targetType: "CoursePurchase",
        targetId: purchase.id,
        metadata: { courseId: purchase.courseId, amountRub: purchase.amountRub },
      });

      // Welcome email + (for guest checkout) one-time set-password link.
      // Don't await heavy I/O — webhook must answer ≤10s.
      sendPurchaseWelcomeAsync(purchase).catch((e) =>
        console.error("[yookassa webhook] welcome email failed", e),
      );
    }
  } else if (eventType === "payment.canceled") {
    await prisma.coursePurchase
      .update({
        where: { id: purchaseId },
        data: { status: "EXPIRED", paymentId: externalId },
      })
      .catch(() => {});
  }

  return NextResponse.json({ ok: true });
}

type PurchaseWithRelations = {
  id: string;
  userId: string;
  user: { email: string; name: string | null; passwordHash: string | null };
  course: { title: string; slug: string };
};

async function sendPurchaseWelcomeAsync(p: PurchaseWithRelations) {
  if (!p.user.email) return;
  const needsPassword = !p.user.passwordHash;
  let token: string | undefined;
  if (needsPassword) {
    const t = generateToken();
    await prisma.passwordResetRequest.create({
      data: {
        userId: p.userId,
        tokenHash: t.hash,
        // 7-day TTL — gives the user time to actually open the email.
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    token = t.plain;
  }
  await sendCoursePurchaseWelcome({
    to: p.user.email,
    name: p.user.name ?? "",
    courseTitle: p.course.title,
    courseSlug: p.course.slug,
    needsPasswordSetup: needsPassword,
    passwordSetToken: token,
  });
}
