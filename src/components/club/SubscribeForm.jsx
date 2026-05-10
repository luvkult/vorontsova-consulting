"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribeToClubAction } from "@/lib/actions/subscription";

const initial = {};

export default function SubscribeForm({ amountRub }) {
    const [state, action, pending] = useActionState(subscribeToClubAction, initial);

    return (
        <form action={action} className="auth-form" noValidate>
            <fieldset className="auth-form__consents" style={{ gap: 14 }}>
                <legend className="visually-hidden">Согласия</legend>

                <label className="auth-form__consent">
                    <input type="checkbox" name="consent" required />
                    <span>
                        Принимаю <Link href="/legal/privacy" target="_blank" className="auth-form__link">политику конфиденциальности</Link>
                        {" "}и условия <Link href="/legal/terms" target="_blank" className="auth-form__link">оферты</Link> (ФЗ-152).
                    </span>
                </label>
                {state?.fieldErrors?.consent ? <small className="auth-form__field-error">{state.fieldErrors.consent}</small> : null}

                <label className="auth-form__consent" style={{ background: "rgba(207, 32, 93, 0.06)", padding: 12, borderRadius: 12 }}>
                    <input type="checkbox" name="consentRecurring" required />
                    <span>
                        <strong>Согласна на регулярное списание</strong> {amountRub} ₽ каждые 30 дней с привязанной карты.
                        Подписку можно отменить в один клик в личном кабинете в любой момент — после отмены доступ
                        сохранится до конца оплаченного периода. Соответствует ФЗ-376 от 15.10.2025.
                    </span>
                </label>
                {state?.fieldErrors?.consentRecurring ? <small className="auth-form__field-error">{state.fieldErrors.consentRecurring}</small> : null}
            </fieldset>

            {state?.error ? <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div> : null}

            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Готовим оплату…" : `Оплатить ${amountRub} ₽ и присоединиться`}
            </button>

            <p className="auth-form__hint">
                Безопасная оплата через ЮKassa. Чек по 54-ФЗ — на email сразу после списания.
            </p>
        </form>
    );
}
