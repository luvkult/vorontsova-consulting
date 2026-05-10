// CIDR allowlist for ЮKassa webhook callers. Source: yookassa.ru/developers/using-api/webhooks (verified 2026-05-07).
// IPv4-only here — IPv6 deliveries are rare on Russian VPSes; if we see them we add later.

const YOOKASSA_CIDRS_V4 = [
  "185.71.76.0/27",
  "185.71.77.0/27",
  "77.75.153.0/25",
  "77.75.154.128/25",
  // Single-host fallbacks observed in past incidents:
  "77.75.156.11/32",
  "77.75.156.35/32",
];

function ipToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    const v = Number(p);
    if (!Number.isInteger(v) || v < 0 || v > 255) return null;
    n = (n << 8) + v;
  }
  // Coerce to unsigned 32-bit — JS bitwise ops sign-extend.
  return n >>> 0;
}

function inCidr(ip: string, cidr: string): boolean {
  const [base, mask] = cidr.split("/");
  const m = Number(mask);
  const a = ipToInt(ip);
  const b = ipToInt(base);
  if (a == null || b == null || !Number.isInteger(m)) return false;
  if (m === 0) return true;
  const shift = 32 - m;
  return (a >>> shift) === (b >>> shift);
}

export function isYookassaIp(ip: string): boolean {
  if (!ip) return false;
  // Strip IPv6 mapping prefix on dual-stack proxies (::ffff:1.2.3.4).
  const v4 = ip.replace(/^::ffff:/i, "");
  return YOOKASSA_CIDRS_V4.some((cidr) => inCidr(v4, cidr));
}

// In dev / behind multi-hop proxies we want to bypass the CIDR check rather
// than reject every incoming test webhook from ngrok / localtunnel.
export function isYookassaIpAllowed(ip: string): boolean {
  if (process.env.YOOKASSA_ALLOW_ANY_IP === "true") return true;
  return isYookassaIp(ip);
}
