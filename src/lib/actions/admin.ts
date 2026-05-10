"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { logAuditEvent } from "@/lib/audit";
import { createRefund } from "@/lib/yookassa";

// =============================================================================
// REFUND a CoursePurchase
// =============================================================================

export async function refundPurchaseAction(purchaseId: string, reason?: string) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;

  const purchase = await prisma.coursePurchase.findUnique({
    where: { id: purchaseId },
    include: {
      user: { select: { email: true, phone: true } },
      course: { select: { title: true } },
    },
  });
  if (!purchase) return { ok: false, error: "Покупка не найдена" };
  if (purchase.status !== "PAID") return { ok: false, error: "Можно вернуть только PAID" };
  if (!purchase.paymentId) return { ok: false, error: "Платёж не привязан" };

  try {
    await createRefund({
      paymentId: purchase.paymentId,
      amountRub: purchase.amountRub,
      description: reason ?? `Возврат за курс «${purchase.course.title}»`,
      receipt: {
        customer: purchase.user.phone
          ? { email: purchase.user.email, phone: purchase.user.phone }
          : { email: purchase.user.email },
        items: [
          {
            description: `Возврат: курс «${purchase.course.title}»`,
            quantity: "1.00",
            amount: { value: purchase.amountRub.toFixed(2), currency: "RUB" },
            vat_code: 1,
            payment_mode: "full_payment",
            payment_subject: "service",
          },
        ],
      },
    });
  } catch (e) {
    console.error("[admin] refund failed", e);
    return { ok: false, error: "Не удалось оформить возврат через ЮKassa" };
  }

  await prisma.coursePurchase.update({
    where: { id: purchase.id },
    data: { status: "REFUNDED" },
  });
  await logAuditEvent({
    userId: adminId,
    eventType: "course.refunded",
    targetType: "CoursePurchase",
    targetId: purchase.id,
    metadata: { reason: reason ?? "", amountRub: purchase.amountRub },
  });
  revalidatePath("/admin/orders");
  return { ok: true };
}

// =============================================================================
// USER admin actions
// =============================================================================

const userUpdateSchema = z.object({
  userId: z.string().cuid(),
  role: z.enum(["STUDENT", "CURATOR", "ADMIN"]),
  isActive: z.string().transform((v) => v === "on"),
});

export async function updateUserAction(_prev: unknown, fd: FormData) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  const parsed = userUpdateSchema.safeParse({
    userId: fd.get("userId"),
    role: fd.get("role"),
    isActive: fd.get("isActive") ?? "",
  });
  if (!parsed.success) return { ok: false, error: "Проверьте поля" };
  if (parsed.data.userId === adminId && parsed.data.role !== "ADMIN") {
    return { ok: false, error: "Нельзя понизить себе роль" };
  }
  await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { role: parsed.data.role, isActive: parsed.data.isActive },
  });
  await logAuditEvent({
    userId: adminId,
    eventType: "admin.user_updated",
    targetType: "User",
    targetId: parsed.data.userId,
    metadata: { role: parsed.data.role, isActive: parsed.data.isActive },
  });
  revalidatePath("/admin/users");
  return { ok: true };
}

// =============================================================================
// SEQUENCE CRUD
// =============================================================================

const sequenceSchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, "Только латиница, цифры и -"),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  autoEnrollOnSignup: z.string().optional().transform((v) => v === "on"),
  isActive: z.string().optional().transform((v) => v === "on"),
});

export async function createSequenceAction(_prev: unknown, fd: FormData) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  const parsed = sequenceSchema.safeParse({
    slug: fd.get("slug"),
    title: fd.get("title"),
    description: fd.get("description") || undefined,
    autoEnrollOnSignup: fd.get("autoEnrollOnSignup") ?? "",
    isActive: fd.get("isActive") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Проверьте поля" };

  try {
    const seq = await prisma.emailSequence.create({ data: parsed.data });
    await logAuditEvent({
      userId: adminId,
      eventType: "sequence.created",
      targetType: "EmailSequence",
      targetId: seq.id,
    });
    redirect(`/admin/sequences/${seq.id}`);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { ok: false, error: "Slug уже занят" };
    }
    throw e;
  }
}

const stepSchema = z.object({
  sequenceId: z.string().cuid(),
  delayDays: z.coerce.number().int().min(0).max(365),
  subject: z.string().trim().min(2).max(200),
  bodyMd: z.string().trim().min(20).max(20_000),
});

export async function addSequenceStepAction(_prev: unknown, fd: FormData) {
  await requireAdmin();
  const parsed = stepSchema.safeParse({
    sequenceId: fd.get("sequenceId"),
    delayDays: fd.get("delayDays"),
    subject: fd.get("subject"),
    bodyMd: fd.get("bodyMd"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Проверьте поля" };

  const last = await prisma.emailSequenceStep.findFirst({
    where: { sequenceId: parsed.data.sequenceId },
    orderBy: { orderIndex: "desc" },
    select: { orderIndex: true },
  });
  await prisma.emailSequenceStep.create({
    data: {
      ...parsed.data,
      orderIndex: (last?.orderIndex ?? -1) + 1,
    },
  });
  revalidatePath(`/admin/sequences/${parsed.data.sequenceId}`);
  return { ok: true };
}

export async function deleteSequenceStepAction(stepId: string) {
  await requireAdmin();
  const step = await prisma.emailSequenceStep.findUnique({ where: { id: stepId } });
  if (!step) return { ok: false, error: "Шаг не найден" };
  await prisma.emailSequenceStep.delete({ where: { id: stepId } });
  revalidatePath(`/admin/sequences/${step.sequenceId}`);
  return { ok: true };
}

// =============================================================================
// FORUM moderation
// =============================================================================

export async function toggleThreadPinAction(threadId: string) {
  const session = await requireAdmin();
  const t = await prisma.clubThread.findUnique({ where: { id: threadId }, select: { isPinned: true } });
  if (!t) return { ok: false, error: "Тема не найдена" };
  await prisma.clubThread.update({
    where: { id: threadId },
    data: { isPinned: !t.isPinned },
  });
  await logAuditEvent({
    userId: (session.user as { id?: string }).id as string,
    eventType: "admin.thread_pin",
    targetType: "ClubThread",
    targetId: threadId,
    metadata: { pinned: !t.isPinned },
  });
  revalidatePath("/club");
  revalidatePath("/admin/forum");
  return { ok: true };
}

export async function toggleThreadLockAction(threadId: string) {
  const session = await requireAdmin();
  const t = await prisma.clubThread.findUnique({ where: { id: threadId }, select: { isLocked: true } });
  if (!t) return { ok: false, error: "Тема не найдена" };
  await prisma.clubThread.update({
    where: { id: threadId },
    data: { isLocked: !t.isLocked },
  });
  await logAuditEvent({
    userId: (session.user as { id?: string }).id as string,
    eventType: "admin.thread_lock",
    targetType: "ClubThread",
    targetId: threadId,
    metadata: { locked: !t.isLocked },
  });
  revalidatePath(`/club/${threadId}`);
  return { ok: true };
}

export async function deleteThreadAction(threadId: string) {
  const session = await requireAdmin();
  await prisma.clubThread.delete({ where: { id: threadId } });
  await logAuditEvent({
    userId: (session.user as { id?: string }).id as string,
    eventType: "admin.thread_deleted",
    targetType: "ClubThread",
    targetId: threadId,
  });
  revalidatePath("/club");
  revalidatePath("/admin/forum");
  return { ok: true };
}
