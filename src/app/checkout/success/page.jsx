import Link from "next/link";

import { prisma } from "@/lib/db";
import AuthShell from "@/components/auth/AuthShell";
import { markPurchasePaidMock } from "@/lib/actions/checkout";
import { yookassaConfigured } from "@/lib/yookassa";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Оплата прошла — Воронцова Консалтинг",
    description: "Спасибо за покупку курса в школе Воронцова Консалтинг.",
};

export default async function CheckoutSuccessPage({ searchParams }) {
    const sp = (await searchParams) ?? {};
    const purchaseId = typeof sp.purchase === "string" ? sp.purchase : null;
    const isMock = sp.mock === "1";

    let purchase = null;
    if (purchaseId) {
        purchase = await prisma.coursePurchase.findUnique({
            where: { id: purchaseId },
            include: { course: { select: { title: true, slug: true } } },
        });
        // In mock mode (no real ЮKassa) finalize the purchase right here so the
        // user's /account reflects the result without waiting for a webhook.
        if (purchase && isMock && !yookassaConfigured && purchase.status !== "PAID") {
            await markPurchasePaidMock(purchase.id);
            purchase = await prisma.coursePurchase.findUnique({
                where: { id: purchaseId },
                include: { course: { select: { title: true, slug: true } } },
            });
        }
    }

    return (
        <AuthShell
            overline="Оплата завершена"
            prefix="Спасибо за"
            accent="доверие"
            lead={
                purchase
                    ? `Курс «${purchase.course.title}» уже доступен в личном кабинете. Чек придёт на email в течение пары минут.`
                    : "Платёж зарегистрирован. Доступ откроется в кабинете, чек придёт на email."
            }
        >
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <Link href="/account" className="auth-form__submit">Перейти в кабинет</Link>
                {purchase ? (
                    <Link href={`/courses/${purchase.course.slug}`} className="auth-form__submit auth-form__submit--ghost">
                        Снова открыть страницу курса
                    </Link>
                ) : null}
            </div>
        </AuthShell>
    );
}
