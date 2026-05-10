import Link from "next/link";

import { requireAdmin } from "@/lib/auth-helpers";

export const metadata = {
    title: "Админка — Воронцова Консалтинг",
};

const NAV = [
    { href: "/admin", label: "Сводка" },
    { href: "/admin/users", label: "Пользователи" },
    { href: "/admin/courses", label: "Курсы" },
    { href: "/admin/orders", label: "Заказы" },
    { href: "/admin/leads", label: "Лиды" },
    { href: "/admin/sequences", label: "Email-цепочки" },
    { href: "/admin/forum", label: "Форум" },
    { href: "/admin/audit", label: "Журнал" },
];

export default async function AdminLayout({ children }) {
    await requireAdmin();
    return (
        <div className="admin-shell">
            <aside className="admin-sidebar">
                <div className="admin-sidebar__brand">
                    <span className="admin-sidebar__overline">Админка</span>
                    <strong>Воронцова Консалтинг</strong>
                </div>
                <nav className="admin-sidebar__nav">
                    {NAV.map((it) => (
                        <Link key={it.href} href={it.href} className="admin-sidebar__link">
                            {it.label}
                        </Link>
                    ))}
                </nav>
                <div className="admin-sidebar__footer">
                    <Link href="/" className="admin-sidebar__exit">← На сайт</Link>
                </div>
            </aside>
            <main className="admin-content">{children}</main>
        </div>
    );
}
