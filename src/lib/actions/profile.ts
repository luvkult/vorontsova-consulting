"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { logAuditEvent } from "@/lib/audit";
import { rateLimitWithCleanup } from "@/lib/rate-limit";

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  image: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\//.test(v), "Должна быть прямая ссылка http(s)://")
    .optional(),
});

export type ProfileState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"name" | "image", string>>;
};

export async function updateProfileAction(
  _prev: ProfileState | undefined,
  fd: FormData,
): Promise<ProfileState> {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;

  const parsed = profileSchema.safeParse({
    name: fd.get("name"),
    image: fd.get("image") ?? "",
  });
  if (!parsed.success) {
    return {
      error: "Проверьте поля",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])),
    };
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: parsed.data.name,
      image: parsed.data.image && parsed.data.image.length > 0 ? parsed.data.image : null,
    },
  });
  await logAuditEvent({
    userId,
    eventType: "profile.updated",
    targetType: "User",
    targetId: userId,
  });
  revalidatePath("/account");
  return { ok: true };
}

// ── Change password ─────────────────────────────────────────────────────────
const passwordSchema = z
  .string()
  .min(8, "Минимум 8 символов")
  .regex(/[A-Za-zА-Яа-яЁё]/, "Должна быть хотя бы одна буква")
  .regex(/[0-9]/, "Должна быть хотя бы одна цифра");

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Введите текущий пароль"),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Повторите новый пароль"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "Новый пароль должен отличаться от текущего",
    path: ["newPassword"],
  });

export type PasswordState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<
    Record<"currentPassword" | "newPassword" | "confirmPassword", string>
  >;
};

export async function changePasswordAction(
  _prev: PasswordState | undefined,
  fd: FormData,
): Promise<PasswordState> {
  const session = await requireAuth();
  const userId = (session.user as { id?: string }).id as string;

  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = rateLimitWithCleanup(`pw-change:${userId}:${ip}`, 5, 600);
  if (!rl.allowed) {
    return { error: `Слишком много попыток. Подождите ${Math.ceil(rl.resetIn / 60)} мин.` };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: fd.get("currentPassword"),
    newPassword: fd.get("newPassword"),
    confirmPassword: fd.get("confirmPassword"),
  });
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(
      parsed.error.issues.map((i) => [String(i.path[0]), i.message]),
    );
    const list = Object.values(fieldErrors).filter(Boolean);
    return {
      error: list.length === 1 ? list[0] : `Проверьте поля: ${list.join(" · ")}`,
      fieldErrors,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  if (!user?.passwordHash) {
    return { error: "У аккаунта нет пароля. Воспользуйтесь «Забыли пароль» на странице входа." };
  }

  const ok = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!ok) {
    await logAuditEvent({
      userId,
      eventType: "password.change_failed",
      targetType: "User",
      targetId: userId,
      metadata: { ip },
    });
    return { error: "Текущий пароль введён неверно" };
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: newHash,
      passwordChangedAt: new Date(),
      // Reset lockout counters on a successful self-change.
      failedSignInCount: 0,
      lockedUntil: null,
    },
  });
  await logAuditEvent({
    userId,
    eventType: "password.changed",
    targetType: "User",
    targetId: userId,
    metadata: { ip },
  });
  return { ok: true };
}
