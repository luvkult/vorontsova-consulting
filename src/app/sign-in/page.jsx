import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AuthShell from "@/components/auth/AuthShell";
import SignInForm from "@/components/auth/SignInForm";

export const metadata = {
    title: "Вход — Воронцова Консалтинг",
    description: "Вход в кабинет ученицы школы бизнес-наставничества Воронцова Консалтинг.",
};

export default async function SignInPage({ searchParams }) {
    const session = await auth();
    const sp = (await searchParams) ?? {};
    if (session?.user) {
        const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/account";
        redirect(next);
    }
    return (
        <AuthShell
            overline="Кабинет ученицы"
            prefix="С возвращением,"
            accent="рады видеть!"
            lead="Войдите в личный кабинет, чтобы продолжить обучение и встретиться с наставниками."
        >
            <SignInForm />
        </AuthShell>
    );
}
