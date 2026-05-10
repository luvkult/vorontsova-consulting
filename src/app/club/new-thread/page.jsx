import { redirect } from "next/navigation";

import { requireAuth } from "@/lib/auth-helpers";
import { hasActiveClubSubscription } from "@/lib/subscription";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import ThreadForm from "@/components/club/ThreadForm";

export const metadata = {
    title: "Новая тема в клубе — Воронцова Консалтинг",
};

export default async function NewThreadPage() {
    const session = await requireAuth("/club/new-thread");
    const userId = session.user.id;
    const role = session.user.role;
    const isStaff = role === "ADMIN" || role === "CURATOR";

    if (!isStaff && !(await hasActiveClubSubscription(userId))) {
        redirect("/club/subscribe");
    }

    return (
        <PageShell>
            <PageHero
                overline="Клуб выпускниц"
                prefix="Новая"
                accent="тема"
                lead="Опыт, вопрос, идея — поделитесь с участницами клуба."
            />
            <section className="page-section page-section--narrow">
                <ThreadForm />
            </section>
        </PageShell>
    );
}
