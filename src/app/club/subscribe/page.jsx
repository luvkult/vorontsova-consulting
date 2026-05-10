import Link from "next/link";
import { redirect } from "next/navigation";

import { requireAuth } from "@/lib/auth-helpers";
import AuthShell from "@/components/auth/AuthShell";
import SubscribeForm from "@/components/club/SubscribeForm";
import { CLUB_PLAN, hasActiveClubSubscription } from "@/lib/subscription";

export const metadata = {
    title: "Вступить в клуб — Воронцова Консалтинг",
    description: "Оформление подписки на клуб выпускниц с правом отмены в один клик.",
};

export default async function SubscribePage() {
    const session = await requireAuth("/club/subscribe");
    const userId = session.user.id;
    if (await hasActiveClubSubscription(userId)) redirect("/club");

    return (
        <AuthShell
            overline="Клуб выпускниц"
            prefix={`${CLUB_PLAN.amountRub} ₽`}
            accent="в месяц"
            lead="Закрытый форум, ежемесячные встречи с экспертами, нетворкинг с выпускницами школы."
            footer={
                <span>
                    Согласно ФЗ-376 от 15.10.2025 — подписку можно отменить в один клик в{" "}
                    <Link href="/account/subscription" className="auth-form__link">личном кабинете</Link>.
                    После отмены доступ останется до конца оплаченного периода.
                </span>
            }
        >
            <SubscribeForm amountRub={CLUB_PLAN.amountRub} />
        </AuthShell>
    );
}
