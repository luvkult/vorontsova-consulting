import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "Лиды — Админка" };

const formatRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(date);

// Lead = anyone who gave PRIVACY consent (sign-up, lead-magnet form, contact).
// MARKETING flag separates those who opted into promo communications.
export default async function AdminLeadsPage() {
    const leads = await prisma.consentLog.findMany({
        where: { consentType: "PRIVACY" },
        orderBy: { acceptedAt: "desc" },
        take: 300,
    });
    const emails = Array.from(new Set(leads.map((l) => l.email).filter(Boolean)));

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Лиды</h1>
                <p className="admin-page__lead">Email'ы с подтверждённым согласием на обработку данных. Всего уникальных: {emails.length}.</p>
            </header>

            <details style={{ margin: "16px 0", background: "#fff", padding: 16, borderRadius: 12, border: "1px solid #ece7e2" }}>
                <summary style={{ cursor: "pointer", fontWeight: 600 }}>Скопировать список email'ов</summary>
                <textarea
                    readOnly
                    value={emails.join("\n")}
                    rows={8}
                    style={{ width: "100%", marginTop: 12, fontFamily: "monospace", fontSize: 13 }}
                />
            </details>

            <table className="admin-table">
                <thead>
                    <tr>
                        <th>Email</th>
                        <th>Тип</th>
                        <th>Версия</th>
                        <th>Дата</th>
                        <th>IP</th>
                    </tr>
                </thead>
                <tbody>
                    {leads.map((l) => (
                        <tr key={l.id}>
                            <td>{l.email ?? "—"}</td>
                            <td>{l.consentType}</td>
                            <td>{l.version}</td>
                            <td>{formatRu(l.acceptedAt)}</td>
                            <td style={{ fontFamily: "monospace", fontSize: 12 }}>{l.ipAddress ?? "—"}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </>
    );
}
