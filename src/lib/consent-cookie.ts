// Tiny cookie helper for the visitor's analytics-consent state. Used by
// CookieConsentBanner (sets) and YandexMetrica (reads). Stored as plain cookie
// "vc-consent" = "essential" | "all" with 365-day expiry.
//
// Server reads via next/headers; client reads via document.cookie.

export const CONSENT_COOKIE = "vc-consent";
export type ConsentValue = "essential" | "all";

export function readConsentFromDocument(): ConsentValue | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|;\s*)vc-consent=(essential|all)/);
  return m ? (m[1] as ConsentValue) : null;
}

export function writeConsentCookie(value: ConsentValue) {
  if (typeof document === "undefined") return;
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${oneYear}; SameSite=Lax`;
  window.dispatchEvent(new CustomEvent("vc-consent-change", { detail: value }));
}
