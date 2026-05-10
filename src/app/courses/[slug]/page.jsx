import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import { CourseJsonLd, BreadcrumbsJsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

const formatPrice = (rub) => new Intl.NumberFormat("ru-RU").format(rub) + " ₽";
const formatDuration = (days) => {
    if (days <= 31) return `${days} дн.`;
    return `${Math.round(days / 30)} мес.`;
};

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const course = await prisma.course.findUnique({ where: { slug }, select: { title: true, summary: true } });
    if (!course) return { title: "Курс не найден" };
    return {
        title: `${course.title} — Воронцова Консалтинг`,
        description: course.summary,
    };
}

export default async function CourseDetailPage({ params }) {
    const { slug } = await params;
    const course = await prisma.course.findUnique({
        where: { slug, isPublished: true },
        include: { lessons: { orderBy: { orderIndex: "asc" } } },
    });

    if (!course) notFound();

    return (
        <PageShell>
            <CourseJsonLd course={course} />
            <BreadcrumbsJsonLd
                items={[
                    { name: "Главная", url: "/" },
                    { name: "Курсы", url: "/courses" },
                    { name: course.title, url: `/courses/${course.slug}` },
                ]}
            />
            <PageHero
                overline={course.mentorName}
                prefix=""
                accent={course.title}
                suffix=""
                lead={course.summary}
            />
            <div className="course-detail">
                <div className="course-detail__layout">
                    <div className="course-detail__about">
                        {course.fullDescription.split("\n").filter(Boolean).map((para, i) => (
                            <p key={i}>{para}</p>
                        ))}
                        <div className="course-detail__lessons">
                            <h2 className="course-detail__lessons-title">Программа курса</h2>
                            <ol className="lesson-list">
                                {course.lessons.map((lesson, i) => (
                                    <li key={lesson.id} className="lesson-list__item">
                                        <span className="lesson-list__num">{String(i + 1).padStart(2, "0")}</span>
                                        <span className="lesson-list__title">{lesson.title}</span>
                                        {lesson.hasHomework ? (
                                            <span className="lesson-list__badge">с домашкой</span>
                                        ) : null}
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                    <aside className="course-detail__sidebar">
                        <div className="course-detail__price">{formatPrice(course.priceRub)}</div>
                        <p className="course-detail__price-meta">Доступ {formatDuration(course.durationDays)} с момента покупки</p>
                        <a className="course-detail__cta" href={`/checkout/${course.slug}`}>
                            Оплатить и начать
                        </a>
                        <dl className="course-detail__sidebar-meta">
                            <dt>Уроков</dt><dd>{course.lessons.length}</dd>
                            <dt>С домашкой</dt><dd>{course.lessons.filter((l) => l.hasHomework).length}</dd>
                            <dt>Ментор</dt><dd>{course.mentorName}</dd>
                        </dl>
                    </aside>
                </div>
            </div>
        </PageShell>
    );
}
