import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import LessonForm from "@/components/admin/LessonForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { lessonId } = await params;
    const l = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { title: true } });
    return { title: l ? `${l.title} — урок` : "Урок не найден" };
}

export default async function EditLessonPage({ params }) {
    const { id, lessonId } = await params;
    const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson || lesson.courseId !== id) notFound();
    const course = await prisma.course.findUnique({ where: { id }, select: { title: true } });

    return (
        <>
            <header className="admin-page__head">
                <Link href={`/admin/courses/${id}`} className="auth-form__link">← {course.title}</Link>
                <h1 className="admin-page__title">{lesson.title}</h1>
            </header>
            <LessonForm courseId={id} initial={lesson} />
        </>
    );
}
