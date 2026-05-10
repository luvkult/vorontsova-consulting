import { prisma } from "@/lib/db";
import UserRow from "@/components/admin/UserRow";

export const dynamic = "force-dynamic";

export const metadata = { title: "Пользователи — Админка" };

export default async function AdminUsersPage({ searchParams }) {
    const sp = (await searchParams) ?? {};
    const q = typeof sp.q === "string" ? sp.q.trim() : "";
    const role = typeof sp.role === "string" ? sp.role : "";

    const users = await prisma.user.findMany({
        where: {
            AND: [
                role ? { role } : {},
                q
                    ? {
                        OR: [
                            { email: { contains: q, mode: "insensitive" } },
                            { name: { contains: q, mode: "insensitive" } },
                        ],
                    }
                    : {},
            ],
        },
        orderBy: { createdAt: "desc" },
        take: 100,
    });

    return (
        <>
            <header className="admin-page__head">
                <h1 className="admin-page__title">Пользователи</h1>
                <p className="admin-page__lead">Управление ролями и активацией аккаунтов.</p>
            </header>

            <form className="admin-filters" method="get">
                <input
                    type="text"
                    name="q"
                    placeholder="Поиск по email или имени"
                    defaultValue={q}
                    className="auth-form__input"
                />
                <select name="role" defaultValue={role} className="auth-form__input">
                    <option value="">Все роли</option>
                    <option value="STUDENT">STUDENT</option>
                    <option value="CURATOR">CURATOR</option>
                    <option value="ADMIN">ADMIN</option>
                </select>
                <button type="submit" className="auth-form__submit" style={{ maxWidth: 140 }}>Найти</button>
            </form>

            <table className="admin-table">
                <thead>
                    <tr>
                        <th>Email</th>
                        <th>Имя</th>
                        <th>Роль</th>
                        <th>Активен</th>
                        <th>Создан</th>
                        <th>Действия</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((u) => (
                        <UserRow key={u.id} user={u} />
                    ))}
                </tbody>
            </table>
        </>
    );
}
