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

// =============================================================================
// COURSES + LESSONS — content CRUD (Phase L)
// =============================================================================

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const courseSchema = z.object({
  slug: z.string().trim().regex(slugRegex, "Slug — латиница и тире"),
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(10).max(280),
  fullDescription: z.string().trim().min(20),
  priceRub: z.coerce.number().int().min(0).max(10_000_000),
  durationDays: z.coerce.number().int().min(1).max(3650),
  mentorName: z.string().trim().min(2).max(120),
  isPublished: z.preprocess((v) => v === "on" || v === true || v === "true", z.boolean()),
});

export async function upsertCourseAction(_prev: unknown, fd: FormData) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  const id = (fd.get("id") as string) || null;
  const parsed = courseSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0]?.toString();
      if (k) fieldErrors[k] = issue.message;
    }
    return { ok: false, error: "Проверьте поля", fieldErrors };
  }
  const data = parsed.data;
  try {
    if (id) {
      await prisma.course.update({ where: { id }, data });
      await logAuditEvent({ userId: adminId, eventType: "admin.course_updated", targetType: "Course", targetId: id });
    } else {
      const created = await prisma.course.create({ data });
      await logAuditEvent({ userId: adminId, eventType: "admin.course_created", targetType: "Course", targetId: created.id });
    }
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { ok: false, error: "Slug уже занят", fieldErrors: { slug: "Должен быть уникальным" } };
    }
    throw e;
  }
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  redirect("/admin/courses");
}

export async function deleteCourseAction(courseId: string) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  // Course→CoursePurchase has onDelete: Restrict — refuse if any purchase
  // exists. Suggest unpublishing instead.
  const inUse = await prisma.coursePurchase.count({ where: { courseId } });
  if (inUse > 0) return { ok: false, error: "Нельзя удалить — есть покупки. Снимите с публикации." };
  await prisma.course.delete({ where: { id: courseId } });
  await logAuditEvent({ userId: adminId, eventType: "admin.course_deleted", targetType: "Course", targetId: courseId });
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  return { ok: true };
}

const lessonSchema = z.object({
  courseId: z.string().min(1),
  slug: z.string().trim().regex(slugRegex, "Slug — латиница и тире"),
  title: z.string().trim().min(2).max(160),
  contentMd: z.string().trim().min(10),
  muxPlaybackId: z.string().trim().max(120).optional().nullable(),
  orderIndex: z.coerce.number().int().min(0).max(9999),
  dripUnlockDays: z.coerce.number().int().min(0).max(365),
  hasHomework: z.preprocess((v) => v === "on" || v === true || v === "true", z.boolean()),
});

export async function upsertLessonAction(_prev: unknown, fd: FormData) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  const id = (fd.get("id") as string) || null;
  const raw = Object.fromEntries(fd);
  if (raw.muxPlaybackId === "") raw.muxPlaybackId = null as never;
  const parsed = lessonSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0]?.toString();
      if (k) fieldErrors[k] = issue.message;
    }
    return { ok: false, error: "Проверьте поля", fieldErrors };
  }
  const data = parsed.data;
  try {
    if (id) {
      await prisma.lesson.update({ where: { id }, data });
      await logAuditEvent({ userId: adminId, eventType: "admin.lesson_updated", targetType: "Lesson", targetId: id });
    } else {
      const created = await prisma.lesson.create({ data });
      await logAuditEvent({ userId: adminId, eventType: "admin.lesson_created", targetType: "Lesson", targetId: created.id });
    }
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { ok: false, error: "Slug урока уже занят в этом курсе", fieldErrors: { slug: "Уникальный slug в курсе" } };
    }
    throw e;
  }
  revalidatePath(`/admin/courses/${data.courseId}`);
  redirect(`/admin/courses/${data.courseId}`);
}

export async function deleteLessonAction(lessonId: string) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { courseId: true } });
  if (!lesson) return { ok: false, error: "Урок не найден" };
  await prisma.lesson.delete({ where: { id: lessonId } });
  await logAuditEvent({ userId: adminId, eventType: "admin.lesson_deleted", targetType: "Lesson", targetId: lessonId });
  revalidatePath(`/admin/courses/${lesson.courseId}`);
  return { ok: true };
}

export async function reorderLessonsAction(courseId: string, lessonIds: string[]) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  await prisma.$transaction(
    lessonIds.map((id, idx) => prisma.lesson.update({ where: { id }, data: { orderIndex: idx } })),
  );
  await logAuditEvent({ userId: adminId, eventType: "admin.lessons_reordered", targetType: "Course", targetId: courseId });
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

// =============================================================================
// MANUAL MARK-PAID — Stripe `paid_out_of_band` pattern (Phase L)
// =============================================================================

const markPaidSchema = z.object({
  purchaseId: z.string().min(1),
  note: z.string().trim().min(5, "Опишите причину (мин 5 символов)").max(500),
});

export async function markPaidOutOfBandAction(_prev: unknown, fd: FormData) {
  const session = await requireAdmin();
  const adminId = (session.user as { id?: string }).id as string;
  const parsed = markPaidSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Неверная форма" };

  const purchase = await prisma.coursePurchase.findUnique({ where: { id: parsed.data.purchaseId } });
  if (!purchase) return { ok: false, error: "Покупка не найдена" };
  if (purchase.status === "PAID") return { ok: false, error: "Уже оплачено" };

  await prisma.coursePurchase.deleteMany({
    where: { userId: purchase.userId, courseId: purchase.courseId, status: "PAID", NOT: { id: purchase.id } },
  });
  await prisma.coursePurchase.update({
    where: { id: purchase.id },
    data: {
      status: "PAID",
      paidAt: new Date(),
      unlockBaseAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      paidOutOfBand: true,
      paidByAdminId: adminId,
      paidNote: parsed.data.note,
    },
  });
  await logAuditEvent({
    userId: adminId,
    eventType: "admin.purchase_marked_paid",
    targetType: "CoursePurchase",
    targetId: purchase.id,
    metadata: { note: parsed.data.note, customerId: purchase.userId },
  });

  revalidatePath("/admin/orders");
  return { ok: true };
}
