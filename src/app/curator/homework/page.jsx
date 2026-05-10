import { prisma } from "@/lib/db";
import { requireCuratorOrAdmin } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import HomeworkReviewCard from "@/components/learn/HomeworkReviewCard";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Домашки на проверку — Воронцова Консалтинг",
};

export default async function CuratorHomeworkPage() {
    await requireCuratorOrAdmin();

    const submitted = await prisma.homework.findMany({
        where: { status: "SUBMITTED" },
        include: {
            author: { select: { name: true, email: true } },
            lesson: { select: { title: true, course: { select: { title: true, slug: true } } } },
        },
        orderBy: { submittedAt: "asc" },
    });

    return (
        <PageShell>
            <PageHero
                overline="Кабинет куратора"
                prefix="Домашки на"
                accent="проверку"
                lead={`Сейчас в очереди ${submitted.length} ${submitted.length === 1 ? "работа" : submitted.length < 5 ? "работы" : "работ"}.`}
            />
            <section className="page-section page-section--narrow">
                {submitted.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok">
                        Очередь пуста. Возвращайтесь позже — новые работы приходят на email.
                    </div>
                ) : (
                    <div className="homework-review-list">
                        {submitted.map((hw) => (
                            <HomeworkReviewCard key={hw.id} homework={hw} />
                        ))}
                    </div>
                )}
            </section>
        </PageShell>
    );
}
