import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import ContactForm from "@/components/forms/ContactForm";

export const metadata = {
    title: "Контакты — Воронцова Консалтинг",
    description: "Адрес, карта, форма обратной связи школы бизнес-наставничества для женщин во Владивостоке.",
};

export default function ContactsPage() {
    return (
        <PageShell>
            <PageHero
                overline="Контакты"
                prefix="Напиши нам"
                accent="—"
                suffix="мы рядом"
                lead="Светланская 83, Владивосток. Telegram @vorontsovadvij. Или заполни форму ниже — куратор ответит в течение дня."
            />
            <section className="page-section page-section--narrow">
                <iframe
                    title="Воронцова Консалтинг — Владивосток"
                    className="contact-map"
                    src="https://yandex.ru/map-widget/v1/?ll=131.886390%2C43.116419&z=14&pt=131.886390%2C43.116419,pm2rdm"
                    loading="lazy"
                    allow="geolocation"
                />
                <ContactForm />
            </section>
        </PageShell>
    );
}
