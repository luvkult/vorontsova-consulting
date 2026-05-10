import Link from "next/link";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth-helpers";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import BookSlotForm from "@/components/booking/BookSlotForm";
import { formatSlotRange } from "@/lib/slot-format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { id } = await params;
    const slot = await prisma.bookingSlot.findUnique({
        where: { id },
        select: { startAt: true, durationMin: true, topic: true },
    });
    if (!slot) return { title: "Слот не найден" };
    return { title: `${slot.topic ?? "Встреча"} — ${formatSlotRange(slot.startAt, slot.durationMin)}` };
}

export default async function SlotDetailPage({ params }) {
    const { id } = await params;
    const session = await getSession();
    const slot = await prisma.bookingSlot.findUnique({
        where: { id },
        include: { host: { select: { name: true } } },
    });
    if (!slot) notFound();

    if (slot.status !== "AVAILABLE") {
        return (
            <PageShell>
                <PageHero
                    overline="Запись на встречу"
                    prefix="Слот"
                    accent="недоступен"
                    lead={
                        slot.status === "BOOKED"
                            ? "Это окно уже забронировано — выберите другое."
                            : "Слот закрыт. Откройте список свободных окон."
                    }
                />
                <section className="page-section page-section--narrow">
                    <Link href="/booking" className="auth-form__submit" style={{ display: "inline-block", maxWidth: 280 }}>
                        К списку слотов
                    </Link>
                </section>
            </PageShell>
        );
    }

    if (!session?.user) {
        return (
            <PageShell>
                <PageHero
                    overline="Запись на встречу"
                    prefix={slot.topic ?? "1-на-1 встреча"}
                    accent={`с ${slot.host.name ?? "ментором"}`}
                    lead={`${formatSlotRange(slot.startAt, slot.durationMin)} · бронирование доступно после входа.`}
                />
                <section className="page-section page-section--narrow">
                    <Link href={`/sign-in?callbackUrl=/booking/${slot.id}`} className="auth-form__submit" style={{ display: "inline-block", maxWidth: 280 }}>
                        Войти и записаться
                    </Link>
                </section>
            </PageShell>
        );
    }

    return (
        <PageShell>
            <PageHero
                overline="Запись на встречу"
                prefix={slot.topic ?? "1-на-1 встреча"}
                accent={`с ${slot.host.name ?? "ментором"}`}
                lead={`${formatSlotRange(slot.startAt, slot.durationMin)} · ${slot.durationMin} минут.`}
            />
            <section className="page-section page-section--narrow">
                <BookSlotForm slotId={slot.id} />
            </section>
        </PageShell>
    );
}
