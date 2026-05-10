"use server";

import { z } from "zod";
import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { recordConsent } from "@/lib/consent-log";
import { logAuditEvent } from "@/lib/audit";
import { rateLimitWithCleanup } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";

const inquirySchema = z.object({
  name: z.string().trim().min(2, "Минимум 2 символа").max(80),
  contact: z
    .string()
    .trim()
    .min(5, "Email или телефон")
    .max(120),
  topic: z.string().trim().max(500).optional(),
  consent: z.literal("on", { message: "Без согласия отправить нельзя" }),
});

export type InquiryState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"name" | "contact" | "topic" | "consent", string>>;
  values?: { name?: string; contact?: string; topic?: string };
};

export async function createLeadInquiryAction(
  _prev: InquiryState | undefined,
  fd: FormData,
): Promise<InquiryState> {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown";
  const ua = h.get("user-agent") ?? null;

  const echo = {
    name: String(fd.get("name") ?? ""),
    contact: String(fd.get("contact") ?? ""),
    topic: String(fd.get("topic") ?? ""),
  };

  const rl = rateLimitWithCleanup(`lead-inquiry:${ip}`, 4, 600);
  if (!rl.allowed) {
    return {
      error: `Слишком много заявок. Попробуйте через ${Math.ceil(rl.resetIn / 60)} мин.`,
      values: echo,
    };
  }

  const parsed = inquirySchema.safeParse({
    name: fd.get("name"),
    contact: fd.get("contact"),
    topic: fd.get("topic") || undefined,
    consent: fd.get("consent"),
  });
  if (!parsed.success) {
    return {
      error: "Проверьте поля",
      fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])),
      values: echo,
    };
  }

  const inquiry = await prisma.leadInquiry.create({
    data: {
      name: parsed.data.name,
      contact: parsed.data.contact,
      topic: parsed.data.topic ?? null,
      ipAddress: ip,
      userAgent: ua,
    },
  });

  await recordConsent({
    email: parsed.data.contact.includes("@") ? parsed.data.contact : null,
    consentType: "PRIVACY",
  });
  await logAuditEvent({
    eventType: "lead.inquiry_submitted",
    targetType: "LeadInquiry",
    targetId: inquiry.id,
    metadata: { contact: parsed.data.contact },
  });

  // Notify Maria — fire-and-forget, never blocks the user.
  void sendEmail({
    to: process.env.ADMIN_NOTIFICATION_EMAIL ?? "hello@vorontsova-consulting.ru",
    subject: `Новая заявка от ${parsed.data.name}`,
    html: `<p><strong>${parsed.data.name}</strong> просит подобрать программу.</p>
           <p>Контакт: <strong>${parsed.data.contact}</strong></p>
           ${parsed.data.topic ? `<p>Что хочет: ${parsed.data.topic}</p>` : ""}`,
    text: `Заявка от ${parsed.data.name} (${parsed.data.contact}). ${parsed.data.topic ?? ""}`,
  }).catch((e) => console.error("[lead-inquiry] email failed", e));

  return { ok: true };
}
