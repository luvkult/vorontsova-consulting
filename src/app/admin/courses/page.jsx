import Link from "next/link";

import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "Курсы — Админка" };

const formatRub = (rub) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(rub);

export default async function AdminCoursesPage() {
    const courses = await prisma.course.findMany({
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { lessons: true, purchases: true } } },
    });

    return (
        <>
            <header className="admin-page__head" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                <div>
                    <h1 className="admin-page__title">Курсы</h1>
                    <p className="admin-page__lead">Управление каталогом, ценами и публикацией.</p>
                </div>
                <Link href="/admin/courses/new" className="auth-form__submit" style={{ alignSelf: "flex-start" }}>
                    + Новый курс
                </Link>
            </header>
            <table className="admin-table">
                <thead>
                    <tr>
                        <th>Курс</th>
                        <th>Slug</th>
                        <th>Цена</th>
                        <th>Уроков</th>
                        <th>Куплено</th>
                        <th>Опубликован</th>
                    </tr>
                </thead>
                <tbody>
                    {courses.map((c) => (
                        <tr key={c.id}>
                            <td>
                                <Link href={`/admin/courses/${c.id}`} className="auth-form__link">{c.title}</Link>
                            </td>
                            <td><code>{c.slug}</code></td>
                            <td>{formatRub(c.priceRub)}</td>
                            <td>{c._count.lessons}</td>
                            <td>{c._count.purchases}</td>
                            <td>
                                <span className={`admin-status admin-status--${c.isPublished ? "paid" : "expired"}`}>
                                    {c.isPublished ? "да" : "нет"}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {courses.length === 0 ? (
                <p style={{ color: "#6b6766", marginTop: 24, fontSize: "0.95rem" }}>
                    Курсов пока нет. Создайте первый — кнопка справа сверху.
                </p>
            ) : null}
        </>
    );
}
