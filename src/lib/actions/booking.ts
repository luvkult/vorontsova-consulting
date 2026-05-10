"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAuth, requireCuratorOrAdmin } from "@/lib/auth-helpers";
import { logAuditEvent } from "@/lib/audit";
import { rateLimitWithCleanup } from "@/lib/rate-limit";
import { headers } from "next/headers";
import { createMeeting } from "@/lib/whereby";
import { sendEmail } from "@/lib/email";
import { formatSlotRange } from "@/lib/slot-format";

async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

// =============================================================================
// HOST: publish a slot
// =============================================================================

const createSlotSchema = z.object({
  startAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Некорректная дата"),
  durationMin: z.coerce.number().int().min(15).max(180),
  topic: z.string().trim().max(140).optional(),
});

export type SlotFormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"startAt" | "durationMin" | "topic", string>>;
  values?: { startAt?: string; durationMin?: string; topic?: string };
};

export async function createSlotAction(
  _prev: SlotFormState | undefined,
  fd: FormData,
): Promise<SlotFormState> {
  const session = await requireCuratorOrAdmin();
  const hostId = (session.user as { id?: string }).id as string;

  const echo = {
    startAt: String(fd.get("startAt") ?? ""),
    durationMin: String(fd.get("durationMin") ?? ""),
    topic: String(fd.get("topic") ?? ""),
  };

  const parsed = createSlotSchema.safeParse({
    startAt: fd.get("startAt"),
    durationMin: fd.get("durationMin"),
    topic: fd.get("topic") || undefined,
  });
  if (!parsed.success) {
    return {
      error: "Проверьте поля",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])),
      values: echo,
    };
  }

  const startAt = new Date(parsed.data.startAt);
  if (startAt.getTime() < Date.now() + 30 * 60_000) {
    return { error: "Слот можно публиковать минимум за 30 минут до начала", values: echo };
  }

  // Avoid double-booking the same host time.
  const conflict = await prisma.bookingSlot.findFirst({
    where: {
      hostId,
      status: { in: ["AVAILABLE", "BOOKED"] },
      startAt: {
        lt: new Date(startAt.getTime() + parsed.data.durationMin * 60_000),
        gt: new Date(startAt.getTime() - 60 * 60_000),
      },
    },
  });
  if (conflict) {
    return { error: "Уже есть слот в это время — выберите другое окно", values: echo };
  }

  const slot = await prisma.bookingSlot.create({
    data: {
      hostId,
      startAt,
      durationMin: parsed.data.durationMin,
      topic: parsed.data.topic ?? null,
    },
  });

  await logAuditEvent({
    userId: hostId,
    eventType: "booking.slot_created",
    targetType: "BookingSlot",
    targetId: slot.id,
  });

  revalidatePath("/curator/schedule");
  revalidatePath("/booking");
  redirect("/curator/schedule");
}

// =============================================================================
// STUDENT: book a slot
// =============================================================================

const bookSlotSchema = z.object({
  slotId: z.string().cuid(),
  attendeeNote: z.string().trim().max(500).optional(),
});

export async function bookSlotAction(
  _prev: SlotFormState | undefined,
  fd: FormData,
): Promise<SlotFormState> {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;
  const ip = await clientIp();

  const rl = rateLimitWithCleanup(`book:${userId}:${ip}`, 6, 600);
  if (!rl.allowed) {
    return { error: `Слишком много попыток. Подождите ${Math.ceil(rl.resetIn / 60)} мин.` };
  }

  const parsed = bookSlotSchema.safeParse({
    slotId: fd.get("slotId"),
    attendeeNote: fd.get("attendeeNote") || undefined,
  });
  if (!parsed.success) return { error: "Проверьте поля" };

  const slot = await prisma.bookingSlot.findUnique({
    where: { id: parsed.data.slotId },
    include: { host: { select: { name: true, email: true } } },
  });
  if (!slot) return { error: "Слот не найден" };
  if (slot.status !== "AVAILABLE") return { error: "Слот уже забронирован" };
  if (slot.startAt.getTime() < Date.now()) return { error: "Слот в прошлом" };
  if (slot.hostId === userId) return { error: "Нельзя бронировать собственный слот" };

  const endAt = new Date(slot.startAt.getTime() + slot.durationMin * 60_000);

  // Atomic claim — second booker hits status mismatch and gets a friendly error.
  const claimed = await prisma.bookingSlot.updateMany({
    where: { id: slot.id, status: "AVAILABLE" },
    data: {
      status: "BOOKED",
      attendeeId: userId,
      attendeeNote: parsed.data.attendeeNote ?? null,
      bookedAt: new Date(),
    },
  });
  if (claimed.count === 0) {
    return { error: "Слот только что забронировали другие. Попробуйте другой." };
  }

  // Create Whereby room — non-blocking-on-failure (the slot is booked either way;
  // host can drop a Telegram link as fallback).
  let roomUrl: string | null = null;
  let meetingId: string | null = null;
  try {
    const meeting = await createMeeting({
      startAt: slot.startAt,
      endAt: new Date(endAt.getTime() + 15 * 60_000), // grace 15 мин
      topic: slot.topic ?? undefined,
    });
    roomUrl = meeting.roomUrl;
    meetingId = meeting.meetingId;
    await prisma.bookingSlot.update({
      where: { id: slot.id },
      data: { wherebyMeetingId: meetingId, wherebyRoomUrl: roomUrl },
    });
  } catch (e) {
    console.error("[booking] whereby meeting create failed", e);
  }

  const attendee = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });

  await logAuditEvent({
    userId,
    eventType: "booking.slot_booked",
    targetType: "BookingSlot",
    targetId: slot.id,
  });

  // Confirmation emails — fire-and-forget.
  const range = formatSlotRange(slot.startAt, slot.durationMin);
  if (attendee?.email) {
    void sendEmail({
      to: attendee.email,
      subject: `Встреча запланирована: ${range}`,
      html: `
        <p>Привет, ${attendee.name?.split(/\s+/)[0] ?? "ученица"}!</p>
        <p>Вы записались на встречу <strong>${slot.topic ?? "1-на-1"}</strong> с ${slot.host.name ?? "ментором"}, <strong>${range}</strong>.</p>
        ${roomUrl ? `<p>Ссылка на видео-комнату придёт за час до встречи.</p>` : ""}
      `,
      text: `Запись на встречу: ${range}`,
    }).catch((err) => console.error("[booking] attendee email failed", err));
  }
  if (slot.host.email) {
    void sendEmail({
      to: slot.host.email,
      subject: `Новая запись: ${range}`,
      html: `
        <p>${attendee?.name ?? "Ученица"} (${attendee?.email}) записалась на встречу <strong>${slot.topic ?? "1-на-1"}</strong>, ${range}.</p>
        ${parsed.data.attendeeNote ? `<p>Комментарий: ${parsed.data.attendeeNote}</p>` : ""}
      `,
      text: `Запись: ${range}`,
    }).catch((err) => console.error("[booking] host email failed", err));
  }

  revalidatePath("/booking");
  revalidatePath("/account/bookings");
  redirect(`/account/bookings`);
}

// =============================================================================
// CANCEL — by attendee or host
// =============================================================================

export async function cancelBookingAction(slotId: string, reason?: string) {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;
  const role = (session.user as { role?: string }).role ?? "STUDENT";

  const slot = await prisma.bookingSlot.findUnique({ where: { id: slotId } });
  if (!slot) return { ok: false, error: "Слот не найден" };

  const isOwner = slot.attendeeId === userId || slot.hostId === userId;
  const isStaff = role === "ADMIN" || role === "CURATOR";
  if (!isOwner && !isStaff) return { ok: false, error: "Нет прав на отмену" };

  if (slot.status === "CANCELED") return { ok: false, error: "Уже отменено" };
  // Cancel allowed up to 1h before start, otherwise need staff override.
  if (
    slot.startAt.getTime() < Date.now() + 60 * 60_000 &&
    !isStaff
  ) {
    return { ok: false, error: "Менее часа до встречи — отменять можно только через куратора" };
  }

  // Decide new status: if host cancels published slot — back to AVAILABLE if
  // there's no attendee yet; otherwise CANCELED. If attendee cancels — slot
  // becomes AVAILABLE again so others can pick it up.
  const releasingAttendee = !!slot.attendeeId && slot.attendeeId === userId;
  await prisma.bookingSlot.update({
    where: { id: slot.id },
    data: releasingAttendee
      ? { status: "AVAILABLE", attendeeId: null, attendeeNote: null, canceledAt: new Date() }
      : { status: "CANCELED", canceledAt: new Date() },
  });

  await logAuditEvent({
    userId,
    eventType: "booking.slot_canceled",
    targetType: "BookingSlot",
    targetId: slot.id,
    metadata: { reason: reason ?? "" },
  });

  revalidatePath("/booking");
  revalidatePath("/account/bookings");
  revalidatePath("/curator/schedule");
  return { ok: true };
}
