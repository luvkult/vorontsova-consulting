import { prisma } from "@/lib/db";
import { headers } from "next/headers";
import type { ConsentType } from "@/generated/prisma/client";

// Active consent text version. Bump on every legal-text change so historical
// acceptances remain intact and traceable per ФЗ-152 art. 9 п. 4.
export const CURRENT_CONSENT_VERSION = "2026-05-07";

export async function recordConsent(args: {
  userId?: string | null;
  email?: string | null;
  consentType: ConsentType;
  version?: string;
}) {
  const h = await headers();
  return prisma.consentLog.create({
    data: {
      userId: args.userId ?? null,
      email: args.email ?? null,
      consentType: args.consentType,
      version: args.version ?? CURRENT_CONSENT_VERSION,
      ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: h.get("user-agent") ?? null,
    },
  });
}

export async function hasActiveConsent(userId: string, type: ConsentType) {
  const c = await prisma.consentLog.findFirst({
    where: { userId, consentType: type, version: CURRENT_CONSENT_VERSION },
    orderBy: { acceptedAt: "desc" },
  });
  return !!c;
}
