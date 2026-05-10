import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";

export const metadata = {
    title: "Оплата отменена — Воронцова Консалтинг",
};

export default function CheckoutCancelPage() {
    return (
        <AuthShell
            overline="Оплата отменена"
            prefix="Платёж не"
            accent="прошёл"
            lead="Если это было случайно — вернитесь к курсу и попробуйте ещё раз. Деньги не списались."
        >
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <Link href="/courses" className="auth-form__submit">Вернуться к курсам</Link>
                <Link href="/contacts" className="auth-form__submit auth-form__submit--ghost">Написать в поддержку</Link>
            </div>
        </AuthShell>
    );
}
