import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { chargeSavedPaymentMethod } from "@/lib/yookassa";
import { logAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";
// Don't pre-render — must run with live DB on every invocation.
export const dynamic = "force-dynamic";

const MAX_RETRIES = 3;

// Daily cron — set in cloud.ru cron / GitHub Actions schedule:
//   curl -H "Authorization: Bearer $CRON_SECRET" https://vika.app/api/cron/subscription-charge
// Charges subscriptions whose currentPeriodEnd has passed (or never started for INCOMPLETE).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, reason: "no-secret" }, { status: 500 });
  const authz = req.headers.get("authorization");
  if (authz !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, reason: "unauthorized" }, { status: 401 });
  }

  const now = new Date();
  // ACTIVE subscriptions whose period ended → charge again.
  // PAST_DUE → retry up to MAX_RETRIES times. Beyond that → EXPIRED, access lost.
  const due = await prisma.subscription.findMany({
    where: {
      paymentMethodId: { not: null },
      OR: [
        { status: "ACTIVE", currentPeriodEnd: { lte: now } },
        { status: "PAST_DUE", failedChargeCount: { lt: MAX_RETRIES } },
      ],
    },
    include: { user: { select: { email: true, phone: true, name: true } } },
    take: 100,
  });

  const results: Array<{ id: string; charged: boolean; reason?: string }> = [];

  for (const sub of due) {
    // ФЗ-376 guard — skip cancelled subscriptions even if status row hasn't flipped.
    if (sub.canceledAt && sub.currentPeriodEnd && sub.currentPeriodEnd <= now) {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: "EXPIRED" },
      });
      results.push({ id: sub.id, charged: false, reason: "canceled" });
      continue;
    }
    if (!sub.paymentMethodId) {
      results.push({ id: sub.id, charged: false, reason: "no-method" });
      continue;
    }

    try {
      const charge = await chargeSavedPaymentMethod({
        amountRub: sub.amountRub,
        description: `Клуб выпускниц — продление подписки`,
        paymentMethodId: sub.paymentMethodId,
        metadata: { subscriptionId: sub.id, userId: sub.userId, kind: "recurring" },
        receipt: {
          customer: sub.user.phone
            ? { email: sub.user.email, phone: sub.user.phone }
            : { email: sub.user.email },
          items: [
            {
              description: "Доступ к клубу выпускниц на 30 дней",
              quantity: "1.00",
              amount: { value: sub.amountRub.toFixed(2), currency: "RUB" },
              vat_code: 1,
              payment_mode: "full_payment",
              payment_subject: "service",
            },
          ],
        },
      });
      // Webhook will finalize the subscription state with actual paymentId. We
      // optimistically advance period only if the gateway already returned succeeded
      // (mock mode / instant capture).
      if (charge.status === "succeeded" && charge.paid) {
        const start = sub.currentPeriodEnd && sub.currentPeriodEnd > now ? sub.currentPeriodEnd : now;
        const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
        await prisma.subscription.update({
          where: { id: sub.id },
          data: {
            status: "ACTIVE",
            currentPeriodStart: start,
            currentPeriodEnd: end,
            failedChargeCount: 0,
            lastChargeAt: now,
          },
        });
        await prisma.subscriptionInvoice.create({
          data: {
            subscriptionId: sub.id,
            paymentId: charge.id,
            amountRub: sub.amountRub,
            status: "SUCCEEDED",
            periodStart: start,
            periodEnd: end,
            paidAt: now,
          },
        });
        await logAuditEvent({
          userId: sub.userId,
          eventType: "subscription.recurring.success",
          targetType: "Subscription",
          targetId: sub.id,
        });
        results.push({ id: sub.id, charged: true });
      } else {
        results.push({ id: sub.id, charged: false, reason: charge.status });
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : "unknown";
      const nextCount = sub.failedChargeCount + 1;
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          failedChargeCount: nextCount,
          status: nextCount >= MAX_RETRIES ? "EXPIRED" : "PAST_DUE",
          lastChargeAt: now,
        },
      });
      await prisma.subscriptionInvoice.create({
        data: {
          subscriptionId: sub.id,
          amountRub: sub.amountRub,
          status: "FAILED",
          periodStart: sub.currentPeriodEnd ?? now,
          periodEnd: sub.currentPeriodEnd ?? now,
          failureReason: reason.slice(0, 240),
        },
      });
      await logAuditEvent({
        userId: sub.userId,
        eventType: "subscription.recurring.failed",
        targetType: "Subscription",
        targetId: sub.id,
        metadata: { reason, attempt: nextCount },
      });
      results.push({ id: sub.id, charged: false, reason });
    }
  }

  return NextResponse.json({ ok: true, processed: results.length, results });
}
