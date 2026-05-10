import { prisma } from "@/lib/db";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import CourseCard from "@/components/courses/CourseCard";
import CoursesFormat from "@/components/courses/CoursesFormat";
import CoursesMentor from "@/components/courses/CoursesMentor";
import CoursesCompare from "@/components/courses/CoursesCompare";
import CoursesFaq from "@/components/courses/CoursesFaq";
import CoursesCta from "@/components/courses/CoursesCta";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Курсы и менторинг — Воронцова Консалтинг",
    description:
        "Программы для женщин, которые запускают и масштабируют бизнес: личный бренд, упаковка, продажи, менторинг 1-на-1.",
};

export default async function CoursesPage() {
    const courses = await prisma.course.findMany({
        where: { isPublished: true },
        orderBy: { createdAt: "asc" },
        include: {
            _count: { select: { lessons: true } },
            lessons: { select: { hasHomework: true } },
        },
    });

    const enriched = courses.map((c) => ({
        ...c,
        lessonsCount: c._count.lessons,
        homeworkCount: c.lessons.filter((l) => l.hasHomework).length,
    }));

    return (
        <PageShell>
            <PageHero
                overline="Программы школы"
                prefix="Курсы для женщин,"
                accent="готовых"
                suffix="зарабатывать"
                lead="Каждая программа — пошаговая система от идеи до результата. От 8 недель практики до индивидуального менторинга."
            />
            <section className="page-section">
                <div className="course-grid">
                    {enriched.map((course) => (
                        <CourseCard key={course.id} course={course} />
                    ))}
                </div>
            </section>

            <CoursesFormat />
            <CoursesMentor />
            <CoursesCompare courses={enriched} />
            <CoursesCta />
            <CoursesFaq />
        </PageShell>
    );
}
