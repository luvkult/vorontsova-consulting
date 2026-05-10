import AuthShell from "@/components/auth/AuthShell";
import ForgotForm from "@/components/auth/ForgotForm";

export const metadata = {
    title: "Восстановление пароля — Воронцова Консалтинг",
    description: "Восстановите доступ к кабинету ученицы по email.",
};

export default function ForgotPasswordPage() {
    return (
        <AuthShell
            overline="Восстановление доступа"
            prefix="Забыли"
            accent="пароль?"
            lead="Это случается. Сейчас всё восстановим — отправим ссылку на ваш email."
        >
            <ForgotForm />
        </AuthShell>
    );
}
