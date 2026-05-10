"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAuth, requireCuratorOrAdmin } from "@/lib/auth-helpers";
import { logAuditEvent } from "@/lib/audit";
import { rateLimitWithCleanup } from "@/lib/rate-limit";
import { signPlaybackToken } from "@/lib/mux";
import { isLessonUnlocked } from "@/lib/drip";
import { headers } from "next/headers";
import { sendEmail } from "@/lib/email";

async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

// Owner-or-staff guard: returns the active PAID purchase that grants access to
// the lesson, or null. Curators/admins always have access (review purposes).
async function loadPurchaseForLesson(userId: string, role: string, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, courseId: true, dripUnlockDays: true, hasHomework: true },
  });
  if (!lesson) return null;

  if (role === "CURATOR" || role === "ADMIN") {
    return { lesson, purchase: null as null | { id: string; unlockBaseAt: Date | null } };
  }

  const purchase = await prisma.coursePurchase.findFirst({
    where: { userId, courseId: lesson.courseId, status: "PAID" },
    select: { id: true, unlockBaseAt: true },
  });
  if (!purchase) return null;
  if (!isLessonUnlocked(purchase, lesson)) return null;
  return { lesson, purchase };
}

// =============================================================================
// LESSON PROGRESS
// =============================================================================

export async function markLessonCompleteAction(lessonId: string) {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;
  const role = ((session.user as { role?: string }).role ?? "STUDENT");

  const access = await loadPurchaseForLesson(userId, role, lessonId);
  if (!access) return { ok: false, error: "Урок недоступен" };

  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: { userId, lessonId },
    update: {},
  });
  await logAuditEvent({
    userId,
    eventType: "lesson.completed",
    targetType: "Lesson",
    targetId: lessonId,
  });
  revalidatePath("/account");
  return { ok: true };
}

// =============================================================================
// SIGNED MUX PLAYBACK TOKEN — fetched lazily by the player
// =============================================================================

export async function getLessonPlaybackTokenAction(lessonId: string) {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;
  const role = ((session.user as { role?: string }).role ?? "STUDENT");

  const ip = await clientIp();
  const rl = rateLimitWithCleanup(`mux-token:${userId}`, 30, 60);
  if (!rl.allowed) return { ok: false, error: "Слишком много запросов" };

  const access = await loadPurchaseForLesson(userId, role, lessonId);
  if (!access) return { ok: false, error: "Доступ запрещён" };

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { muxPlaybackId: true },
  });
  if (!lesson?.muxPlaybackId) return { ok: false, error: "Видео ещё не загружено" };

  const token = await signPlaybackToken(lesson.muxPlaybackId, 3600);
  if (!token) {
    // Mux not configured — return null to let the player render a poster fallback.
    return { ok: true, token: null, mocked: true };
  }
  await logAuditEvent({
    userId,
    eventType: "mux.token_issued",
    targetType: "Lesson",
    targetId: lessonId,
    metadata: { ip },
  });
  return { ok: true, token };
}

// =============================================================================
// HOMEWORK SUBMIT (student)
// =============================================================================

const homeworkSchema = z.object({
  lessonId: z.string().cuid(),
  contentMd: z.string().trim().min(20, "Минимум 20 символов").max(20_000, "Максимум 20 000 символов"),
});

export type HomeworkState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: { contentMd?: string };
  values?: { contentMd?: string };
};

export async function submitHomeworkAction(
  _prev: HomeworkState | undefined,
  fd: FormData,
): Promise<HomeworkState> {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;
  const role = ((session.user as { role?: string }).role ?? "STUDENT");

  const echo = { contentMd: String(fd.get("contentMd") ?? "") };

  const ip = await clientIp();
  const rl = rateLimitWithCleanup(`homework:${userId}:${ip}`, 6, 600);
  if (!rl.allowed) {
    return { error: `Слишком много отправок. Подождите ${Math.ceil(rl.resetIn / 60)} мин.`, values: echo };
  }

  const parsed = homeworkSchema.safeParse({
    lessonId: fd.get("lessonId"),
    contentMd: fd.get("contentMd"),
  });
  if (!parsed.success) {
    return {
      error: "Проверьте поля",
      fieldErrors: { contentMd: parsed.error.issues[0]?.message },
      values: echo,
    };
  }

  const access = await loadPurchaseForLesson(userId, role, parsed.data.lessonId);
  if (!access) return { error: "Урок недоступен", values: echo };
  if (!access.lesson.hasHomework) return { error: "У этого урока нет домашки", values: echo };

  const existing = await prisma.homework.findFirst({
    where: { lessonId: parsed.data.lessonId, authorId: userId },
    orderBy: { submittedAt: "desc" },
  });
  // Re-submit allowed only if previous was RETURNED — we update the same row
  // so curator sees latest version. APPROVED is final.
  if (existing?.status === "APPROVED") {
    return { error: "Домашка уже принята — повторная отправка не нужна", values: echo };
  }
  let homework;
  if (existing && existing.status === "RETURNED") {
    homework = await prisma.homework.update({
      where: { id: existing.id },
      data: { contentMd: parsed.data.contentMd, status: "SUBMITTED", submittedAt: new Date() },
    });
  } else if (existing && existing.status === "SUBMITTED") {
    homework = await prisma.homework.update({
      where: { id: existing.id },
      data: { contentMd: parsed.data.contentMd, submittedAt: new Date() },
    });
  } else {
    homework = await prisma.homework.create({
      data: { lessonId: parsed.data.lessonId, authorId: userId, contentMd: parsed.data.contentMd },
    });
  }

  await logAuditEvent({
    userId,
    eventType: "homework.submitted",
    targetType: "Homework",
    targetId: homework.id,
    metadata: { lessonId: parsed.data.lessonId },
  });

  // Notify curators (best-effort) — fire-and-forget, never blocks the action.
  void (async () => {
    const curators = await prisma.user.findMany({
      where: { role: { in: ["CURATOR", "ADMIN"] }, isActive: true },
      select: { email: true },
    });
    for (const c of curators) {
      sendEmail({
        to: c.email,
        subject: "Новая домашка на проверку",
        html: `<p>Поступила домашка от ученицы. Откройте кабинет куратора, чтобы проверить.</p>`,
        text: "Поступила домашка на проверку.",
      }).catch((e) => console.error("[homework] curator email failed", e));
    }
  })();

  revalidatePath(`/learn`);
  return { ok: true };
}

// =============================================================================
// HOMEWORK REVIEW (curator)
// =============================================================================

const reviewSchema = z.object({
  homeworkId: z.string().cuid(),
  decision: z.enum(["APPROVED", "RETURNED"]),
  comment: z.string().trim().max(2_000).optional(),
});

export async function reviewHomeworkAction(
  _prev: HomeworkState | undefined,
  fd: FormData,
): Promise<HomeworkState> {
  const session = await requireCuratorOrAdmin();
  const reviewerId = (session.user as { id?: string }).id as string;

  const parsed = reviewSchema.safeParse({
    homeworkId: fd.get("homeworkId"),
    decision: fd.get("decision"),
    comment: fd.get("comment") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте поля" };
  }
  if (parsed.data.decision === "RETURNED" && !parsed.data.comment) {
    return { error: "Комментарий обязателен при возврате на доработку" };
  }

  const homework = await prisma.homework.findUnique({
    where: { id: parsed.data.homeworkId },
    include: { author: { select: { email: true, name: true } }, lesson: { select: { title: true } } },
  });
  if (!homework) return { error: "Домашка не найдена" };

  await prisma.homework.update({
    where: { id: homework.id },
    data: {
      status: parsed.data.decision,
      reviewerId,
      curatorComment: parsed.data.comment ?? null,
      reviewedAt: new Date(),
    },
  });
  await logAuditEvent({
    userId: reviewerId,
    eventType: `homework.${parsed.data.decision.toLowerCase()}`,
    targetType: "Homework",
    targetId: homework.id,
  });

  void sendEmail({
    to: homework.author.email,
    subject:
      parsed.data.decision === "APPROVED"
        ? `Домашка по уроку «${homework.lesson.title}» принята`
        : `Домашка по уроку «${homework.lesson.title}» — нужны правки`,
    html: `
      <p>${homework.author.name?.split(/\s+/)[0] ?? "Привет"},</p>
      <p>${
        parsed.data.decision === "APPROVED"
          ? "Куратор принял вашу работу. Можно двигаться дальше!"
          : "Куратор оставил комментарий и просит доработать:"
      }</p>
      ${parsed.data.comment ? `<blockquote>${parsed.data.comment}</blockquote>` : ""}
    `,
    text: `Статус: ${parsed.data.decision}. ${parsed.data.comment ?? ""}`,
  }).catch((e) => console.error("[homework] author email failed", e));

  revalidatePath("/curator/homework");
  return { ok: true };
}
