import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import CourseForm from "@/components/admin/CourseForm";
import LessonRowActions from "@/components/admin/LessonRowActions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { id } = await params;
    const c = await prisma.course.findUnique({ where: { id }, select: { title: true } });
    return { title: c ? `${c.title} — Админка` : "Курс не найден" };
}

export default async function EditCoursePage({ params }) {
    const { id } = await params;
    const course = await prisma.course.findUnique({
        where: { id },
        include: {
            lessons: { orderBy: { orderIndex: "asc" } },
            _count: { select: { purchases: true } },
        },
    });
    if (!course) notFound();

    return (
        <>
            <header className="admin-page__head">
                <Link href="/admin/courses" className="auth-form__link">← Курсы</Link>
                <h1 className="admin-page__title">{course.title}</h1>
                <p className="admin-page__lead">
                    Куплено: {course._count.purchases} · Уроков: {course.lessons.length}
                </p>
            </header>

            <section style={{ marginBottom: 48 }}>
                <h2 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: 16 }}>Настройки курса</h2>
                <CourseForm initial={course} />
            </section>

            <section>
                <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
                    <h2 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0 }}>Уроки</h2>
                    <Link href={`/admin/courses/${course.id}/lessons/new`} className="auth-form__submit">
                        + Новый урок
                    </Link>
                </header>
                {course.lessons.length === 0 ? (
                    <p style={{ color: "#6b6766", fontSize: "0.95rem" }}>Уроков пока нет.</p>
                ) : (
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th style={{ width: 60 }}>#</th>
                                <th>Заголовок</th>
                                <th>Slug</th>
                                <th>Drip</th>
                                <th>Mux</th>
                                <th>ДЗ</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {course.lessons.map((l) => (
                                <tr key={l.id}>
                                    <td>{l.orderIndex}</td>
                                    <td>
                                        <Link href={`/admin/courses/${course.id}/lessons/${l.id}`} className="auth-form__link">
                                            {l.title}
                                        </Link>
                                    </td>
                                    <td><code>{l.slug}</code></td>
                                    <td>{l.dripUnlockDays === 0 ? "сразу" : `+${l.dripUnlockDays}д`}</td>
                                    <td>{l.muxPlaybackId ? "✓" : "—"}</td>
                                    <td>{l.hasHomework ? "✓" : "—"}</td>
                                    <td><LessonRowActions lessonId={l.id} courseId={course.id} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </>
    );
}
