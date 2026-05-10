// Server-side verification of a Cloudflare Turnstile token. Required by docs —
// the client widget alone is not a security control. Tokens are single-use and
// expire after 300s; reuse must trigger a fresh challenge on the client.
//
// When TURNSTILE_SECRET_KEY is unset (local dev without keys) the verifier
// passes — captcha enforcement only kicks in once the secret is configured.

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type TurnstileResult = { ok: boolean; reason?: string };

export async function verifyTurnstileToken(
  token: string | null,
  remoteIp?: string,
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true };
  if (!token) return { ok: false, reason: "Подтвердите, что вы не робот" };

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp) body.set("remoteip", remoteIp);
    const res = await fetch(VERIFY_URL, { method: "POST", body });
    const data = (await res.json()) as { success: boolean; "error-codes"?: string[] };
    if (data.success) return { ok: true };
    return { ok: false, reason: "Капча не пройдена. Обновите и попробуйте ещё раз." };
  } catch {
    return { ok: false, reason: "Не удалось проверить капчу. Попробуйте ещё раз." };
  }
}
