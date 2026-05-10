import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import LessonForm from "@/components/admin/LessonForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Новый урок — Админка" };

export default async function NewLessonPage({ params }) {
    const { id } = await params;
    const course = await prisma.course.findUnique({
        where: { id },
        select: { id: true, title: true, lessons: { select: { orderIndex: true } } },
    });
    if (!course) notFound();

    const nextIndex = course.lessons.length === 0
        ? 0
        : Math.max(...course.lessons.map((l) => l.orderIndex)) + 1;

    return (
        <>
            <header className="admin-page__head">
                <Link href={`/admin/courses/${id}`} className="auth-form__link">← {course.title}</Link>
                <h1 className="admin-page__title">Новый урок</h1>
            </header>
            <LessonForm courseId={id} suggestedOrderIndex={nextIndex} />
        </>
    );
}
