import { prisma } from "@/lib/db";
import ThreadModerationRow from "@/components/admin/ThreadModerationRow";

export const dynamic = "force-dynamic";

export const metadata = { title: "Форум — Админка" };

export default async function AdminForumPage() {
    const threads = await prisma.clubThread.findMany({
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
        include: {
            author: { select: { name: true, email: true } },
            _count: { select: { comments: true } },
        },
        take: 200,
    });

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Форум клуба</h1>
                <p className="admin-page__lead">Закрепить, заблокировать или удалить тему.</p>
            </header>
            {threads.length === 0 ? (
                <p style={{ color: "#6b6766" }}>Тем пока нет.</p>
            ) : (
                <ul className="admin-list">
                    {threads.map((t) => (
                        <ThreadModerationRow key={t.id} thread={t} />
                    ))}
                </ul>
            )}
        </>
    );
}
