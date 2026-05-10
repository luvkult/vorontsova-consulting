"use client";

import Link from "next/link";
import { useState } from "react";
import { useActionState } from "react";
import { resetPasswordAction } from "@/lib/actions/auth";

const initial = {};

export default function ResetForm({ token }) {
    const [state, action, pending] = useActionState(resetPasswordAction, initial);
    const [showPassword, setShowPassword] = useState(false);

    if (state?.ok) {
        return (
            <div className="auth-form" role="status">
                <p className="auth-form__lead">
                    Пароль обновлён. Теперь войдите в кабинет с новым паролем.
                </p>
                <Link href="/sign-in" className="auth-form__submit">Войти</Link>
            </div>
        );
    }

    return (
        <form action={action} className="auth-form" noValidate>
            <input type="hidden" name="token" value={token} />
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="reset-password">Новый пароль</label>
                <div className="auth-form__input-wrap auth-form__input-wrap--has-trailing">
                    <input
                        id="reset-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        className="auth-form__input"
                        aria-describedby="reset-hint"
                        aria-invalid={!!state?.fieldErrors?.password}
                    />
                    <button
                        type="button"
                        className="auth-form__eye"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                    >
                        {showPassword ? "Скрыть" : "Показать"}
                    </button>
                </div>
                {state?.fieldErrors?.password ? (
                    <small className="auth-form__field-error">{state.fieldErrors.password}</small>
                ) : (
                    <small id="reset-hint" className="auth-form__field-hint">Минимум 8 символов: буква и цифра</small>
                )}
            </div>
            {state?.error ? (
                <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div>
            ) : null}
            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Сохраняем…" : "Задать новый пароль"}
            </button>
        </form>
    );
}
