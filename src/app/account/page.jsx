import Link from "next/link";

import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import PageShell from "@/components/layout/PageShell";
import PageHero from "@/components/layout/PageHero";
import SignOutButton from "@/components/auth/SignOutButton";
import ProfileForm from "@/components/auth/ProfileForm";
import PasswordForm from "@/components/auth/PasswordForm";
import { hasActiveClubSubscription } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Кабинет — Воронцова Консалтинг",
};

const formatPrice = (rub) => new Intl.NumberFormat("ru-RU").format(rub) + " ₽";
const formatDateRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(date);

export default async function AccountPage() {
    const session = await requireAuth("/account");
    const userId = session.user.id;
    const role = session.user.role;
    const rawName = session.user?.name?.trim() || "";
    const name = rawName.split(/\s+/)[0] || (role === "ADMIN" ? "админ" : role === "CURATOR" ? "куратор" : "ученица");

    const me = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, image: true },
    });

    if (role === "ADMIN") return <AdminHome name={name} me={me} />;
    if (role === "CURATOR") return <CuratorHome name={name} me={me} userId={userId} />;
    return <StudentHome name={name} me={me} userId={userId} />;
}

// ─── ADMIN ───────────────────────────────────────────────────────────────────
async function AdminHome({ name, me }) {
    const [usersCount, coursesCount, paidCount, pendingHomework, openLeads] = await Promise.all([
        prisma.user.count(),
        prisma.course.count({ where: { isPublished: true } }),
        prisma.coursePurchase.count({ where: { status: "PAID" } }),
        prisma.homework.count({ where: { status: "SUBMITTED" } }),
        prisma.leadInquiry.count({ where: { status: "new" } }),
    ]);

    return (
        <PageShell>
            <PageHero
                overline="Админ-панель"
                prefix="Здравствуйте,"
                accent={name}
                lead="Управление школой: пользователи, курсы, заказы, лиды, форум."
            />

            <section className="page-section page-section--narrow">
                <div className="account-stats">
                    <Stat label="Пользователей" value={usersCount} />
                    <Stat label="Опубликовано курсов" value={coursesCount} />
                    <Stat label="Оплаченных покупок" value={paidCount} />
                    <Stat label="Домашек на проверке" value={pendingHomework} />
                    <Stat label="Заявок без ответа" value={openLeads} />
                </div>

                <h2 className="page-section__heading" style={{ marginTop: 32 }}>Разделы админки</h2>
                <div className="account-tools">
                    <ToolLink href="/admin" title="Сводка" desc="Активность, ключевые метрики" />
                    <ToolLink href="/admin/users" title="Пользователи" desc="Роли, активность, ConsentLog" />
                    <ToolLink href="/admin/courses" title="Курсы" desc="Создание, редактирование, уроки" />
                    <ToolLink href="/admin/orders" title="Заказы" desc="Refund, mark-paid, история оплат" />
                    <ToolLink href="/admin/leads" title="Лиды" desc="Заявки с форм + экспорт" />
                    <ToolLink href="/admin/sequences" title="Email-цепочки" desc="CRUD welcome / nurture" />
                    <ToolLink href="/admin/forum" title="Форум" desc="Pin / Lock / Delete" />
                    <ToolLink href="/admin/audit" title="Журнал событий" desc="Все действия операторов" />
                </div>

                <div style={{ marginTop: 48 }}>
                    <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Профиль</h3>
                    <ProfileForm defaultName={me?.name ?? ""} defaultImage={me?.image ?? ""} />
                </div>

                <div style={{ marginTop: 32 }}>
                    <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Сменить пароль</h3>
                    <PasswordForm />
                </div>

                <div style={{ marginTop: 32 }}>
                    <SignOutButton />
                </div>
            </section>
        </PageShell>
    );
}

// ─── CURATOR ─────────────────────────────────────────────────────────────────
async function CuratorHome({ name, me, userId }) {
    const [pendingHomework, upcomingSlots, availableSlots] = await Promise.all([
        prisma.homework.count({ where: { status: "SUBMITTED" } }),
        prisma.bookingSlot.count({
            where: { hostId: userId, status: "BOOKED", startAt: { gte: new Date() } },
        }),
        prisma.bookingSlot.count({
            where: { hostId: userId, status: "AVAILABLE", startAt: { gte: new Date() } },
        }),
    ]);

    return (
        <PageShell>
            <PageHero
                overline="Кабинет куратора"
                prefix="Здравствуйте,"
                accent={name}
                lead="Проверка домашек, расписание встреч с ученицами."
            />

            <section className="page-section page-section--narrow">
                <div className="account-stats">
                    <Stat label="Домашек ждёт проверки" value={pendingHomework} />
                    <Stat label="Записанных встреч впереди" value={upcomingSlots} />
                    <Stat label="Свободных слотов" value={availableSlots} />
                </div>

                <h2 className="page-section__heading" style={{ marginTop: 32 }}>Кабинет куратора</h2>
                <div className="account-tools">
                    <ToolLink href="/curator/homework" title="Домашки на проверку" desc="Очередь SUBMITTED, accept / return с комментарием" />
                    <ToolLink href="/curator/schedule" title="Расписание встреч" desc="Все слоты, статусы, Whereby live-окна" />
                    <ToolLink href="/curator/schedule/new" title="Опубликовать слот" desc="Новое окно 1-на-1 с ученицей" />
                </div>

                <div style={{ marginTop: 48 }}>
                    <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Профиль</h3>
                    <ProfileForm defaultName={me?.name ?? ""} defaultImage={me?.image ?? ""} />
                </div>

                <div style={{ marginTop: 32 }}>
                    <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Сменить пароль</h3>
                    <PasswordForm />
                </div>

                <div style={{ marginTop: 32 }}>
                    <SignOutButton />
                </div>
            </section>
        </PageShell>
    );
}

// ─── STUDENT (default) ───────────────────────────────────────────────────────
async function StudentHome({ name, me, userId }) {
    const [paid, pending, hasClub] = await Promise.all([
        prisma.coursePurchase.findMany({
            where: { userId, status: "PAID" },
            orderBy: { paidAt: "desc" },
            include: { course: { select: { slug: true, title: true, summary: true, durationDays: true } } },
        }),
        prisma.coursePurchase.findMany({
            where: { userId, status: "PENDING" },
            orderBy: { createdAt: "desc" },
            include: { course: { select: { slug: true, title: true } } },
        }),
        hasActiveClubSubscription(userId),
    ]);

    return (
        <PageShell>
            <PageHero
                overline="Личный кабинет"
                prefix="Здравствуйте,"
                accent={name}
                lead="Здесь — ваши курсы и прогресс по обучению."
            />

            <section className="page-section page-section--narrow">
                <h2 className="page-section__heading">Мои курсы</h2>
                {paid.length === 0 ? (
                    <div className="auth-form__alert auth-form__alert--ok" style={{ marginBottom: 24 }}>
                        Пока ни один курс не куплен. <Link href="/courses" className="auth-form__link">Перейти в каталог</Link>
                    </div>
                ) : (
                    <div className="account-purchases">
                        {paid.map((p) => (
                            <article key={p.id} className="account-purchase">
                                <div className="account-purchase__head">
                                    <h3 className="account-purchase__title">{p.course.title}</h3>
                                    <span className="account-purchase__badge">Доступ открыт</span>
                                </div>
                                <p className="account-purchase__summary">{p.course.summary}</p>
                                <dl className="account-purchase__meta">
                                    <div><dt>Оплачено</dt><dd>{p.paidAt ? formatDateRu(p.paidAt) : "—"}</dd></div>
                                    <div><dt>Доступ до</dt><dd>{p.expiresAt ? formatDateRu(p.expiresAt) : "—"}</dd></div>
                                    <div><dt>Сумма</dt><dd>{formatPrice(p.amountRub)}</dd></div>
                                </dl>
                                <Link href={`/learn/${p.course.slug}`} className="account-purchase__cta">
                                    Перейти к обучению →
                                </Link>
                            </article>
                        ))}
                    </div>
                )}

                {pending.length > 0 ? (
                    <div style={{ marginTop: 32 }}>
                        <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>В процессе оплаты</h3>
                        <ul className="account-pending">
                            {pending.map((p) => (
                                <li key={p.id} className="account-pending__item">
                                    <span>{p.course.title}</span>
                                    <Link href={`/checkout/${p.course.slug}`} className="auth-form__link">Завершить оплату</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}

                <div style={{ marginTop: 32, display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <Link href="/account/subscription" className="auth-form__submit auth-form__submit--ghost" style={{ maxWidth: 280 }}>
                        {hasClub ? "Подписка на клуб →" : "Оформить подписку на клуб"}
                    </Link>
                    {hasClub ? (
                        <Link href="/club" className="auth-form__submit auth-form__submit--ghost" style={{ maxWidth: 200 }}>
                            Открыть клуб
                        </Link>
                    ) : null}
                    <Link href="/account/bookings" className="auth-form__submit auth-form__submit--ghost" style={{ maxWidth: 220 }}>
                        Мои встречи 1-на-1
                    </Link>
                </div>

                <div style={{ marginTop: 48 }}>
                    <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Профиль</h3>
                    <ProfileForm defaultName={me?.name ?? ""} defaultImage={me?.image ?? ""} />
                </div>

                <div style={{ marginTop: 32 }}>
                    <h3 className="page-section__heading" style={{ fontSize: "1.4rem" }}>Сменить пароль</h3>
                    <PasswordForm />
                </div>

                <div style={{ marginTop: 32 }}>
                    <SignOutButton />
                </div>
            </section>
        </PageShell>
    );
}

function Stat({ label, value }) {
    return (
        <div className="account-stat">
            <span className="account-stat__num">{value.toLocaleString("ru-RU")}</span>
            <span className="account-stat__label">{label}</span>
        </div>
    );
}

function ToolLink({ href, title, desc }) {
    return (
        <Link href={href} className="account-tool">
            <span className="account-tool__title">{title} →</span>
            <span className="account-tool__desc">{desc}</span>
        </Link>
    );
}
