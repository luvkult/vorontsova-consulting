"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useActionState } from "react";
import { requestPasswordResetAction } from "@/lib/actions/auth";
import TurnstileWidget, { resetTurnstile } from "./TurnstileWidget";

const initial = {};

export default function ForgotForm() {
    const [state, action, pending] = useActionState(requestPasswordResetAction, initial);

    useEffect(() => {
        if (state?.error) resetTurnstile();
    }, [state]);

    if (state?.ok) {
        return (
            <div className="auth-form" role="status">
                <p className="auth-form__lead">
                    Если такой email есть у нас в системе — мы отправили письмо со ссылкой для смены пароля. Проверьте папку «Промоакции» / «Спам», ссылка действует 1 час.
                </p>
                <Link href="/sign-in" className="auth-form__submit auth-form__submit--ghost">Вернуться ко входу</Link>
            </div>
        );
    }

    return (
        <form action={action} className="auth-form" noValidate>
            <p className="auth-form__lead">
                Введите email, на который зарегистрирован аккаунт. Мы отправим ссылку, чтобы задать новый пароль.
            </p>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="forgot-email">Email</label>
                <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="auth-form__input"
                />
            </div>
            <TurnstileWidget />
            {state?.error ? (
                <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div>
            ) : null}
            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Отправляем…" : "Отправить ссылку"}
            </button>
            <p className="auth-form__hint">
                Вспомнили пароль? <Link href="/sign-in" className="auth-form__link">Войти</Link>
            </p>
        </form>
    );
}
