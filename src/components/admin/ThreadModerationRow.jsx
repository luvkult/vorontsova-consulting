"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
    toggleThreadPinAction,
    toggleThreadLockAction,
    deleteThreadAction,
} from "@/lib/actions/admin";

const formatRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" }).format(date);

export default function ThreadModerationRow({ thread }) {
    const [pending, start] = useTransition();
    const router = useRouter();

    const onPin = () => start(async () => { await toggleThreadPinAction(thread.id); router.refresh(); });
    const onLock = () => start(async () => { await toggleThreadLockAction(thread.id); router.refresh(); });
    const onDelete = () => {
        if (!confirm(`Удалить «${thread.title}» вместе со всеми комментариями?`)) return;
        start(async () => { await deleteThreadAction(thread.id); router.refresh(); });
    };

    return (
        <li className="admin-list__item">
            <div className="admin-list__link" style={{ cursor: "default" }}>
                <strong>{thread.isPinned ? "📌 " : ""}{thread.title}</strong>
                <span className="admin-list__sub">
                    {thread.author?.name ?? "—"} ({thread.author?.email}) · {formatRu(thread.createdAt)} · {thread._count.comments} комм.
                    {thread.isLocked ? " · 🔒 закрыта" : ""}
                </span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                <button type="button" onClick={onPin} disabled={pending} className="auth-form__link auth-form__link--button">
                    {thread.isPinned ? "Открепить" : "Закрепить"}
                </button>
                <button type="button" onClick={onLock} disabled={pending} className="auth-form__link auth-form__link--button">
                    {thread.isLocked ? "Разблокировать" : "Заблокировать"}
                </button>
                <button type="button" onClick={onDelete} disabled={pending} className="auth-form__link auth-form__link--button" style={{ color: "#D43A4A" }}>
                    Удалить
                </button>
            </div>
        </li>
    );
}
