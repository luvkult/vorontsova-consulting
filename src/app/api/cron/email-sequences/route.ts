import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

// Daily cron — process enrollments whose nextStepDueAt has passed.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, reason: "no-secret" }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, reason: "unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const due = await prisma.sequenceEnrollment.findMany({
    where: {
      nextStepDueAt: { lte: now },
      completedAt: null,
      unsubscribedAt: null,
    },
    include: {
      sequence: {
        include: { steps: { orderBy: { orderIndex: "asc" } } },
      },
      user: { select: { email: true, name: true } },
    },
    take: 200,
  });

  let dispatched = 0;

  for (const enr of due) {
    if (!enr.sequence.isActive) continue;
    const step = enr.sequence.steps[enr.nextStepIndex ?? 0];
    if (!step) {
      // Out of bounds — mark completed.
      await prisma.sequenceEnrollment.update({
        where: { id: enr.id },
        data: { completedAt: now, nextStepDueAt: null, nextStepIndex: null },
      });
      continue;
    }

    try {
      await sendEmail({
        to: enr.user.email,
        subject: step.subject,
        html: simpleMarkdownToHtml(step.bodyMd, enr.user.name ?? "Здравствуйте"),
        text: step.bodyMd,
      });
      dispatched += 1;
    } catch (e) {
      console.error("[sequences] send failed", e);
      // Don't advance on failure — retry next day.
      continue;
    }

    const nextIdx = (enr.nextStepIndex ?? 0) + 1;
    const nextStep = enr.sequence.steps[nextIdx];
    if (!nextStep) {
      await prisma.sequenceEnrollment.update({
        where: { id: enr.id },
        data: { completedAt: now, nextStepDueAt: null, nextStepIndex: null },
      });
    } else {
      await prisma.sequenceEnrollment.update({
        where: { id: enr.id },
        data: {
          nextStepIndex: nextIdx,
          nextStepDueAt: new Date(now.getTime() + nextStep.delayDays * DAY_MS),
        },
      });
    }
  }

  return NextResponse.json({ ok: true, dispatched, processed: due.length });
}

// Tiny markdown shim — keeps the cron handler dependency-free. Renders
// **bold**, *italic*, links [text](url), paragraphs and substitutes {{name}}.
function simpleMarkdownToHtml(md: string, name: string): string {
  let html = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  html = html.replace(/{{name}}/g, name.split(/\s+/)[0]);
  html = html
    .split(/\n\n+/)
    .map((p) => `<p>${p.replace(/\n/g, "<br />")}</p>`)
    .join("\n");
  return `<div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:16px;line-height:1.6;color:#1a1a1a;max-width:560px">${html}</div>`;
}
