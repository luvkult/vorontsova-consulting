import { notFound } from "next/navigation";

import { prisma } from "@/lib/db";
import SequenceStepForm from "@/components/admin/SequenceStepForm";
import DeleteStepButton from "@/components/admin/DeleteStepButton";

export const dynamic = "force-dynamic";

export const metadata = { title: "Цепочка — Админка" };

export default async function SequenceDetailPage({ params }) {
    const { id } = await params;
    const sequence = await prisma.emailSequence.findUnique({
        where: { id },
        include: {
            steps: { orderBy: { orderIndex: "asc" } },
            _count: { select: { enrollments: true } },
        },
    });
    if (!sequence) notFound();

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">{sequence.title}</h1>
                <p className="admin-page__lead">
                    slug: <code>{sequence.slug}</code> · {sequence._count.enrollments} подписчиц · {sequence.isActive ? "активна" : "неактивна"}
                    {sequence.autoEnrollOnSignup ? " · авто-enroll на signup" : ""}
                </p>
            </header>

            <section className="admin-section">
                <h2 className="admin-section__title">Шаги</h2>
                {sequence.steps.length === 0 ? (
                    <p style={{ color: "#6b6766" }}>Шагов пока нет — добавьте ниже.</p>
                ) : (
                    <ol className="admin-steps">
                        {sequence.steps.map((step, i) => (
                            <li key={step.id} className="admin-step">
                                <header>
                                    <span className="admin-step__num">№{i + 1}</span>
                                    <span className="admin-step__delay">через {step.delayDays} дн.</span>
                                    <DeleteStepButton stepId={step.id} />
                                </header>
                                <h3 className="admin-step__subject">{step.subject}</h3>
                                <pre className="admin-step__body">{step.bodyMd}</pre>
                            </li>
                        ))}
                    </ol>
                )}
            </section>

            <section className="admin-section">
                <h2 className="admin-section__title">Добавить шаг</h2>
                <SequenceStepForm sequenceId={sequence.id} />
            </section>
        </>
    );
}
