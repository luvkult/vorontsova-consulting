"use client";

import { useActionState } from "react";
import { createSequenceAction } from "@/lib/actions/admin";

const initial = {};

export default function SequenceCreateForm() {
    const [state, action, pending] = useActionState(createSequenceAction, initial);
    return (
        <form action={action} className="auth-form" style={{ maxWidth: 640 }}>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="seq-slug">Slug (латиница, цифры, тире)</label>
                <input id="seq-slug" name="slug" required className="auth-form__input" placeholder="welcome" />
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="seq-title">Название</label>
                <input id="seq-title" name="title" required className="auth-form__input" placeholder="Welcome onboarding" />
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="seq-desc">Описание (опционально)</label>
                <textarea id="seq-desc" name="description" rows={3} className="auth-form__input" />
            </div>
            <label className="auth-form__consent">
                <input type="checkbox" name="autoEnrollOnSignup" />
                <span>Автоматически подписывать новых юзеров на signup</span>
            </label>
            <label className="auth-form__consent">
                <input type="checkbox" name="isActive" defaultChecked />
                <span>Активна (cron будет шлать письма)</span>
            </label>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err">{state.error}</div> : null}
            <button type="submit" className="auth-form__submit" disabled={pending} style={{ maxWidth: 240 }}>
                {pending ? "Создаём…" : "Создать цепочку"}
            </button>
        </form>
    );
}
