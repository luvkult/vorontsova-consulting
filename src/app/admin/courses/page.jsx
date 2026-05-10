import Link from "next/link";

import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "Курсы — Админка" };

const formatRub = (rub) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(rub);

export default async function AdminCoursesPage() {
    const courses = await prisma.course.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            _count: { select: { lessons: true, purchases: true } },
        },
    });

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Курсы</h1>
                <p className="admin-page__lead">Управление каталогом и публикацией.</p>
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
                                <Link href={`/courses/${c.slug}`} className="auth-form__link">{c.title}</Link>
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
            <p style={{ color: "#6b6766", marginTop: 16, fontSize: "0.9rem" }}>
                Создание/редактирование курсов и уроков — через Prisma Studio (<code>npm run db:studio</code>) либо seed-скрипт. Полный CRUD-UI добавим в Phase L при необходимости.
            </p>
        </>
    );
}
