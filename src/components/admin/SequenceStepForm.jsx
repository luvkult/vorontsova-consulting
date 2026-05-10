"use client";

import { useActionState } from "react";
import { addSequenceStepAction } from "@/lib/actions/admin";

const initial = {};

export default function SequenceStepForm({ sequenceId }) {
    const [state, action, pending] = useActionState(addSequenceStepAction, initial);
    return (
        <form action={action} className="auth-form" style={{ maxWidth: 720 }}>
            <input type="hidden" name="sequenceId" value={sequenceId} />
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="step-delay">Задержка (дней с предыдущего шага)</label>
                <input id="step-delay" name="delayDays" type="number" min="0" max="365" defaultValue="1" required className="auth-form__input" />
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="step-subject">Тема письма</label>
                <input id="step-subject" name="subject" required className="auth-form__input" placeholder="Добро пожаловать!" />
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="step-body">Тело (markdown, можно использовать {"{{name}}"})</label>
                <textarea id="step-body" name="bodyMd" rows={12} required className="auth-form__input" placeholder="Привет, {{name}}!&#10;&#10;Спасибо, что присоединились к школе..." />
            </div>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err">{state.error}</div> : null}
            <button type="submit" className="auth-form__submit" disabled={pending} style={{ maxWidth: 240 }}>
                {pending ? "Добавляем…" : "Добавить шаг"}
            </button>
        </form>
    );
}
