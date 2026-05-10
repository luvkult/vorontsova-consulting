import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AuthShell from "@/components/auth/AuthShell";
import SignUpForm from "@/components/auth/SignUpForm";

export const metadata = {
    title: "Регистрация — Воронцова Консалтинг",
    description: "Создайте аккаунт в школе бизнес-наставничества Воронцова Консалтинг — и получите доступ к курсам, клубу и менторингу.",
};

export default async function SignUpPage() {
    const session = await auth();
    if (session?.user) redirect("/account");
    return (
        <AuthShell
            overline="Присоединиться к школе"
            prefix="Запускаем"
            accent="ваш бизнес"
            suffix="вместе"
            lead="Несколько шагов — и вы внутри программ Марии Воронцовой и команды наставников."
        >
            <SignUpForm />
        </AuthShell>
    );
}
