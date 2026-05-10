import { prisma } from "@/lib/db";

const DAY_MS = 24 * 60 * 60 * 1000;

// Auto-enroll user into all sequences flagged autoEnrollOnSignup. Called from
// confirmSignUpCodeAction after promotion to a real User.
export async function autoEnrollOnSignup(userId: string) {
  const sequences = await prisma.emailSequence.findMany({
    where: { isActive: true, autoEnrollOnSignup: true },
    include: { steps: { orderBy: { orderIndex: "asc" }, take: 1 } },
  });
  for (const seq of sequences) {
    if (seq.steps.length === 0) continue;
    const firstStep = seq.steps[0];
    await prisma.sequenceEnrollment
      .upsert({
        where: { sequenceId_userId: { sequenceId: seq.id, userId } },
        create: {
          sequenceId: seq.id,
          userId,
          nextStepIndex: 0,
          nextStepDueAt: new Date(Date.now() + firstStep.delayDays * DAY_MS),
        },
        update: {},
      })
      .catch((e) => console.error("[sequences] auto-enroll failed", e));
  }
}

// Manual enroll from admin UI.
export async function enrollUserIntoSequence(sequenceId: string, userId: string) {
  const seq = await prisma.emailSequence.findUnique({
    where: { id: sequenceId },
    include: { steps: { orderBy: { orderIndex: "asc" }, take: 1 } },
  });
  if (!seq || seq.steps.length === 0) return null;
  const firstStep = seq.steps[0];
  return prisma.sequenceEnrollment.upsert({
    where: { sequenceId_userId: { sequenceId, userId } },
    create: {
      sequenceId,
      userId,
      nextStepIndex: 0,
      nextStepDueAt: new Date(Date.now() + firstStep.delayDays * DAY_MS),
    },
    update: {
      // Re-enroll: reset cursor + clear completion timestamps.
      nextStepIndex: 0,
      nextStepDueAt: new Date(Date.now() + firstStep.delayDays * DAY_MS),
      completedAt: null,
      unsubscribedAt: null,
    },
  });
}
