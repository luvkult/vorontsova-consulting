import Link from "next/link";

import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import CancelSubscriptionButton from "@/components/club/CancelSubscriptionButton";
import { CLUB_PLAN } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Подписка на клуб — Воронцова Консалтинг",
};

const formatRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(date);

const formatPrice = (rub) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(rub);

const STATUS_LABEL = {
    ACTIVE: "Активна",
    PAST_DUE: "Просрочена (повторим попытку списания)",
    CANCELED: "Отменена — доступ до конца оплаченного периода",
    INCOMPLETE: "Ожидает первой оплаты",
    EXPIRED: "Истекла",
};

export default async function SubscriptionPage() {
    const session = await requireAuth("/account/subscription");
    const userId = session.user.id;

    const sub = await prisma.subscription.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: {
            invoices: { orderBy: { createdAt: "desc" }, take: 12 },
        },
    });

    return (
        <PageShell>
            <PageHero
                overline="Личный кабинет"
                prefix="Подписка на"
                accent="клуб"
                lead="Управление подпиской и история списаний."
            />
            <section className="page-section page-section--narrow">
                {!sub ? (
                    <div className="auth-form__alert auth-form__alert--ok">
                        Подписка не оформлена. <Link href="/club/subscribe" className="auth-form__link">Оформить</Link>
                    </div>
                ) : (
                    <>
                        <div className="account-purchase" style={{ maxWidth: "100%", marginBottom: 24 }}>
                            <div className="account-purchase__head">
                                <h3 className="account-purchase__title">{CLUB_PLAN.title}</h3>
                                <span className="account-purchase__badge">{STATUS_LABEL[sub.status] ?? sub.status}</span>
                            </div>
                            <p className="account-purchase__summary">{CLUB_PLAN.description}</p>
                            <dl className="account-purchase__meta">
                                <div><dt>Стоимость</dt><dd>{formatPrice(sub.amountRub)} / 30 дней</dd></div>
                                <div><dt>След. списание</dt><dd>{sub.currentPeriodEnd ? formatRu(sub.currentPeriodEnd) : "—"}</dd></div>
                                <div><dt>Открыта</dt><dd>{formatRu(sub.createdAt)}</dd></div>
                            </dl>
                            {sub.canceledAt ? (
                                <div className="auth-form__alert auth-form__alert--err" style={{ margin: 0 }}>
                                    Подписка отменена {formatRu(sub.canceledAt)}. Доступ сохранится до{" "}
                                    {sub.currentPeriodEnd ? formatRu(sub.currentPeriodEnd) : "конца периода"}, после чего автосписания не будет.
                                </div>
                            ) : sub.status === "ACTIVE" || sub.status === "PAST_DUE" ? (
                                <CancelSubscriptionButton />
                            ) : sub.status === "INCOMPLETE" ? (
                                <Link href="/club/subscribe" className="auth-form__submit" style={{ display: "inline-block", maxWidth: 280 }}>
                                    Завершить оплату
                                </Link>
                            ) : sub.status === "EXPIRED" || sub.status === "CANCELED" ? (
                                <Link href="/club/subscribe" className="auth-form__submit" style={{ display: "inline-block", maxWidth: 280 }}>
                                    Возобновить
                                </Link>
                            ) : null}
                        </div>

                        {sub.invoices.length > 0 ? (
                            <div>
                                <h3 className="page-section__heading" style={{ fontSize: "1.2rem" }}>История списаний</h3>
                                <table className="account-invoices">
                                    <thead>
                                        <tr><th>Дата</th><th>Сумма</th><th>Статус</th></tr>
                                    </thead>
                                    <tbody>
                                        {sub.invoices.map((inv) => (
                                            <tr key={inv.id}>
                                                <td>{formatRu(inv.createdAt)}</td>
                                                <td>{formatPrice(inv.amountRub)}</td>
                                                <td className={`account-invoices__status account-invoices__status--${inv.status.toLowerCase()}`}>
                                                    {inv.status === "SUCCEEDED" ? "Списание прошло" : inv.status === "FAILED" ? "Не прошло" : "В обработке"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : null}
                    </>
                )}
            </section>
        </PageShell>
    );
}
