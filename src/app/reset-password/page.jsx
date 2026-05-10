import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import ResetForm from "@/components/auth/ResetForm";

export const metadata = {
    title: "Новый пароль — Воронцова Консалтинг",
    description: "Задайте новый пароль для входа в кабинет ученицы.",
};

export default async function ResetPasswordPage({ searchParams }) {
    const sp = (await searchParams) ?? {};
    const token = typeof sp.token === "string" ? sp.token : "";

    if (!token) {
        return (
            <AuthShell
                overline="Сброс пароля"
                prefix="Ссылка"
                accent="устарела"
                lead="Похоже, ссылка из письма недействительна. Запросите новую — мы пришлём свежую."
                footer={<Link href="/forgot-password" className="auth-form__link">Запросить новую ссылку</Link>}
            >
                <div className="auth-form__alert auth-form__alert--err" role="alert">
                    Токен сброса не указан в адресе.
                </div>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            overline="Сброс пароля"
            prefix="Создайте"
            accent="новый пароль"
            lead="Минимум 8 символов: буква и цифра. Старый пароль перестанет работать сразу после сохранения."
        >
            <ResetForm token={token} />
        </AuthShell>
    );
}
