"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { recordConsent } from "@/lib/consent-log";
import { logAuditEvent } from "@/lib/audit";
import { sendEmail } from "@/lib/email";

const contactSchema = z.object({
    name: z.string().trim().min(2, "Имя не короче 2 символов").max(80),
    email: z.string().trim().email("Неверный email"),
    message: z.string().trim().min(10, "Сообщение слишком короткое").max(2000),
    consent: z.literal("on", { message: "Нужно согласие на обработку данных" }),
});

export type ContactFormState = {
    ok: boolean;
    message: string;
    fieldErrors?: Partial<Record<"name" | "email" | "message" | "consent", string>>;
};

export async function submitContactForm(
    _prev: ContactFormState | undefined,
    formData: FormData
): Promise<ContactFormState> {
    const parsed = contactSchema.safeParse({
        name: formData.get("name"),
        email: formData.get("email"),
        message: formData.get("message"),
        consent: formData.get("consent"),
    });

    if (!parsed.success) {
        const fieldErrors: ContactFormState["fieldErrors"] = {};
        for (const issue of parsed.error.issues) {
            const k = issue.path[0] as keyof NonNullable<ContactFormState["fieldErrors"]>;
            if (k && !fieldErrors[k]) fieldErrors[k] = issue.message;
        }
        return { ok: false, message: "Проверь поля", fieldErrors };
    }

    const { name, email, message } = parsed.data;

    // ФЗ-152 art. 9 п. 4 — store proof of obtained consent BEFORE processing.
    await recordConsent({ email, consentType: "PRIVACY" });

    // Persist a lightweight contact-message record by reusing AuditEvent (no dedicated model yet).
    await logAuditEvent({
        eventType: "contact.submit",
        targetType: "ContactMessage",
        metadata: { name, email, message },
    });

    // Notify the school inbox (graceful mock if Resend key absent).
    try {
        await sendEmail({
            to: process.env.ADMIN_NOTIFICATION_EMAIL ?? "hello@vorontsova-consulting.ru",
            subject: `Новое обращение с сайта: ${name}`,
            html: `<p><b>${name}</b> &lt;${email}&gt;</p><p>${message.replace(/\n/g, "<br/>")}</p>`,
            text: `${name} <${email}>\n\n${message}`,
        });
    } catch (err) {
        console.error("[contact] notify failed", err);
    }

    return { ok: true, message: "Спасибо! Мы напишем в ближайшее время." };
}
