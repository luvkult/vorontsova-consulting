import { createHash, randomBytes, randomInt } from "node:crypto";

// 32 bytes = 256 bits of entropy → 64 hex chars. Stored as hash, sent as plaintext.
export function generateToken() {
  const plain = randomBytes(32).toString("hex");
  return { plain, hash: hashToken(plain) };
}

// SHA-256 is appropriate here — these tokens are single-use and short-lived,
// not user passwords. Bcrypt-on-tokens is overkill and slows verification.
export function hashToken(plain: string) {
  return createHash("sha256").update(plain).digest("hex");
}

// 6-digit numeric code for email verification at sign-up. Padded so leading zeros are kept.
export function generateSixDigitCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}
