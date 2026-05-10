"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribeToClubAction } from "@/lib/actions/subscription";

const initial = {};

export default function SubscribeForm({ amountRub }) {
    const [state, action, pending] = useActionState(subscribeToClubAction, initial);

    return (
        <form action={action} className="auth-form" noValidate>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div> : null}

            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Готовим оплату…" : `Оплатить ${amountRub} ₽ и присоединиться`}
            </button>

            <p className="auth-form__hint">
                Безопасная оплата через ЮKassa. Электронный чек придёт на email сразу после списания.
            </p>

            <fieldset className="auth-form__consents" style={{ gap: 10, marginTop: 8 }}>
                <legend className="visually-hidden">Согласия</legend>

                <label className="auth-form__consent">
                    <input type="checkbox" name="consent" required />
                    <span>
                        Принимаю <Link href="/legal/privacy" target="_blank" className="auth-form__link">политику конфиденциальности</Link>
                        {" "}и условия <Link href="/legal/terms" target="_blank" className="auth-form__link">оферты</Link>.
                    </span>
                </label>
                {state?.fieldErrors?.consent ? <small className="auth-form__field-error">{state.fieldErrors.consent}</small> : null}

                <label className="auth-form__consent">
                    <input type="checkbox" name="consentRecurring" required />
                    <span>
                        Согласна на ежемесячное списание {amountRub} ₽ с правом отмены в один клик.
                    </span>
                </label>
                {state?.fieldErrors?.consentRecurring ? <small className="auth-form__field-error">{state.fieldErrors.consentRecurring}</small> : null}
            </fieldset>
        </form>
    );
}
