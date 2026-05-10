"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { logAuditEvent } from "@/lib/audit";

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
