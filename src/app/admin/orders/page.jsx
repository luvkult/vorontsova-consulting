import { prisma } from "@/lib/db";
import RefundButton from "@/components/admin/RefundButton";
import MarkPaidButton from "@/components/admin/MarkPaidButton";

export const dynamic = "force-dynamic";

export const metadata = { title: "Заказы — Админка" };

const formatRub = (rub) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(rub);
const formatRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(date);

const STATUS_LABEL = {
    PENDING: "В ожидании",
    PAID: "Оплачено",
    REFUNDED: "Возвращён",
    EXPIRED: "Просрочен",
};

export default async function AdminOrdersPage({ searchParams }) {
    const sp = (await searchParams) ?? {};
    const status = typeof sp.status === "string" ? sp.status : "";

    const orders = await prisma.coursePurchase.findMany({
        where: status ? { status } : {},
        orderBy: { createdAt: "desc" },
        include: {
            user: { select: { email: true, name: true } },
            course: { select: { title: true, slug: true } },
        },
        take: 200,
    });

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Заказы</h1>
                <p className="admin-page__lead">Покупки курсов, статусы оплат, возвраты.</p>
            </header>

            <form className="admin-filters" method="get">
                <select name="status" defaultValue={status} className="auth-form__input">
                    <option value="">Все статусы</option>
                    <option value="PAID">Оплачено</option>
                    <option value="PENDING">В ожидании</option>
                    <option value="REFUNDED">Возвращён</option>
                    <option value="EXPIRED">Просрочен</option>
                </select>
                <button type="submit" className="auth-form__submit" style={{ maxWidth: 140 }}>Применить</button>
            </form>

            <table className="admin-table">
                <thead>
                    <tr>
                        <th>Дата</th>
                        <th>Курс</th>
                        <th>Покупатель</th>
                        <th>Сумма</th>
                        <th>Статус</th>
                        <th>Действие</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map((o) => (
                        <tr key={o.id}>
                            <td>{formatRu(o.createdAt)}</td>
                            <td>{o.course.title}</td>
                            <td>{o.user.email}</td>
                            <td>{formatRub(o.amountRub)}</td>
                            <td>
                                <span className={`admin-status admin-status--${o.status.toLowerCase()}`}>
                                    {STATUS_LABEL[o.status] ?? o.status}
                                </span>
                            </td>
                            <td>
                                {o.status === "PAID" ? <RefundButton purchaseId={o.id} /> : null}
                                {o.status === "PENDING" ? <MarkPaidButton purchaseId={o.id} /> : null}
                                {o.paidOutOfBand ? (
                                    <span style={{ display: "block", marginTop: 4, fontSize: "0.78rem", color: "#6b6766" }}>
                                        вручную
                                    </span>
                                ) : null}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </>
    );
}
