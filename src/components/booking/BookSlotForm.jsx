"use client";

import { useActionState } from "react";
import { bookSlotAction } from "@/lib/actions/booking";

const initial = {};

export default function BookSlotForm({ slotId }) {
    const [state, action, pending] = useActionState(bookSlotAction, initial);
    return (
        <form action={action} className="auth-form" noValidate>
            <input type="hidden" name="slotId" value={slotId} />
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="att-note">Что хотите обсудить (опционально)</label>
                <textarea
                    id="att-note"
                    name="attendeeNote"
                    rows={4}
                    className="auth-form__input"
                    placeholder="Краткое описание темы — поможет ментору подготовиться"
                    maxLength={500}
                />
            </div>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err">{state.error}</div> : null}
            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Записываем…" : "Подтвердить запись"}
            </button>
        </form>
    );
}
