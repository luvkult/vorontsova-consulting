import Link from "next/link";

import { prisma } from "@/lib/db";
import SequenceCreateForm from "@/components/admin/SequenceCreateForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Email-цепочки — Админка" };

export default async function AdminSequencesPage() {
    const sequences = await prisma.emailSequence.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            _count: { select: { steps: true, enrollments: true } },
        },
    });

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Email-цепочки</h1>
                <p className="admin-page__lead">Drip-кампании. Каждая цепочка — последовательность писем с задержкой между ними.</p>
            </header>

            <section className="admin-section">
                <h2 className="admin-section__title">Существующие цепочки</h2>
                {sequences.length === 0 ? (
                    <p style={{ color: "#6b6766" }}>Пока нет цепочек.</p>
                ) : (
                    <ul className="admin-list">
                        {sequences.map((s) => (
                            <li key={s.id} className="admin-list__item">
                                <Link href={`/admin/sequences/${s.id}`} className="admin-list__link">
                                    <strong>{s.title}</strong>
                                    <span className="admin-list__sub">
                                        slug: <code>{s.slug}</code> · {s._count.steps} шагов · {s._count.enrollments} подписан · {s.isActive ? "активна" : "неактивна"}
                                        {s.autoEnrollOnSignup ? " · авто-enroll" : ""}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="admin-section">
                <h2 className="admin-section__title">Создать новую</h2>
                <SequenceCreateForm />
            </section>
        </>
    );
}
