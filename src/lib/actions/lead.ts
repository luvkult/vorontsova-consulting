"use server";

import { z } from "zod";
import { recordConsent } from "@/lib/consent-log";
import { logAuditEvent } from "@/lib/audit";
import { sendEmail } from "@/lib/email";

const leadSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    leadSlug: z.string().trim().min(1).max(120),
    consent: z.literal("on"),
    marketing: z.string().optional(),
});

export type LeadFormState = {
    ok: boolean;
    message: string;
    fieldErrors?: Partial<Record<"name" | "email" | "consent", string>>;
};

export async function submitLeadForm(
    _prev: LeadFormState | undefined,
    formData: FormData
): Promise<LeadFormState> {
    const parsed = leadSchema.safeParse({
        name: formData.get("name"),
        email: formData.get("email"),
        leadSlug: formData.get("leadSlug"),
        consent: formData.get("consent"),
        marketing: formData.get("marketing"),
    });

    if (!parsed.success) {
        const fieldErrors: LeadFormState["fieldErrors"] = {};
        for (const i of parsed.error.issues) {
            const k = i.path[0] as keyof NonNullable<LeadFormState["fieldErrors"]>;
            if (k && !fieldErrors[k]) fieldErrors[k] = i.message;
        }
        return { ok: false, message: "Проверь поля", fieldErrors };
    }

    const { name, email, leadSlug, marketing } = parsed.data;

    await recordConsent({ email, consentType: "PRIVACY" });
    if (marketing === "on") {
        await recordConsent({ email, consentType: "MARKETING" });
    }

    await logAuditEvent({
        eventType: "lead.submit",
        targetType: "LeadMagnet",
        targetId: leadSlug,
        metadata: { name, email, marketing: marketing === "on" },
    });

    try {
        await sendEmail({
            to: email,
            subject: "Ваш материал от Воронцова Консалтинг",
            html: `<p>Привет, ${name}!</p><p>Спасибо за интерес. Прикрепляем материал по вашему запросу: <b>${leadSlug}</b>.</p><p>Если возникнут вопросы — напиши нам в Telegram <a href="https://t.me/vorontsovadvij">@vorontsovadvij</a>.</p>`,
            text: `Привет, ${name}! Спасибо за интерес. Материал: ${leadSlug}.`,
        });
    } catch (err) {
        console.error("[lead] email failed", err);
    }

    return { ok: true, message: "Готово! Письмо с материалом уже летит на твой email." };
}
