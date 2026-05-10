import { notFound } from "next/navigation";

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth-helpers";
import AuthShell from "@/components/auth/AuthShell";
import CheckoutForm from "@/components/checkout/CheckoutForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const course = await prisma.course.findUnique({ where: { slug }, select: { title: true } });
    return {
        title: course ? `Оплата «${course.title}» — Воронцова Консалтинг` : "Оплата — Воронцова Консалтинг",
        description: "Оплата курса школы бизнес-наставничества Воронцова Консалтинг через ЮKassa.",
    };
}

function priceFormat(rub) {
    return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(rub);
}

export default async function CheckoutPage({ params }) {
    const { slug } = await params;
    const course = await prisma.course.findUnique({
        where: { slug },
        select: {
            id: true,
            slug: true,
            title: true,
            summary: true,
            priceRub: true,
            durationDays: true,
            isPublished: true,
        },
    });
    if (!course || !course.isPublished) notFound();

    const session = await getSession();
    let defaultEmail = session?.user?.email ?? "";
    let defaultName = session?.user?.name ?? "";
    let defaultPhone = "";
    if (session?.user?.id) {
        const u = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { phone: true },
        });
        defaultPhone = u?.phone ?? "";
    }

    return (
        <AuthShell
            overline="Оплата курса"
            prefix={course.title}
            accent={priceFormat(course.priceRub)}
            lead={`${course.summary} · доступ ${course.durationDays} дней с момента оплаты.`}
            footer={
                <span>
                    Оплата защищена ЮKassa. После списания моментально открываем доступ к курсу
                    в личном кабинете и шлём чек на email.
                </span>
            }
        >
            <CheckoutForm
                courseId={course.id}
                defaultName={defaultName}
                defaultEmail={defaultEmail}
                defaultPhone={defaultPhone}
            />
        </AuthShell>
    );
}
