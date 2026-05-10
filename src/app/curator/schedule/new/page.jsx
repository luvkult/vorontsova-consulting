import { requireCuratorOrAdmin } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import CreateSlotForm from "@/components/booking/CreateSlotForm";

export const metadata = {
    title: "Опубликовать слот — Воронцова Консалтинг",
};

export default async function NewSlotPage() {
    await requireCuratorOrAdmin();
    return (
        <PageShell>
            <PageHero
                overline="Кабинет куратора"
                prefix="Новый"
                accent="слот"
                lead="Время — во владивостокской зоне (UTC+10). Слот должен быть как минимум за 30 минут до начала."
            />
            <section className="page-section page-section--narrow">
                <CreateSlotForm />
            </section>
        </PageShell>
    );
}
