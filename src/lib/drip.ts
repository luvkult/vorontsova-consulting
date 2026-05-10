// Pure helpers for drip-content unlock decisions. Used by RSC pages and
// server actions — keep stateless and side-effect-free.

const DAY_MS = 24 * 60 * 60 * 1000;

type LessonInput = { dripUnlockDays: number };
type PurchaseInput = { unlockBaseAt: Date | null };

export function lessonUnlockDate(
  purchase: PurchaseInput,
  lesson: LessonInput,
): Date | null {
  if (!purchase.unlockBaseAt) return null;
  return new Date(purchase.unlockBaseAt.getTime() + lesson.dripUnlockDays * DAY_MS);
}

export function isLessonUnlocked(
  purchase: PurchaseInput,
  lesson: LessonInput,
  now = new Date(),
): boolean {
  const unlockAt = lessonUnlockDate(purchase, lesson);
  if (!unlockAt) return false;
  return unlockAt.getTime() <= now.getTime();
}

export function daysUntilUnlock(
  purchase: PurchaseInput,
  lesson: LessonInput,
  now = new Date(),
): number {
  const unlockAt = lessonUnlockDate(purchase, lesson);
  if (!unlockAt) return Infinity;
  const diffMs = unlockAt.getTime() - now.getTime();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / DAY_MS);
}
