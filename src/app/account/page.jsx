import Link from "next/link";

import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import SignOutButton from "@/components/auth/SignOutButton";
import ProfileForm from "@/components/auth/ProfileForm";
import { hasActiveClubSubscription } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Кабинет — Воронцова Консалтинг",
    description: "Личный кабинет ученицы школы Воронцова Консалтинг.",
};

const formatPrice = (rub) => new Intl.NumberFormat("ru-RU").format(rub) + " ₽";

const formatDateRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(date);

export default async function AccountPage() {
    const session = await requireAuth("/account");
    const userId = session.user.id;
    const rawName = session.user?.name?.trim() || "";
    const name = rawName.split(/\s+/)[0] || "ученица";

    const me = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, image: true },
    });

    const [paid, pending, hasClub] = await Promise.all([
        prisma.coursePurchase.findMany({
            where: { userId, status: "PAID" },
            orderBy: { paidAt: "desc" },
            include: { course: { select: { slug: true, title: true, summary: true, durationDays: true } } },
        }),
        prisma.coursePurchase.findMany({
            where: { userId, status: "PENDING" },
            orderBy: { createdAt: "desc" },
            include: { course: { select: { slug: true, title: true } } },
        }),
        hasActiveClubSubscription(userId),
    ]);

    return (
        <PageShell>
            <PageHero
                overline="Личный кабинет"
                prefix="Здравствуйте,"
                accent={name}
                lead="Здесь — ваши курсы и прогресс по обучению. Скоро добавим расписание занятий и домашки."
            />

            <section className="page-section page-section--narrow">
                <h2 className="page-section__heading">Мои курсы</h2>
                {paid.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok" style={{ marginBottom: 24 }}>
                        Пока ни один курс не куплен. <Link href="/courses" className="auth-form__link">Перейти в каталог</Link>
                    </div>
                ) : (
                    <div className="account-purchases">
                        {paid.map((p) => (
                            <article key={p.id} className="account-purchase">
                                <div className="account-purchase__head">
                                    <h3 className="account-purchase__title">{p.course.title}</h3>
                                    <span className="account-purchase__badge">Доступ открыт</span>
                                </div>
                                <p className="account-purchase__summary">{p.course.summary}</p>
                                <dl className="account-purchase__meta">
                                    <div><dt>Оплачено</dt><dd>{p.paidAt ? formatDateRu(p.paidAt) : "—"}</dd></div>
                                    <div><dt>Доступ до</dt><dd>{p.expiresAt ? formatDateRu(p.expiresAt) : "—"}</dd></div>
                                    <div><dt>Сумма</dt><dd>{formatPrice(p.amountRub)}</dd></div>
                                </dl>
                                <Link href={`/learn/${p.course.slug}`} className="account-purchase__cta">
                                    Перейти к обучению →
                                </Link>
                            </article>
                        ))}
                    </div>
                )}

                {pending.length > 0 ? (
                    <div style={{ marginTop: 32 }}>
                        <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>В процессе оплаты</h3>
                        <ul className="account-pending">
                            {pending.map((p) => (
                                <li key={p.id} className="account-pending__item">
                                    <span>{p.course.title}</span>
                                    <Link href={`/checkout/${p.course.slug}`} className="auth-form__link">Завершить оплату</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}

                <div style={{ marginTop: 32, display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <Link href="/account/subscription" className="auth-form__submit auth-form__submit--ghost" style={{ maxWidth: 280 }}>
                        {hasClub ? "Подписка на клуб →" : "Оформить подписку на клуб"}
                    </Link>
                    {hasClub ? (
                        <Link href="/club" className="auth-form__submit auth-form__submit--ghost" style={{ maxWidth: 200 }}>
                            Открыть клуб
                        </Link>
                    ) : null}
                </div>

                <div style={{ marginTop: 48 }}>
                    <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Профиль</h3>
                    <ProfileForm defaultName={me?.name ?? ""} defaultImage={me?.image ?? ""} />
                </div>

                <div style={{ marginTop: 32 }}>
                    <SignOutButton />
                </div>
            </section>
        </PageShell>
    );
}
