"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInAction } from "@/lib/actions/auth";
import TurnstileWidget, { resetTurnstile } from "./TurnstileWidget";

const initial = {};

export default function SignInForm() {
    const router = useRouter();
    const params = useSearchParams();
    const [state, action, pending] = useActionState(signInAction, initial);
    const [showPassword, setShowPassword] = useState(false);
    const handled = useRef(false);

    useEffect(() => {
        if (state?.ok && !handled.current) {
            handled.current = true;
            const cb = params.get("callbackUrl") || params.get("next");
            // Auth.js sets callbackUrl as absolute URL — keep only the path portion.
            let target = "/account";
            if (cb) {
                try {
                    const u = new URL(cb, window.location.origin);
                    if (u.origin === window.location.origin) target = u.pathname + u.search;
                } catch {}
            }
            router.replace(target);
            router.refresh();
        }
        if (state?.error || state?.fieldErrors) resetTurnstile();
    }, [state, router, params]);

    return (
        <form action={action} className="auth-form" noValidate>
            <Field
                id="signin-email"
                name="email"
                label="Email"
                type="email"
                autoComplete="username"
                defaultValue={state?.values?.email}
                error={state?.fieldErrors?.email}
                required
            />
            <Field
                id="signin-password"
                name="password"
                label="Пароль"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                error={state?.fieldErrors?.password}
                required
                trailing={
                    <button
                        type="button"
                        className="auth-form__eye"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                    >
                        {showPassword ? "Скрыть" : "Показать"}
                    </button>
                }
            />

            <div className="auth-form__row auth-form__row--space">
                <span />
                <Link href="/forgot-password" className="auth-form__link">Забыли пароль?</Link>
            </div>

            {state?.challengeRequired ? <TurnstileWidget /> : null}

            {state?.error ? <Alert tone="err">{state.error}</Alert> : null}

            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Входим…" : "Войти"}
            </button>

            <p className="auth-form__hint">
                Нет аккаунта? <Link href="/sign-up" className="auth-form__link">Создать</Link>
            </p>
        </form>
    );
}

function Field({ id, name, label, type = "text", autoComplete, defaultValue, error, required, trailing }) {
    return (
        <div className="auth-form__group">
            <label className="auth-form__label" htmlFor={id}>{label}</label>
            <div className={`auth-form__input-wrap${trailing ? " auth-form__input-wrap--has-trailing" : ""}`}>
                <input
                    id={id}
                    name={name}
                    type={type}
                    autoComplete={autoComplete}
                    defaultValue={defaultValue ?? ""}
                    required={required}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-err` : undefined}
                    className="auth-form__input"
                />
                {trailing}
            </div>
            {error ? <small id={`${id}-err`} className="auth-form__field-error">{error}</small> : null}
        </div>
    );
}

function Alert({ tone, children }) {
    return <div className={`auth-form__alert auth-form__alert--${tone}`} role="alert">{children}</div>;
}
