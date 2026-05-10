"use client";

import { useActionState } from "react";
import { submitContactForm } from "@/lib/actions/contact";

const initial = { ok: false, message: "" };

export default function ContactForm() {
    const [state, action, pending] = useActionState(submitContactForm, initial);

    return (
        <form action={action} className="app-form" noValidate>
            <div className="app-form__group">
                <label className="app-form__label" htmlFor="contact-name">Имя</label>
                <input id="contact-name" name="name" className="app-form__input" required />
                {state?.fieldErrors?.name ? <small style={{ color: "#D43A4A" }}>{state.fieldErrors.name}</small> : null}
            </div>
            <div className="app-form__group">
                <label className="app-form__label" htmlFor="contact-email">Email</label>
                <input id="contact-email" name="email" type="email" className="app-form__input" required />
                {state?.fieldErrors?.email ? <small style={{ color: "#D43A4A" }}>{state.fieldErrors.email}</small> : null}
            </div>
            <div className="app-form__group">
                <label className="app-form__label" htmlFor="contact-message">Ваше сообщение</label>
                <textarea id="contact-message" name="message" className="app-form__textarea" required />
                {state?.fieldErrors?.message ? <small style={{ color: "#D43A4A" }}>{state.fieldErrors.message}</small> : null}
            </div>
            <label className="app-form__consent">
                <input type="checkbox" name="consent" />
                <span>
                    Я даю согласие на обработку персональных данных в соответствии с{" "}
                    <a href="/legal/privacy">Политикой конфиденциальности</a> для целей обратной связи школы Воронцова Консалтинг (ФЗ-152).
                </span>
            </label>
            {state?.fieldErrors?.consent ? <small style={{ color: "#D43A4A" }}>{state.fieldErrors.consent}</small> : null}
            <button type="submit" className="app-form__submit" disabled={pending}>
                {pending ? "Отправляем..." : "Отправить"}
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
