import Link from "next/link";

import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Журнал событий — Админка" };

const PAGE_SIZE = 100;

const formatDateTime = (date) =>
    new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    }).format(date);

export default async function AdminAuditPage({ searchParams }) {
    const sp = (await searchParams) ?? {};
    const eventType = typeof sp.eventType === "string" ? sp.eventType.trim() : "";
    const userId = typeof sp.userId === "string" ? sp.userId.trim() : "";
    const page = Math.max(1, Number(sp.page) || 1);

    const where = {
        ...(eventType ? { eventType: { contains: eventType, mode: "insensitive" } } : {}),
        ...(userId ? { userId } : {}),
    };

    const [events, total] = await Promise.all([
        prisma.auditEvent.findMany({
            where,
            include: { user: { select: { email: true, name: true, role: true } } },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
        }),
        prisma.auditEvent.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Журнал событий</h1>
                <p className="admin-page__lead">
                    Append-only история действий — соответствие ст. 18.1 ФЗ-152 (учёт операций оператора).
                    Всего записей: {total.toLocaleString("ru-RU")}.
                </p>
            </header>

            <form className="admin-filters" method="get">
                <input
                    name="eventType"
                    defaultValue={eventType}
                    placeholder="Тип события (например: signin, course.purchased)"
                    className="auth-form__input"
                />
                <input
                    name="userId"
                    defaultValue={userId}
                    placeholder="ID пользователя (опционально)"
                    className="auth-form__input"
                />
                <button type="submit" className="auth-form__submit" style={{ maxWidth: 140 }}>Фильтр</button>
                {(eventType || userId) ? (
                    <Link href="/admin/audit" className="auth-form__link" style={{ alignSelf: "center" }}>сброс</Link>
                ) : null}
            </form>

            <table className="admin-table">
                <thead>
                    <tr>
                        <th style={{ minWidth: 150 }}>Время</th>
                        <th>Событие</th>
                        <th>Кто</th>
                        <th>Объект</th>
                        <th>IP</th>
                    </tr>
                </thead>
                <tbody>
                    {events.map((e) => (
                        <tr key={e.id}>
                            <td style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.82rem" }}>
                                {formatDateTime(e.createdAt)}
                            </td>
                            <td><code>{e.eventType}</code></td>
                            <td>
                                {e.user ? (
                                    <>
                                        <div>{e.user.name ?? e.user.email}</div>
                                        <small style={{ color: "#6b6766" }}>{e.user.role}</small>
                                    </>
                                ) : (
                                    <small style={{ color: "#999" }}>система</small>
                                )}
                            </td>
                            <td>
                                {e.targetType ? (
                                    <small>
                                        <code>{e.targetType}</code>
                                        {e.targetId ? <> · <code>{e.targetId.slice(0, 8)}</code></> : null}
                                    </small>
                                ) : "—"}
                            </td>
                            <td style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.78rem", color: "#6b6766" }}>
                                {e.ipAddress ?? "—"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {events.length === 0 ? (
                <p style={{ color: "#6b6766", marginTop: 16 }}>По заданным фильтрам ничего не нашлось.</p>
            ) : null}

            {totalPages > 1 ? (
                <nav style={{ display: "flex", gap: 4, justifyContent: "center", marginTop: 24, flexWrap: "wrap" }}>
                    {Array.from({ length: Math.min(totalPages, 20) }).map((_, i) => {
                        const n = i + 1;
                        const params = new URLSearchParams();
                        if (eventType) params.set("eventType", eventType);
                        if (userId) params.set("userId", userId);
                        params.set("page", String(n));
                        const isActive = n === page;
                        return (
                            <Link
                                key={n}
                                href={`?${params.toString()}`}
                                className={`admin-status admin-status--${isActive ? "paid" : "expired"}`}
                                style={{ minWidth: 36, textAlign: "center", textDecoration: "none" }}
                            >
                                {n}
                            </Link>
                        );
                    })}
                </nav>
            ) : null}
        </>
    );
}
