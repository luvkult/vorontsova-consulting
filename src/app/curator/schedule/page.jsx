import Link from "next/link";

import { prisma } from "@/lib/db";
import { requireCuratorOrAdmin } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import BookingCancelButton from "@/components/booking/BookingCancelButton";
import { formatSlotRange } from "@/lib/slot-format";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Расписание встреч — Воронцова Консалтинг",
};

export default async function CuratorSchedulePage() {
    const session = await requireCuratorOrAdmin();
    const hostId = session.user.id;

    const slots = await prisma.bookingSlot.findMany({
        where: { hostId, startAt: { gt: new Date(Date.now() - 24 * 60 * 60_000) } },
        include: { attendee: { select: { name: true, email: true } } },
        orderBy: { startAt: "asc" },
    });

    const available = slots.filter((s) => s.status === "AVAILABLE");
    const booked = slots.filter((s) => s.status === "BOOKED");

    return (
        <PageShell>
            <PageHero
                overline="Кабинет куратора"
                prefix="Моё"
                accent="расписание"
                lead="Опубликованные слоты и предстоящие записи с ученицами."
            />
            <section className="page-section page-section--narrow">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
                    <h2 className="page-section__heading" style={{ margin: 0 }}>Предстоящие</h2>
                    <Link href="/curator/schedule/new" className="auth-form__submit" style={{ maxWidth: 220, display: "inline-block" }}>
                        + Опубликовать слот
                    </Link>
                </div>

                <h3 className="page-section__heading" style={{ fontSize: "1.2rem" }}>Бронирования</h3>
                {booked.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok">Пока никто не записался.</div>
                ) : (
                    <ul className="booking-list">
                        {booked.map((b) => (
                            <li key={b.id} className="booking-card">
                                <header className="booking-card__head">
                                    <div>
                                        <h3 className="booking-card__title">{b.topic ?? "1-на-1 встреча"}</h3>
                                        <p className="booking-card__sub">с {b.attendee?.name ?? "ученицей"} · {b.attendee?.email}</p>
                                    </div>
                                    <span className="booking-card__badge">{formatSlotRange(b.startAt, b.durationMin)}</span>
                                </header>
                                {b.attendeeNote ? (
                                    <p className="booking-card__note"><strong>Тема от ученицы:</strong> {b.attendeeNote}</p>
                                ) : null}
                                <div className="booking-card__actions">
                                    {b.wherebyRoomUrl ? (
                                        <a href={b.wherebyRoomUrl} target="_blank" rel="noreferrer" className="auth-form__submit" style={{ maxWidth: 240, display: "inline-block" }}>
                                            Открыть комнату
                                        </a>
                                    ) : null}
                                    <BookingCancelButton slotId={b.id} label="Отменить встречу" />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <h3 className="page-section__heading" style={{ fontSize: "1.2rem", marginTop: 32 }}>Свободные слоты</h3>
                {available.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok">Нет опубликованных свободных окон.</div>
                ) : (
                    <ul className="booking-list">
                        {available.map((b) => (
                            <li key={b.id} className="booking-card booking-card--available">
                                <header className="booking-card__head">
                                    <div>
                                        <h3 className="booking-card__title">{b.topic ?? "1-на-1 встреча"}</h3>
                                        <p className="booking-card__sub">{b.durationMin} мин</p>
                                    </div>
                                    <span className="booking-card__badge">{formatSlotRange(b.startAt, b.durationMin)}</span>
                                </header>
                                <div className="booking-card__actions">
                                    <BookingCancelButton slotId={b.id} label="Снять с публикации" />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </PageShell>
    );
}
