import Link from "next/link";

import { prisma } from "@/lib/db";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import SlotCard from "@/components/booking/SlotCard";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Запись на встречу — Воронцова Консалтинг",
    description: "Свободные окна для 1-на-1 встреч с менторами школы.",
};

export default async function BookingListPage() {
    const slots = await prisma.bookingSlot.findMany({
        where: { status: "AVAILABLE", startAt: { gt: new Date() } },
        orderBy: { startAt: "asc" },
        include: { host: { select: { name: true } } },
        take: 80,
    });

    return (
        <PageShell>
            <PageHero
                overline="Календарь школы"
                prefix="Запись"
                accent="на встречу"
                lead="Свободные окна для 1-на-1 разбора с менторами. Время указано во владивостокской зоне (UTC+10)."
            />
            <section className="page-section page-section--narrow">
                {slots.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok">
                        Свободных окон сейчас нет. Подпишитесь на <Link href="/club" className="auth-form__link">клуб</Link> — там анонсируем новые слоты первыми.
                    </div>
                ) : (
                    <div className="slot-list">
                        {slots.map((s) => (
                            <SlotCard key={s.id} slot={s} />
                        ))}
                    </div>
                )}
            </section>
        </PageShell>
    );
}
