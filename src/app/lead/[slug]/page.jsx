import { notFound } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import LeadMagnetForm from "@/components/forms/LeadMagnetForm";

// Hardcoded lead-magnet catalog (will move to DB / CMS in later phase if scope grows).
const LEAD_MAGNETS = {
    "checklist-launch": {
        title: "Чек-лист запуска",
        accent: "за 7 дней",
        lead: "Пошаговый план: что сделать в первые 7 дней, чтобы продать свой первый продукт. PDF на 12 страниц.",
        overline: "Бесплатный материал",
    },
    "brand-canvas": {
        title: "Канвас личного бренда",
        accent: "—",
        lead: "Шаблон-карта позиционирования: миссия, ценности, целевая аудитория, контент-направления. Распечатай и заполни.",
        overline: "Бесплатный материал",
    },
};

export function generateStaticParams() {
    return Object.keys(LEAD_MAGNETS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const magnet = LEAD_MAGNETS[slug];
    if (!magnet) return { title: "Материал не найден" };
    return {
        title: `${magnet.title} — Воронцова Консалтинг`,
        description: magnet.lead,
    };
}

export default async function LeadMagnetPage({ params }) {
    const { slug } = await params;
    const magnet = LEAD_MAGNETS[slug];
    if (!magnet) notFound();

    return (
        <PageShell>
            <PageHero
                overline={magnet.overline}
                prefix={magnet.title}
                accent={magnet.accent}
                suffix=""
                lead={magnet.lead}
            />
            <section className="page-section page-section--narrow">
                <LeadMagnetForm leadSlug={slug} />
            </section>
        </PageShell>
    );
}
