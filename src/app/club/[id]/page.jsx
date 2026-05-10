import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { hasActiveClubSubscription } from "@/lib/subscription";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import CommentForm from "@/components/club/CommentForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { id } = await params;
    const t = await prisma.clubThread.findUnique({ where: { id }, select: { title: true } });
    return { title: t ? `${t.title} — Клуб` : "Тема не найдена" };
}

const formatRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" }).format(date);

export default async function ThreadPage({ params }) {
    const { id } = await params;
    const session = await requireAuth(`/club/${id}`);
    const userId = session.user.id;
    const role = session.user.role;
    const isStaff = role === "ADMIN" || role === "CURATOR";

    if (!isStaff && !(await hasActiveClubSubscription(userId))) {
        redirect("/club/subscribe");
    }

    const thread = await prisma.clubThread.findUnique({
        where: { id },
        include: {
            author: { select: { name: true } },
            comments: {
                include: { author: { select: { name: true } } },
                orderBy: { createdAt: "asc" },
            },
        },
    });
    if (!thread) notFound();

    return (
        <PageShell>
            <PageHero
                overline="Клуб выпускниц"
                prefix=""
                accent={thread.title}
                lead={`${thread.author.name ?? "Анонимная"} · ${formatRu(thread.createdAt)}`}
            />
            <section className="page-section page-section--narrow">
                <Link href="/club" className="auth-form__link">← К ленте клуба</Link>

                <article className="club-post">
                    <ReactMarkdown>{thread.contentMd}</ReactMarkdown>
                </article>

                <h2 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Комментарии</h2>

                {thread.comments.length === 0 ? (
                    <p className="page-section__lead">Пока нет ответов — будьте первой.</p>
                ) : (
                    <ul className="club-comments">
                        {thread.comments.map((c) => (
                            <li key={c.id} className="club-comment">
                                <header className="club-comment__head">
                                    <strong>{c.author.name ?? "Анонимная"}</strong>
                                    <span className="club-comment__date">{formatRu(c.createdAt)}</span>
                                </header>
                                <div className="club-comment__body">
                                    <ReactMarkdown>{c.contentMd}</ReactMarkdown>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {!thread.isLocked ? (
                    <div style={{ marginTop: 32 }}>
                        <CommentForm threadId={thread.id} />
                    </div>
                ) : (
                    <div className="auth-form__alert auth-form__alert--err" style={{ marginTop: 24 }}>
                        Тема закрыта для новых комментариев.
                    </div>
                )}
            </section>
        </PageShell>
    );
}
