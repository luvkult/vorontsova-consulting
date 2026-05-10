"use client";

import { useActionState } from "react";
import { submitLeadForm } from "@/lib/actions/lead";

const initial = { ok: false, message: "" };

export default function LeadMagnetForm({ leadSlug }) {
    const [state, action, pending] = useActionState(submitLeadForm, initial);

    return (
        <form action={action} className="app-form" noValidate>
            <input type="hidden" name="leadSlug" value={leadSlug} />
            <div className="app-form__group">
                <label className="app-form__label" htmlFor="lead-name">Имя</label>
                <input id="lead-name" name="name" className="app-form__input" required />
                {state?.fieldErrors?.name ? <small style={{ color: "#D43A4A" }}>{state.fieldErrors.name}</small> : null}
            </div>
            <div className="app-form__group">
                <label className="app-form__label" htmlFor="lead-email">Email</label>
                <input id="lead-email" name="email" type="email" className="app-form__input" required />
                {state?.fieldErrors?.email ? <small style={{ color: "#D43A4A" }}>{state.fieldErrors.email}</small> : null}
            </div>
            <label className="app-form__consent">
                <input type="checkbox" name="consent" />
                <span>
                    Я согласен(на) с обработкой персональных данных по{" "}
                    <a href="/legal/privacy">Политике конфиденциальности</a> для получения материала (ФЗ-152).
                </span>
            </label>
            {state?.fieldErrors?.consent ? <small style={{ color: "#D43A4A" }}>{state.fieldErrors.consent}</small> : null}
            <label className="app-form__consent">
                <input type="checkbox" name="marketing" />
                <span>Хочу получать письма с полезными материалами от школы (можно отписаться в любой момент).</span>
            </label>
            <button type="submit" className="app-form__submit" disabled={pending}>
                {pending ? "Отправляем..." : "Получить материал"}
            </button>
            {state?.message && state.ok ? (
                <div className="app-form__feedback app-form__feedback--ok">{state.message}</div>
            ) : null}
            {state?.message && !state.ok && !state.fieldErrors ? (
                <div className="app-form__feedback app-form__feedback--err">{state.message}</div>
            ) : null}
        </form>
    );
}
