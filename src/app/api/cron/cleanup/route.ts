import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Daily cron — purge expired temporary records. TTLs picked per research:
//  • password-reset tokens: 1 h after expiresAt → consensus 15-60 min
//  • email-verification PendingRegistration: 24 h
//  • unverified User stubs (no passwordHash, no purchases): 30 d
//  • WebhookEvent rows: 30 d (idempotency window)
//  • PENDING CoursePurchase: 24 h auto-EXPIRE
//  • CANCELED Subscription rows past their period: mark EXPIRED
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, reason: "no-secret" }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, reason: "unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const result = {
    passwordResets: 0,
    pendingRegistrations: 0,
    unverifiedUsers: 0,
    webhookEvents: 0,
    expiredPurchases: 0,
    expiredSubscriptions: 0,
  };

  // 1. Password-reset tokens — anything expired > 1 h ago.
  const prCutoff = new Date(now.getTime() - HOUR_MS);
  const pr = await prisma.passwordResetRequest.deleteMany({
    where: { expiresAt: { lt: prCutoff } },
  });
  result.passwordResets = pr.count;

  // 2. PendingRegistration — anything past its expiresAt.
  const pendReg = await prisma.pendingRegistration.deleteMany({
    where: { expiresAt: { lt: now } },
  });
  result.pendingRegistrations = pendReg.count;

  // 3. Unverified User stubs — created ≥ 30 d ago, never set a password,
  //    have no purchases / subscriptions / bookings → safe to delete.
  const userCutoff = new Date(now.getTime() - 30 * DAY_MS);
  const stale = await prisma.user.findMany({
    where: {
      createdAt: { lt: userCutoff },
      passwordHash: null,
      emailVerified: null,
      purchases: { none: {} },
      subscriptions: { none: {} },
      attendedSlots: { none: {} },
    },
    select: { id: true },
    take: 200,
  });
  if (stale.length > 0) {
    const del = await prisma.user.deleteMany({ where: { id: { in: stale.map((u) => u.id) } } });
    result.unverifiedUsers = del.count;
  }

  // 4. WebhookEvent — idempotency window 30 d.
  const whCutoff = new Date(now.getTime() - 30 * DAY_MS);
  const wh = await prisma.webhookEvent.deleteMany({ where: { receivedAt: { lt: whCutoff } } });
  result.webhookEvents = wh.count;

  // 5. PENDING CoursePurchase older than 24 h → EXPIRED.
  const purgeCutoff = new Date(now.getTime() - DAY_MS);
  const exp = await prisma.coursePurchase.updateMany({
    where: { status: "PENDING", createdAt: { lt: purgeCutoff } },
    data: { status: "EXPIRED" },
  });
  result.expiredPurchases = exp.count;

  // 6. CANCELED Subscription whose period ended → EXPIRED.
  const expSubs = await prisma.subscription.updateMany({
    where: {
      status: "CANCELED",
      currentPeriodEnd: { lt: now },
    },
    data: { status: "EXPIRED" },
  });
  result.expiredSubscriptions = expSubs.count;

  await logAuditEvent({
    eventType: "cron.cleanup",
    targetType: "System",
    metadata: result as never,
  });

  return NextResponse.json({ ok: true, ...result });
}
