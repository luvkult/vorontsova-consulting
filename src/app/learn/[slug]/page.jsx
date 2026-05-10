import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import { isLessonUnlocked, lessonUnlockDate, daysUntilUnlock } from "@/lib/drip";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const course = await prisma.course.findUnique({ where: { slug }, select: { title: true } });
    return {
        title: course ? `${course.title} — обучение` : "Курс не найден",
    };
}

const formatDateRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long" }).format(date);

export default async function LearnIndex({ params }) {
    const { slug } = await params;
    const session = await requireAuth(`/learn/${slug}`);
    const userId = session.user.id;
    const role = session.user.role;

    const course = await prisma.course.findUnique({
        where: { slug },
        include: { lessons: { orderBy: { orderIndex: "asc" } } },
    });
    if (!course || !course.isPublished) notFound();

    const purchase = await prisma.coursePurchase.findFirst({
        where: { userId, courseId: course.id, status: "PAID" },
        select: { id: true, unlockBaseAt: true },
    });
    const isStaff = role === "ADMIN" || role === "CURATOR";
    if (!purchase && !isStaff) {
        redirect(`/courses/${course.slug}`);
    }

    const completedRows = await prisma.lessonProgress.findMany({
        where: { userId, lessonId: { in: course.lessons.map((l) => l.id) } },
        select: { lessonId: true },
    });
    const completedSet = new Set(completedRows.map((r) => r.lessonId));
    const unlockedAll = course.lessons.every((l) =>
        isStaff || (purchase && isLessonUnlocked(purchase, l)),
    );
    const completedAll = course.lessons.every((l) => completedSet.has(l.id));

    return (
        <PageShell>
            <PageHero
                overline={course.mentorName}
                prefix={course.title}
                accent="модули"
                lead="Уроки открываются по расписанию. После прохождения всех — получите сертификат школы."
            />
            <section className="page-section page-section--narrow">
                <ol className="learn-lessons">
                    {course.lessons.map((lesson, i) => {
                        const unlocked = isStaff || (purchase && isLessonUnlocked(purchase, lesson));
                        const completed = completedSet.has(lesson.id);
                        const unlockAt = purchase ? lessonUnlockDate(purchase, lesson) : null;
                        const days = purchase ? daysUntilUnlock(purchase, lesson) : 0;
                        return (
                            <li key={lesson.id} className={`learn-lesson ${completed ? "is-done" : unlocked ? "is-open" : "is-locked"}`}>
                                <span className="learn-lesson__num">{String(i + 1).padStart(2, "0")}</span>
                                <div className="learn-lesson__body">
                                    <h3 className="learn-lesson__title">{lesson.title}</h3>
                                    <div className="learn-lesson__meta">
                                        {completed ? <span className="learn-lesson__badge learn-lesson__badge--ok">Пройден</span> : null}
                                        {lesson.hasHomework ? <span className="learn-lesson__badge">с домашкой</span> : null}
                                        {!unlocked && unlockAt ? (
                                            <span className="learn-lesson__badge learn-lesson__badge--lock">
                                                Откроется {formatDateRu(unlockAt)} (через {days} дн.)
                                            </span>
                                        ) : null}
                                    </div>
                                </div>
                                {unlocked ? (
                                    <Link
                                        href={`/learn/${course.slug}/${lesson.slug}`}
                                        className="learn-lesson__cta"
                                    >
                                        {completed ? "Повторить" : "Начать"} →
                                    </Link>
                                ) : null}
                            </li>
                        );
                    })}
                </ol>

                {unlockedAll && completedAll ? (
                    <div style={{ marginTop: 32, textAlign: "center" }}>
                        <Link href={`/learn/${course.slug}/certificate`} className="auth-form__submit" style={{ display: "inline-block" }}>
                            Получить сертификат
                        </Link>
                    </div>
                ) : null}
            </section>
        </PageShell>
    );
}
