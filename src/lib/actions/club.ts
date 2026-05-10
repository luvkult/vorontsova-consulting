"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { hasActiveClubSubscription } from "@/lib/subscription";
import { logAuditEvent } from "@/lib/audit";
import { rateLimitWithCleanup } from "@/lib/rate-limit";
import { headers } from "next/headers";

async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

const threadSchema = z.object({
  title: z.string().trim().min(4, "Минимум 4 символа").max(140),
  contentMd: z.string().trim().min(20, "Минимум 20 символов").max(20_000),
});

export type ClubFormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"title" | "contentMd", string>>;
  values?: { title?: string; contentMd?: string };
};

async function ensureMember(userId: string, role: string) {
  if (role === "ADMIN" || role === "CURATOR") return true;
  return hasActiveClubSubscription(userId);
}

export async function createThreadAction(
  _prev: ClubFormState | undefined,
  fd: FormData,
): Promise<ClubFormState> {
  const session = await requireAuth("/club/new-thread");
  const userId = (session.user as { id?: string }).id as string;
  const role = (session.user as { role?: string }).role ?? "STUDENT";
  const ip = await clientIp();

  const echo = {
    title: String(fd.get("title") ?? ""),
    contentMd: String(fd.get("contentMd") ?? ""),
  };

  if (!(await ensureMember(userId, role))) {
    return { error: "Доступ только для участниц клуба", values: echo };
  }
  const rl = rateLimitWithCleanup(`club-thread:${userId}:${ip}`, 5, 3600);
  if (!rl.allowed) {
    return { error: "Слишком много новых тем. Подождите час.", values: echo };
  }

  const parsed = threadSchema.safeParse({ title: fd.get("title"), contentMd: fd.get("contentMd") });
  if (!parsed.success) {
    return {
      error: "Проверьте поля",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])),
      values: echo,
    };
  }

  const thread = await prisma.clubThread.create({
    data: { authorId: userId, title: parsed.data.title, contentMd: parsed.data.contentMd },
  });
  await logAuditEvent({
    userId,
    eventType: "club.thread_created",
    targetType: "ClubThread",
    targetId: thread.id,
  });
  redirect(`/club/${thread.id}`);
}

const commentSchema = z.object({
  threadId: z.string().cuid(),
  contentMd: z.string().trim().min(2, "Минимум 2 символа").max(10_000),
});

export async function createCommentAction(
  _prev: ClubFormState | undefined,
  fd: FormData,
): Promise<ClubFormState> {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;
  const role = (session.user as { role?: string }).role ?? "STUDENT";
  const ip = await clientIp();

  const echo = { contentMd: String(fd.get("contentMd") ?? "") };

  if (!(await ensureMember(userId, role))) {
    return { error: "Доступ только для участниц клуба", values: echo };
  }
  const rl = rateLimitWithCleanup(`club-comment:${userId}:${ip}`, 30, 600);
  if (!rl.allowed) {
    return { error: "Слишком много комментариев. Подождите.", values: echo };
  }

  const parsed = commentSchema.safeParse({
    threadId: fd.get("threadId"),
    contentMd: fd.get("contentMd"),
  });
  if (!parsed.success) {
    return {
      error: "Проверьте поля",
      fieldErrors: { contentMd: parsed.error.issues[0]?.message },
      values: echo,
    };
  }

  const thread = await prisma.clubThread.findUnique({
    where: { id: parsed.data.threadId },
    select: { id: true, isLocked: true },
  });
  if (!thread) return { error: "Тема не найдена", values: echo };
  if (thread.isLocked) return { error: "Тема закрыта для комментариев", values: echo };

  await prisma.clubComment.create({
    data: { threadId: thread.id, authorId: userId, contentMd: parsed.data.contentMd },
  });
  await logAuditEvent({
    userId,
    eventType: "club.comment_created",
    targetType: "ClubThread",
    targetId: thread.id,
  });
  revalidatePath(`/club/${thread.id}`);
  return { ok: true };
}
