"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createCheckoutAction } from "@/lib/actions/checkout";
import PhoneInput from "@/components/auth/PhoneInput";

const initial = {};

export default function CheckoutForm({ courseId, defaultName, defaultEmail, defaultPhone }) {
    const [state, action, pending] = useActionState(createCheckoutAction, initial);

    return (
        <form action={action} className="auth-form" noValidate>
            <input type="hidden" name="courseId" value={courseId} />

            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="checkout-name">Как вас зовут</label>
                <input
                    id="checkout-name"
                    name="name"
                    autoComplete="given-name"
                    defaultValue={state?.values?.name ?? defaultName ?? ""}
                    required
                    className="auth-form__input"
                />
                {state?.fieldErrors?.name ? <small className="auth-form__field-error">{state.fieldErrors.name}</small> : null}
            </div>

            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="checkout-email">Email <span className="auth-form__optional">(на него придёт чек и доступ)</span></label>
                <input
                    id="checkout-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    defaultValue={state?.values?.email ?? defaultEmail ?? ""}
                    required
                    className="auth-form__input"
                />
                {state?.fieldErrors?.email ? <small className="auth-form__field-error">{state.fieldErrors.email}</small> : null}
            </div>

            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="checkout-phone">Телефон <span className="auth-form__optional">(не обязательно)</span></label>
                <PhoneInput id="checkout-phone" name="phone" defaultValue={state?.values?.phone ?? defaultPhone ?? ""} />
                {state?.fieldErrors?.phone ? <small className="auth-form__field-error">{state.fieldErrors.phone}</small> : null}
            </div>

            <label className="auth-form__consent">
                <input type="checkbox" name="consent" required />
                <span>
                    Принимаю <Link href="/legal/privacy" target="_blank" className="auth-form__link">политику конфиденциальности</Link>{" "}
                    и условия <Link href="/legal/terms" target="_blank" className="auth-form__link">оферты</Link> (ФЗ-152).
                </span>
            </label>
            {state?.fieldErrors?.consent ? <small className="auth-form__field-error">{state.fieldErrors.consent}</small> : null}

            {state?.error ? <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div> : null}

            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Готовим оплату…" : "Перейти к оплате"}
            </button>

            <p className="auth-form__hint">
                Оплата через ЮKassa. Электронный чек придёт на email сразу после оплаты.
            </p>
        </form>
    );
}
