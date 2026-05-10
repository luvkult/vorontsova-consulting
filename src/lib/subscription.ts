import { prisma } from "@/lib/db";

// Single CLUB monthly plan for MVP — moved to a real plans table once we sell more.
export const CLUB_PLAN = {
  id: "CLUB_MONTHLY" as const,
  amountRub: Number(process.env.CLUB_PRICE_RUB ?? "1990"),
  title: "Клуб выпускниц",
  description: "Закрытое сообщество выпускниц, ежемесячные эфиры, форум",
  periodDays: 30,
};

export async function hasActiveClubSubscription(userId: string): Promise<boolean> {
  const sub = await prisma.subscription.findFirst({
    where: {
      userId,
      // ACTIVE always; CANCELED with currentPeriodEnd in the future = paid-through period.
      // PAST_DUE retains access during grace period (currentPeriodEnd not yet passed).
      OR: [
        { status: "ACTIVE" },
        {
          status: { in: ["CANCELED", "PAST_DUE"] },
          currentPeriodEnd: { gt: new Date() },
        },
      ],
    },
    select: { id: true },
  });
  return !!sub;
}

export function nextPeriodEnd(start: Date, periodDays: number): Date {
  return new Date(start.getTime() + periodDays * 24 * 60 * 60 * 1000);
}
