import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "Сводка — Админка" };

const formatRub = (rub) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(rub);

const formatRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" }).format(date);

export default async function AdminDashboard() {
    const [
        usersCount,
        studentsCount,
        coursesCount,
        paidCount,
        revenueAgg,
        activeSubs,
        pendingHomework,
        upcomingBookings,
        recentEvents,
    ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: "STUDENT" } }),
        prisma.course.count({ where: { isPublished: true } }),
        prisma.coursePurchase.count({ where: { status: "PAID" } }),
        prisma.coursePurchase.aggregate({
            _sum: { amountRub: true },
            where: { status: "PAID" },
        }),
        prisma.subscription.count({ where: { status: "ACTIVE" } }),
        prisma.homework.count({ where: { status: "SUBMITTED" } }),
        prisma.bookingSlot.count({ where: { status: "BOOKED", startAt: { gt: new Date() } } }),
        prisma.auditEvent.findMany({
            orderBy: { createdAt: "desc" },
            take: 12,
            include: { user: { select: { email: true, name: true } } },
        }),
    ]);

    const cards = [
        { title: "Пользователей", value: usersCount, sub: `${studentsCount} учениц` },
        { title: "Опубликованных курсов", value: coursesCount, sub: "" },
        { title: "Куплено курсов", value: paidCount, sub: formatRub(revenueAgg._sum.amountRub ?? 0) },
        { title: "Активных подписок клуба", value: activeSubs, sub: "" },
        { title: "Домашек на проверку", value: pendingHomework, sub: "" },
        { title: "Записей на встречи", value: upcomingBookings, sub: "" },
    ];

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Сводка</h1>
                <p className="admin-page__lead">Последние операции, ключевые метрики и быстрые действия.</p>
            </header>

            <div className="admin-cards">
                {cards.map((c) => (
                    <article key={c.title} className="admin-card">
                        <span className="admin-card__title">{c.title}</span>
                        <strong className="admin-card__value">{c.value}</strong>
                        {c.sub ? <span className="admin-card__sub">{c.sub}</span> : null}
                    </article>
                ))}
            </div>

            <section className="admin-section">
                <h2 className="admin-section__title">Последние события</h2>
                {recentEvents.length === 0 ? (
                    <p style={{ color: "#6b6766" }}>Пока пусто.</p>
                ) : (
                    <ul className="admin-feed">
                        {recentEvents.map((e) => (
                            <li key={e.id} className="admin-feed__item">
                                <span className="admin-feed__type">{e.eventType}</span>
                                <span className="admin-feed__user">{e.user?.email ?? "—"}</span>
                                <span className="admin-feed__date">{formatRu(e.createdAt)}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </>
    );
}
