"use server";

import { headers } from "next/headers";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";

import { prisma } from "@/lib/db";
import { signIn, signOut } from "@/auth";
import { rateLimitWithCleanup } from "@/lib/rate-limit";
import { recordConsent } from "@/lib/consent-log";
import { logAuditEvent } from "@/lib/audit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  generateSixDigitCode,
  generateToken,
  hashToken,
} from "@/lib/auth-tokens";
import {
  sendPasswordReset,
  sendVerificationCode,
  sendWelcomeEmail,
} from "@/lib/email";
import { autoEnrollOnSignup } from "@/lib/sequences";

export type AuthState = {
  ok?: boolean;
  error?: string;
  awaitingCode?: boolean;
  challengeRequired?: boolean;
  emailHint?: string;
  fieldErrors?: Partial<
    Record<"email" | "password" | "name" | "phone" | "code" | "consent", string>
  >;
  // Echoed user input (never password) so the client can re-fill the form on error.
  values?: { name?: string; email?: string; phone?: string };
};

// OWASP ASVS L1 password baseline.
const passwordSchema = z
  .string()
  .min(8, "Минимум 8 символов")
  .regex(/[A-Za-zА-Яа-яЁё]/, "Должна быть хотя бы одна буква")
  .regex(/[0-9]/, "Должна быть хотя бы одна цифра");

const phoneSchema = z.preprocess(
  (v) => {
    if (v === null || v === undefined) return undefined;
    if (typeof v !== "string") return v;
    const cleaned = v.replace(/[^\d+]/g, "");
    if (cleaned === "" || cleaned === "+" || cleaned === "+7") return undefined;
    return cleaned;
  },
  z
    .string()
    .optional()
    .refine(
      (v) => !v || /^\+?7\d{10}$/.test(v),
      "Телефон в формате +7 (___) ___-__-__",
    ),
);

async function clientIp() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

// ─── adaptive challenge bookkeeping ───
const SIGNIN_FAIL_THRESHOLD = 2;
const SIGNIN_FAIL_WINDOW_MS = 10 * 60 * 1000;
const failMap = new Map<string, { count: number; resetAt: number }>();

function failKey(ip: string, email: string) {
  return `${ip}|${email}`;
}
function recentFails(ip: string, email: string) {
  const e = failMap.get(failKey(ip, email));
  if (!e || e.resetAt <= Date.now()) return 0;
  return e.count;
}
function recordFail(ip: string, email: string) {
  const k = failKey(ip, email);
  const e = failMap.get(k);
  const now = Date.now();
  if (!e || e.resetAt <= now) failMap.set(k, { count: 1, resetAt: now + SIGNIN_FAIL_WINDOW_MS });
  else e.count += 1;
}
function clearFails(ip: string, email: string) {
  failMap.delete(failKey(ip, email));
}

// =============================================================================
// SIGN-IN
// =============================================================================

const signInSchema = z.object({
  email: z
    .preprocess(
      (v) => (v === null || v === undefined ? "" : v),
      z.string().email("Введите корректный email"),
    ),
  password: z
    .preprocess(
      (v) => (v === null || v === undefined ? "" : v),
      z.string().min(1, "Введите пароль"),
    ),
});

export async function signInAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const ip = await clientIp();
  const email = String(fd.get("email") ?? "").toLowerCase().trim();
  const echo = { email };

  const rl = rateLimitWithCleanup(`signin:${ip}:${email}`, 5, 300);
  if (!rl.allowed) {
    return {
      error: `Слишком много попыток. Попробуйте через ${Math.ceil(rl.resetIn / 60)} мин.`,
      values: echo,
    };
  }

  const challenge = recentFails(ip, email) >= SIGNIN_FAIL_THRESHOLD;
  if (challenge) {
    const t = await verifyTurnstileToken(
      String(fd.get("cf-turnstile-response") ?? "") || null,
      ip,
    );
    if (!t.ok) {
      return {
        challengeRequired: true,
        error: t.reason ?? "Подтвердите, что вы не робот",
        values: echo,
      };
    }
  }

  const parsed = signInSchema.safeParse({ email, password: fd.get("password") });
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(
      parsed.error.issues.map((i) => [String(i.path[0]), i.message]),
    );
    const list = Object.values(fieldErrors).filter(Boolean);
    return {
      error: list.length === 1 ? list[0] : `Проверьте поля: ${list.join(" · ")}`,
      fieldErrors,
      challengeRequired: challenge,
      values: echo,
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      const cause =
        (e as unknown as { cause?: { err?: { message?: string } } }).cause?.err?.message ?? "";
      if (cause === "ACCOUNT_DEACTIVATED") {
        await logAuditEvent({ eventType: "signin.deactivated", metadata: { email } });
        return {
          error: "Доступ к этому аккаунту ограничен. Напишите нам в поддержку, если это ошибка.",
          values: echo,
        };
      }
      if (cause === "ACCOUNT_LOCKED") {
        await logAuditEvent({ eventType: "signin.locked", metadata: { email } });
        return {
          error:
            "Аккаунт временно заблокирован после нескольких неверных попыток. Попробуйте через 15 минут или восстановите пароль.",
          values: echo,
        };
      }
      await logAuditEvent({ eventType: "signin.fail", metadata: { email } });
      recordFail(ip, email);
      return {
        error: e.type === "CredentialsSignin" ? "Неверный email или пароль" : "Не удалось войти. Попробуйте позже.",
        challengeRequired: recentFails(ip, email) >= SIGNIN_FAIL_THRESHOLD,
        values: echo,
      };
    }
    console.error("[signin] unexpected", e);
    return { error: "Не удалось войти. Попробуйте позже.", values: echo };
  }

  clearFails(ip, email);
  await logAuditEvent({ eventType: "signin.success", metadata: { email } });
  return { ok: true };
}

// =============================================================================
// SIGN-UP — step 1 (collect data, send 6-digit code)
// =============================================================================

// FormData.get() returns null for absent fields and unchecked checkboxes.
// Coerce to "" so the schema's custom message wins over zod's default
// «expected string, received null».
const fromFD = z.preprocess(
  (v) => (v === null || v === undefined ? "" : v),
  z.string(),
);
const fromFDOptional = z.preprocess(
  (v) => (v === null || v === undefined || v === "" ? undefined : v),
  z.string().optional(),
);

const signUpSchema = z.object({
  name: fromFD.pipe(z.string().trim().min(2, "Минимум 2 символа").max(80)),
  email: fromFD.pipe(z.string().email("Введите корректный email")),
  password: fromFD.pipe(passwordSchema),
  phone: phoneSchema,
  // ФЗ-152 ст. 9 п. 4 — отдельное согласие, не объединённое с submit.
  consent: fromFD.pipe(
    z.literal("on", { message: "Без согласия зарегистрироваться нельзя" }),
  ),
  marketing: z.preprocess(
    (v) => (v === null || v === undefined ? "" : v),
    z.string().transform((v) => v === "on"),
  ),
  // Honeypot — заполняется только ботами.
  hp: fromFDOptional.pipe(z.string().max(0).optional()),
});

export async function signUpAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const ip = await clientIp();
  const echo = {
    name: String(fd.get("name") ?? ""),
    email: String(fd.get("email") ?? ""),
    phone: String(fd.get("phone") ?? ""),
  };

  const burst = rateLimitWithCleanup(`signup:${ip}`, 3, 600);
  if (!burst.allowed) {
    return {
      error: `Слишком много регистраций. Попробуйте через ${Math.ceil(burst.resetIn / 60)} мин.`,
      values: echo,
    };
  }
  const daily = rateLimitWithCleanup(`signup-daily:${ip}`, 10, 86400);
  if (!daily.allowed) {
    return {
      error: "С этого устройства уже зарегистрировано много аккаунтов сегодня. Подождите сутки.",
      values: echo,
    };
  }

  const turnstile = await verifyTurnstileToken(
    String(fd.get("cf-turnstile-response") ?? "") || null,
    ip,
  );
  if (!turnstile.ok) return { error: turnstile.reason ?? "Капча не пройдена", values: echo };

  const parsed = signUpSchema.safeParse({
    name: fd.get("name"),
    email: fd.get("email"),
    password: fd.get("password"),
    phone: fd.get("phone"),
    consent: fd.get("consent"),
    marketing: fd.get("marketing"),
    hp: fd.get("hp"),
  });
  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.path[0] === "hp")) {
      return { error: "Не удалось создать аккаунт" };
    }
    const fieldErrors = Object.fromEntries(
      parsed.error.issues
        .filter((i) => i.path[0] !== "hp")
        .map((i) => [String(i.path[0]), i.message]),
    );
    const list = Object.values(fieldErrors).filter(Boolean);
    return {
      error: list.length === 1 ? list[0] : `Проверьте поля: ${list.join(" · ")}`,
      fieldErrors,
      values: echo,
    };
  }

  const { name, email, password, phone, marketing } = parsed.data;
  const normalEmail = email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email: normalEmail } });
  if (existing) {
    return {
      error: "Аккаунт с таким email уже существует",
      fieldErrors: { email: "Email занят" },
      values: echo,
    };
  }

  // bcryptjs ~2.5× slower than native — cost 12 here matches native ~10.
  const passwordHash = await bcrypt.hash(password, 12);
  const code = generateSixDigitCode();
  const codeHash = hashToken(code);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.pendingRegistration.upsert({
    where: { email: normalEmail },
    create: {
      email: normalEmail,
      name,
      passwordHash,
      phone: phone || null,
      consentMarketing: marketing,
      codeHash,
      expiresAt,
    },
    update: {
      name,
      passwordHash,
      phone: phone || null,
      consentMarketing: marketing,
      codeHash,
      attempts: 0,
      expiresAt,
    },
  });

  try {
    await sendVerificationCode(normalEmail, name, code);
  } catch (e) {
    console.error("[signup] email failed", e);
  }
  return { ok: true, awaitingCode: true, emailHint: normalEmail, values: echo };
}

// =============================================================================
// SIGN-UP — step 2 (confirm code, promote, auto sign-in)
// =============================================================================

const confirmSchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/, "Код — 6 цифр"),
});

export async function confirmSignUpCodeAction(
  _prev: AuthState,
  fd: FormData,
): Promise<AuthState> {
  const ip = await clientIp();
  const rl = rateLimitWithCleanup(`signup-code:${ip}`, 10, 600);
  if (!rl.allowed) {
    return {
      error: `Слишком много попыток. Подождите ${Math.ceil(rl.resetIn / 60)} мин.`,
      awaitingCode: true,
    };
  }

  const parsed = confirmSchema.safeParse({
    email: String(fd.get("email") ?? "").toLowerCase().trim(),
    code: String(fd.get("code") ?? "").replace(/\s/g, ""),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Проверьте код",
      awaitingCode: true,
      fieldErrors: { code: "Введите 6 цифр" },
      emailHint: String(fd.get("email") ?? ""),
    };
  }
  const { email, code } = parsed.data;

  const pending = await prisma.pendingRegistration.findUnique({ where: { email } });
  if (!pending) {
    return { error: "Заявка не найдена. Заполните форму регистрации заново.", emailHint: email };
  }
  if (pending.expiresAt < new Date()) {
    await prisma.pendingRegistration.delete({ where: { id: pending.id } });
    return { error: "Код истёк. Запросите новый.", awaitingCode: true, emailHint: email };
  }
  if (pending.attempts >= 5) {
    await prisma.pendingRegistration.delete({ where: { id: pending.id } });
    return { error: "Слишком много неверных попыток. Заполните форму заново.", emailHint: email };
  }

  if (hashToken(code) !== pending.codeHash) {
    await prisma.pendingRegistration.update({
      where: { id: pending.id },
      data: { attempts: pending.attempts + 1 },
    });
    return {
      error: "Неверный код. Проверьте письмо и попробуйте ещё раз.",
      awaitingCode: true,
      fieldErrors: { code: "Неверный код" },
      emailHint: email,
    };
  }

  // Promotion: pending → User. emailVerified set immediately.
  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: pending.email,
        name: pending.name,
        passwordHash: pending.passwordHash,
        phone: pending.phone,
        emailVerified: new Date(),
      },
    });
    await tx.pendingRegistration.delete({ where: { id: pending.id } });
    return user;
  });

  await recordConsent({ userId: created.id, email: created.email, consentType: "PRIVACY" });
  if (pending.consentMarketing) {
    await recordConsent({ userId: created.id, email: created.email, consentType: "MARKETING" });
  }
  await logAuditEvent({
    userId: created.id,
    eventType: "user.signup",
    targetType: "User",
    targetId: created.id,
    metadata: { marketing: pending.consentMarketing },
  });

  void sendWelcomeEmail(created.email, created.name ?? "Здравствуйте").catch((e) =>
    console.error("[signup] welcome email failed", e),
  );
  void autoEnrollOnSignup(created.id).catch((e) =>
    console.error("[signup] auto-enroll failed", e),
  );

  // Auto sign-in. Need plaintext password — comes back via hidden input on the confirm step.
  const password = String(fd.get("password") ?? "");
  if (password) {
    try {
      await signIn("credentials", { email, password, redirect: false });
    } catch (e) {
      if (e instanceof AuthError) {
        return { ok: true, error: "Аккаунт создан, но автоматически войти не удалось. Войдите вручную." };
      }
      throw e;
    }
  }
  return { ok: true };
}

export async function resendSignUpCodeAction(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  const ip = await clientIp();
  const rl = rateLimitWithCleanup(`signup-resend:${ip}:${email}`, 3, 600);
  if (!rl.allowed) {
    return { ok: false, error: `Подождите ${Math.ceil(rl.resetIn / 60)} мин.` };
  }
  const pending = await prisma.pendingRegistration.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
  if (!pending) return { ok: false, error: "Заявка не найдена. Заполните форму заново." };

  const code = generateSixDigitCode();
  await prisma.pendingRegistration.update({
    where: { id: pending.id },
    data: {
      codeHash: hashToken(code),
      attempts: 0,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });
  try {
    await sendVerificationCode(pending.email, pending.name, code);
  } catch (e) {
    console.error("[signup] resend failed", e);
  }
  return { ok: true };
}

// =============================================================================
// PASSWORD RESET — request
// =============================================================================

const resetRequestSchema = z.object({ email: z.string().email("Введите корректный email") });

export async function requestPasswordResetAction(
  _prev: AuthState,
  fd: FormData,
): Promise<AuthState> {
  const ip = await clientIp();
  const rl = rateLimitWithCleanup(`pwreset:${ip}`, 5, 600);
  if (!rl.allowed) {
    return { error: `Слишком много запросов. Попробуйте через ${Math.ceil(rl.resetIn / 60)} мин.` };
  }
  const turnstile = await verifyTurnstileToken(
    String(fd.get("cf-turnstile-response") ?? "") || null,
    ip,
  );
  if (!turnstile.ok) return { error: turnstile.reason ?? "Капча не пройдена" };

  const parsed = resetRequestSchema.safeParse({
    email: String(fd.get("email") ?? "").toLowerCase().trim(),
  });
  if (!parsed.success) return { error: "Введите корректный email" };

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true },
  });
  // Anti-enumeration: same response shape regardless of whether user exists.
  if (user) {
    await prisma.passwordResetRequest.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    const { plain, hash } = generateToken();
    await prisma.passwordResetRequest.create({
      data: {
        userId: user.id,
        tokenHash: hash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    void sendPasswordReset(user.email, user.name ?? "Здравствуйте", plain).catch((e) =>
      console.error("[pwreset] email failed", e),
    );
    await logAuditEvent({ userId: user.id, eventType: "password.reset.requested" });
  }
  return { ok: true };
}

// =============================================================================
// PASSWORD RESET — apply
// =============================================================================

const resetApplySchema = z.object({
  token: z.string().min(10),
  password: passwordSchema,
});

export async function resetPasswordAction(
  _prev: AuthState,
  fd: FormData,
): Promise<AuthState> {
  const ip = await clientIp();
  const rl = rateLimitWithCleanup(`pwresetuse:${ip}`, 10, 600);
  if (!rl.allowed) {
    return { error: `Слишком много попыток. Попробуйте через ${Math.ceil(rl.resetIn / 60)} мин.` };
  }
  const parsed = resetApplySchema.safeParse({
    token: fd.get("token"),
    password: fd.get("password"),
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

  const tokenHash = hashToken(parsed.data.token);
  const request = await prisma.passwordResetRequest.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!request || request.usedAt || request.expiresAt < new Date()) {
    return { error: "Ссылка недействительна или истекла. Запросите новую." };
  }

  const newHash = await bcrypt.hash(parsed.data.password, 12);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: request.userId },
      data: { passwordHash: newHash, passwordChangedAt: new Date(), failedSignInCount: 0, lockedUntil: null },
    }),
    prisma.passwordResetRequest.update({
      where: { id: request.id },
      data: { usedAt: new Date() },
    }),
  ]);
  await logAuditEvent({ userId: request.userId, eventType: "password.reset.completed" });
  return { ok: true };
}

// =============================================================================
// SIGN-OUT
// =============================================================================

export async function signOutAction() {
  await logAuditEvent({ eventType: "user.signout" });
  await signOut({ redirect: false });
  return { ok: true };
}
