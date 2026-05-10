import Link from "next/link";
import CourseForm from "@/components/admin/CourseForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Новый курс — Админка" };

export default function NewCoursePage() {
    return (
        <>
            <header className="admin-page__head">
                <Link href="/admin/courses" className="auth-form__link">← Курсы</Link>
                <h1 className="admin-page__title">Новый курс</h1>
                <p className="admin-page__lead">Заполните основные поля. Уроки добавите после сохранения.</p>
            </header>
            <CourseForm />
        </>
    );
}
