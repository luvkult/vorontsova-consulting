import Link from "next/link";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import { hasActiveClubSubscription, CLUB_PLAN } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Клуб выпускниц — Воронцова Консалтинг",
    description:
        "Закрытое сообщество предпринимательниц: нетворкинг, гостевые эксперты, совместные проекты. Подписка с правом отмены в один клик.",
};

const formatRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" }).format(date);

export default async function ClubPage() {
    const session = await getSession();
    const userId = session?.user ? session.user.id : null;
    const role = session?.user?.role;
    const isStaff = role === "ADMIN" || role === "CURATOR";

    let isMember = false;
    if (userId) isMember = isStaff || (await hasActiveClubSubscription(userId));

    if (!session?.user) {
        return (
            <PageShell>
                <PageHero
                    overline="Membership"
                    prefix="Клуб для тех,"
                    accent="кто уже"
                    suffix="в деле"
                    lead="Закрытое сообщество выпускниц с регулярными встречами, гостевыми экспертами и форумом."
                />
                <section className="page-section page-section--narrow">
                    <p className="page-section__lead">
                        Чтобы открыть форум и участвовать в обсуждениях, войдите в кабинет и оформите подписку на клуб.
                    </p>
                    <p className="page-section__lead">
                        <Link href={`/sign-in?callbackUrl=/club`} className="auth-form__submit" style={{ display: "inline-block" }}>
                            Войти
                        </Link>
                    </p>
                </section>
            </PageShell>
        );
    }

    if (!isMember) {
        redirect("/club/subscribe");
    }

    const threads = await prisma.clubThread.findMany({
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
        include: {
            author: { select: { name: true } },
            _count: { select: { comments: true } },
        },
        take: 50,
    });

    return (
        <PageShell>
            <PageHero
                overline="Клуб выпускниц"
                prefix="Лента"
                accent="клуба"
                lead="Темы, опыт и вопросы участниц. Будьте бережны к чужим историям."
            />
            <section className="page-section page-section--narrow">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
                    <h2 className="page-section__heading" style={{ margin: 0 }}>Темы</h2>
                    <Link href="/club/new-thread" className="auth-form__submit" style={{ maxWidth: 200, display: "inline-block" }}>
                        + Новая тема
                    </Link>
                </div>

                {threads.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok">
                        Пока пусто — будьте первой, кто откроет обсуждение.
                    </div>
                ) : (
                    <ul className="club-threads">
                        {threads.map((t) => (
                            <li key={t.id} className={`club-thread ${t.isPinned ? "is-pinned" : ""}`}>
                                <Link href={`/club/${t.id}`} className="club-thread__link">
                                    <h3 className="club-thread__title">
                                        {t.isPinned ? <span className="club-thread__pin" aria-hidden="true">📌</span> : null}
                                        {t.title}
                                    </h3>
                                    <p className="club-thread__meta">
                                        {t.author.name ?? "Анонимная"} · {formatRu(t.createdAt)} · {t._count.comments} ответов
                                    </p>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </PageShell>
    );
}
