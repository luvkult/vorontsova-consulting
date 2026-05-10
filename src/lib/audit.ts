import { prisma } from "@/lib/db";
import { headers } from "next/headers";

// Append-only event ledger for ФЗ-152 art. 18.1 (учёт обработки персональных данных).
// Failures are swallowed — audit must never block the originating action.
export async function logAuditEvent(event: {
  userId?: string | null;
  eventType: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    const h = await headers();
    await prisma.auditEvent.create({
      data: {
        userId: event.userId ?? null,
        eventType: event.eventType,
        targetType: event.targetType,
        targetId: event.targetId,
        ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: h.get("user-agent") ?? null,
        metadata: event.metadata as never,
      },
    });
  } catch (err) {
    // Audit log failures are silenced — they must never break the user-facing action.
    console.error("[audit] write failed", err);
  }
}
