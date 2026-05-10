import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import LessonPlayer from "@/components/learn/LessonPlayer";
import HomeworkForm from "@/components/learn/HomeworkForm";
import { isLessonUnlocked, lessonUnlockDate } from "@/lib/drip";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { slug, lessonSlug } = await params;
    const lesson = await prisma.lesson.findFirst({
        where: { slug: lessonSlug, course: { slug } },
        select: { title: true, course: { select: { title: true } } },
    });
    if (!lesson) return { title: "Урок не найден" };
    return {
        title: `${lesson.title} — ${lesson.course.title}`,
    };
}

const formatDateRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long" }).format(date);

export default async function LessonPage({ params }) {
    const { slug, lessonSlug } = await params;
    const session = await requireAuth(`/learn/${slug}/${lessonSlug}`);
    const userId = session.user.id;
    const role = session.user.role;
    const isStaff = role === "ADMIN" || role === "CURATOR";

    const course = await prisma.course.findUnique({
        where: { slug },
        select: { id: true, slug: true, title: true, mentorName: true },
    });
    if (!course) notFound();

    const lesson = await prisma.lesson.findFirst({
        where: { slug: lessonSlug, courseId: course.id },
    });
    if (!lesson) notFound();

    let purchase = null;
    if (!isStaff) {
        purchase = await prisma.coursePurchase.findFirst({
            where: { userId, courseId: course.id, status: "PAID" },
            select: { id: true, unlockBaseAt: true },
        });
        if (!purchase) redirect(`/courses/${slug}`);
        if (!isLessonUnlocked(purchase, lesson)) {
            const unlockAt = lessonUnlockDate(purchase, lesson);
            return (
                <PageShell>
                    <PageHero
                        overline={course.title}
                        prefix={lesson.title}
                        accent="ещё закрыт"
                        lead={
                            unlockAt
                                ? `Урок откроется ${formatDateRu(unlockAt)} — это часть расписания курса.`
                                : "Урок откроется по расписанию."
                        }
                    />
                    <section className="page-section page-section--narrow">
                        <Link href={`/learn/${slug}`} className="auth-form__link">← Назад к программе курса</Link>
                    </section>
                </PageShell>
            );
        }
    }

    const [progress, homework, allLessons] = await Promise.all([
        prisma.lessonProgress.findUnique({
            where: { userId_lessonId: { userId, lessonId: lesson.id } },
        }),
        lesson.hasHomework
            ? prisma.homework.findFirst({
                where: { lessonId: lesson.id, authorId: userId },
                orderBy: { submittedAt: "desc" },
            })
            : Promise.resolve(null),
        prisma.lesson.findMany({
            where: { courseId: course.id },
            orderBy: { orderIndex: "asc" },
            select: { id: true, slug: true, orderIndex: true, title: true },
        }),
    ]);

    const idx = allLessons.findIndex((l) => l.id === lesson.id);
    const prev = idx > 0 ? allLessons[idx - 1] : null;
    const next = idx < allLessons.length - 1 ? allLessons[idx + 1] : null;

    return (
        <PageShell>
            <PageHero
                overline={`${course.title} · урок ${idx + 1}/${allLessons.length}`}
                prefix={lesson.title}
                accent=""
                lead={course.mentorName}
            />
            <section className="page-section page-section--narrow">
                <LessonPlayer
                    lessonId={lesson.id}
                    playbackId={lesson.muxPlaybackId}
                    alreadyCompleted={!!progress}
                />

                <article className="lesson-content">
                    <ReactMarkdown>{lesson.contentMd}</ReactMarkdown>
                </article>

                {lesson.hasHomework ? (
                    <section className="lesson-homework">
                        <h2 className="page-section__heading" style={{ fontSize: "1.5rem" }}>Домашнее задание</h2>
                        <HomeworkForm lessonId={lesson.id} existing={homework} />
                    </section>
                ) : null}

                <nav className="lesson-nav">
                    {prev ? (
                        <Link href={`/learn/${slug}/${prev.slug}`} className="lesson-nav__link">
                            ← {prev.title}
                        </Link>
                    ) : <span />}
                    {next ? (
                        <Link href={`/learn/${slug}/${next.slug}`} className="lesson-nav__link lesson-nav__link--right">
                            {next.title} →
                        </Link>
                    ) : <Link href={`/learn/${slug}`} className="lesson-nav__link lesson-nav__link--right">
                        К программе курса →
                    </Link>}
                </nav>
            </section>
        </PageShell>
    );
}
