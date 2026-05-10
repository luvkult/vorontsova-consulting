import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { formatSlotRange } from "@/lib/slot-format";
import { logAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Daily/hourly cron — sends 24h reminder + 1h "starts soon" with roomUrl.
// Idempotent via reminded24h / reminded1h booleans on BookingSlot.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, reason: "no-secret" }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, reason: "unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const window24h = new Date(now.getTime() + 24 * 60 * 60_000);
  const window1h = new Date(now.getTime() + 60 * 60_000);

  // 24h reminders
  const dueDay = await prisma.bookingSlot.findMany({
    where: {
      status: "BOOKED",
      reminded24h: false,
      startAt: { gt: now, lte: window24h },
    },
    include: {
      attendee: { select: { name: true, email: true } },
      host: { select: { name: true, email: true } },
    },
    take: 200,
  });

  for (const slot of dueDay) {
    const range = formatSlotRange(slot.startAt, slot.durationMin);
    if (slot.attendee?.email) {
      await sendEmail({
        to: slot.attendee.email,
        subject: `Завтра встреча: ${range}`,
        html: `<p>Напоминаем: завтра у вас встреча с ${slot.host.name ?? "ментором"} — ${range}.</p>`,
        text: `Завтра встреча: ${range}`,
      }).catch((e) => console.error("[notify] 24h attendee", e));
    }
    if (slot.host?.email) {
      await sendEmail({
        to: slot.host.email,
        subject: `Завтра встреча с ученицей: ${range}`,
        html: `<p>Напоминаем: завтра встреча ${range} c ${slot.attendee?.name ?? "ученицей"}.</p>`,
        text: `Завтра встреча: ${range}`,
      }).catch((e) => console.error("[notify] 24h host", e));
    }
    await prisma.bookingSlot.update({ where: { id: slot.id }, data: { reminded24h: true } });
    await logAuditEvent({
      eventType: "booking.reminder.24h",
      targetType: "BookingSlot",
      targetId: slot.id,
    });
  }

  // 1h reminders + room URL
  const due1h = await prisma.bookingSlot.findMany({
    where: {
      status: "BOOKED",
      reminded1h: false,
      startAt: { gt: now, lte: window1h },
    },
    include: {
      attendee: { select: { name: true, email: true } },
      host: { select: { name: true, email: true } },
    },
    take: 200,
  });

  for (const slot of due1h) {
    const range = formatSlotRange(slot.startAt, slot.durationMin);
    const room = slot.wherebyRoomUrl;
    if (slot.attendee?.email) {
      await sendEmail({
        to: slot.attendee.email,
        subject: `Через час встреча: ${range}`,
        html: `
          <p>Через час начинается встреча с ${slot.host.name ?? "ментором"}.</p>
          ${room ? `<p><a href="${room}">Открыть видео-комнату</a></p>` : "<p>Ссылка на комнату придёт от куратора.</p>"}
        `,
        text: `Через час встреча. ${room ?? ""}`,
      }).catch((e) => console.error("[notify] 1h attendee", e));
    }
    if (slot.host?.email) {
      await sendEmail({
        to: slot.host.email,
        subject: `Через час встреча с ${slot.attendee?.name ?? "ученицей"}`,
        html: `
          <p>Через час встреча с ${slot.attendee?.name ?? "ученицей"} — ${range}.</p>
          ${room ? `<p><a href="${room}">Открыть видео-комнату</a></p>` : ""}
        `,
        text: `Через час встреча. ${room ?? ""}`,
      }).catch((e) => console.error("[notify] 1h host", e));
    }
    await prisma.bookingSlot.update({ where: { id: slot.id }, data: { reminded1h: true } });
    await logAuditEvent({
      eventType: "booking.reminder.1h",
      targetType: "BookingSlot",
      targetId: slot.id,
    });
  }

  // Mark past BOOKED as COMPLETED so analytics can count attended sessions.
  await prisma.bookingSlot.updateMany({
    where: {
      status: "BOOKED",
      startAt: { lte: new Date(now.getTime() - 60 * 60_000) },
    },
    data: { status: "COMPLETED" },
  });

  return NextResponse.json({
    ok: true,
    notified24h: dueDay.length,
    notified1h: due1h.length,
  });
}
