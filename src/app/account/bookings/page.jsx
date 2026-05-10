import Link from "next/link";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import BookingCancelButton from "@/components/booking/BookingCancelButton";
import WherebyEmbed from "@/components/booking/WherebyEmbed";
import { formatSlotRange, isSlotLive } from "@/lib/slot-format";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Мои встречи — Воронцова Консалтинг",
};

export default async function MyBookingsPage() {
    const session = await requireAuth("/account/bookings");
    const userId = session.user.id;

    const upcoming = await prisma.bookingSlot.findMany({
        where: {
            attendeeId: userId,
            status: "BOOKED",
            startAt: { gt: new Date(Date.now() - 60 * 60_000) },
        },
        include: { host: { select: { name: true, email: true } } },
        orderBy: { startAt: "asc" },
    });

    const past = await prisma.bookingSlot.findMany({
        where: {
            attendeeId: userId,
            status: { in: ["COMPLETED", "CANCELED"] },
        },
        include: { host: { select: { name: true } } },
        orderBy: { startAt: "desc" },
        take: 12,
    });

    return (
        <PageShell>
            <PageHero
                overline="Личный кабинет"
                prefix="Мои"
                accent="встречи"
                lead="Запланированные сессии с менторами и история прошедших."
            />
            <section className="page-section page-section--narrow">
                <h2 className="page-section__heading">Предстоящие</h2>
                {upcoming.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok">
                        Нет запланированных встреч. <Link href="/booking" className="auth-form__link">Открыть свободные слоты</Link>
                    </div>
                ) : (
                    <ul className="booking-list">
                        {upcoming.map((b) => {
                            const live = isSlotLive(b.startAt, b.durationMin);
                            return (
                                <li key={b.id} className="booking-card">
                                    <header className="booking-card__head">
                                        <div>
                                            <h3 className="booking-card__title">{b.topic ?? "1-на-1 встреча"}</h3>
                                            <p className="booking-card__sub">с {b.host.name ?? "ментором"}</p>
                                        </div>
                                        <span className={`booking-card__badge ${live ? "booking-card__badge--live" : ""}`}>
                                            {live ? "Идёт сейчас" : formatSlotRange(b.startAt, b.durationMin)}
                                        </span>
                                    </header>
                                    {live && b.wherebyRoomUrl ? (
                                        <WherebyEmbed roomUrl={b.wherebyRoomUrl} />
                                    ) : b.wherebyRoomUrl ? (
                                        <p className="booking-card__hint">
                                            Ссылка на видео-комнату: <a href={b.wherebyRoomUrl} target="_blank" rel="noreferrer" className="auth-form__link">открыть</a> (кнопка станет активной за 15 минут до встречи).
                                        </p>
                                    ) : null}
                                    <div className="booking-card__actions">
                                        <BookingCancelButton slotId={b.id} />
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                {past.length > 0 ? (
                    <>
                        <h3 className="page-section__heading" style={{ fontSize: "1.3rem", marginTop: 32 }}>История</h3>
                        <ul className="booking-list">
                            {past.map((b) => (
                                <li key={b.id} className="booking-card booking-card--past">
                                    <header className="booking-card__head">
                                        <div>
                                            <h3 className="booking-card__title">{b.topic ?? "1-на-1 встреча"}</h3>
                                            <p className="booking-card__sub">с {b.host.name ?? "ментором"} · {formatSlotRange(b.startAt, b.durationMin)}</p>
                                        </div>
                                        <span className={`booking-card__badge booking-card__badge--${b.status.toLowerCase()}`}>
                                            {b.status === "COMPLETED" ? "Прошла" : "Отменена"}
                                        </span>
                                    </header>
                                </li>
                            ))}
                        </ul>
                    </>
                ) : null}
            </section>
        </PageShell>
    );
}
