"use client";

import { useActionState } from "react";
import { createSlotAction } from "@/lib/actions/booking";

const initial = {};

export default function CreateSlotForm() {
    const [state, action, pending] = useActionState(createSlotAction, initial);

    return (
        <form action={action} className="auth-form" noValidate>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="slot-when">Дата и время начала</label>
                <input
                    id="slot-when"
                    name="startAt"
                    type="datetime-local"
                    className="auth-form__input"
                    defaultValue={state?.values?.startAt ?? ""}
                    required
                />
                {state?.fieldErrors?.startAt ? <small className="auth-form__field-error">{state.fieldErrors.startAt}</small> : null}
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="slot-duration">Длительность (минут)</label>
                <input
                    id="slot-duration"
                    name="durationMin"
                    type="number"
                    min="15"
                    max="180"
                    step="15"
                    defaultValue={state?.values?.durationMin ?? "30"}
                    className="auth-form__input"
                    required
                />
                {state?.fieldErrors?.durationMin ? <small className="auth-form__field-error">{state.fieldErrors.durationMin}</small> : null}
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="slot-topic">Тема встречи (опционально)</label>
                <input
                    id="slot-topic"
                    name="topic"
                    type="text"
                    maxLength={140}
                    placeholder="Например: «Аудит личного бренда»"
                    defaultValue={state?.values?.topic ?? ""}
                    className="auth-form__input"
                />
            </div>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err">{state.error}</div> : null}
            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Создаём…" : "Опубликовать слот"}
            </button>
        </form>
    );
}
