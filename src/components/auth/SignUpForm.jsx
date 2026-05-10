"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import {
    signUpAction,
    confirmSignUpCodeAction,
    resendSignUpCodeAction,
} from "@/lib/actions/auth";
import TurnstileWidget, { resetTurnstile } from "./TurnstileWidget";
import PhoneInput from "./PhoneInput";

const initial = {};

export default function SignUpForm() {
    const router = useRouter();
    const [state, action, pending] = useActionState(signUpAction, initial);
    const [confirmState, confirmAction, confirmPending] = useActionState(confirmSignUpCodeAction, initial);
    const passwordRef = useRef("");
    const handled = useRef(false);

    useEffect(() => {
        if (state?.error || state?.fieldErrors) resetTurnstile();
    }, [state]);

    useEffect(() => {
        if (confirmState?.ok && !handled.current) {
            handled.current = true;
            router.replace("/account");
            router.refresh();
        }
    }, [confirmState, router]);

    if (state?.awaitingCode || confirmState?.awaitingCode) {
        const email = state?.emailHint || confirmState?.emailHint || "";
        return (
            <ConfirmCodeStep
                email={email}
                password={passwordRef.current}
                action={confirmAction}
                pending={confirmPending}
                state={confirmState}
            />
        );
    }

    return (
        <form action={action} className="auth-form" noValidate>
            <Field
                id="signup-name"
                name="name"
                label="Как к вам обращаться"
                autoComplete="given-name"
                defaultValue={state?.values?.name}
                error={state?.fieldErrors?.name}
                required
            />
            <Field
                id="signup-email"
                name="email"
                label="Email"
                type="email"
                autoComplete="email"
                defaultValue={state?.values?.email}
                error={state?.fieldErrors?.email}
                required
            />
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="signup-phone">Телефон <span className="auth-form__optional">(не обязательно)</span></label>
                <PhoneInput id="signup-phone" name="phone" defaultValue={state?.values?.phone} />
                {state?.fieldErrors?.phone ? <small className="auth-form__field-error">{state.fieldErrors.phone}</small> : null}
            </div>
            <Field
                id="signup-password"
                name="password"
                label="Пароль"
                type="password"
                autoComplete="new-password"
                error={state?.fieldErrors?.password}
                required
                hint="Минимум 8 символов: буква и цифра"
                onChange={(e) => (passwordRef.current = e.target.value)}
            />

            <fieldset className="auth-form__consents">
                <legend className="visually-hidden">Согласия</legend>
                <label className="auth-form__consent">
                    <input type="checkbox" name="consent" required />
                    <span>
                        Принимаю <Link href="/legal/privacy" target="_blank" className="auth-form__link">политику конфиденциальности</Link>
                        {" "}и условия <Link href="/legal/terms" target="_blank" className="auth-form__link">пользовательского соглашения</Link>.
                    </span>
                </label>
                {state?.fieldErrors?.consent ? <small className="auth-form__field-error">{state.fieldErrors.consent}</small> : null}
                <label className="auth-form__consent">
                    <input type="checkbox" name="marketing" />
                    <span>Хочу получать письма с полезными материалами и анонсами курсов.</span>
                </label>
            </fieldset>

            <input type="text" name="hp" tabIndex={-1} autoComplete="off" className="auth-form__honeypot" aria-hidden="true" />

            <TurnstileWidget />

            {state?.error ? <Alert tone="err">{state.error}</Alert> : null}

            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Отправляем код…" : "Создать аккаунт"}
            </button>
            <p className="auth-form__hint">
                Уже учитесь у нас? <Link href="/sign-in" className="auth-form__link">Войти</Link>
            </p>
        </form>
    );
}

function ConfirmCodeStep({ email, password, action, pending, state }) {
    const [resending, setResending] = useState(false);
    const [resendOk, setResendOk] = useState("");
    const [resendErr, setResendErr] = useState("");

    async function onResend() {
        setResending(true);
        setResendOk("");
        setResendErr("");
        const res = await resendSignUpCodeAction(email);
        setResending(false);
        if (res.ok) setResendOk("Новый код отправлен");
        else setResendErr(res.error ?? "Не удалось отправить код");
    }

    return (
        <form action={action} className="auth-form" noValidate>
            <p className="auth-form__lead">
                Мы отправили код на <strong>{email}</strong>. Введите 6 цифр из письма, чтобы завершить регистрацию.
            </p>

            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="password" value={password} />

            <Field
                id="confirm-code"
                name="code"
                label="Код из письма"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                autoComplete="one-time-code"
                error={state?.fieldErrors?.code}
                required
                className="auth-form__input--code"
            />

            {state?.error ? <Alert tone="err">{state.error}</Alert> : null}

            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Проверяем…" : "Подтвердить"}
            </button>

            <div className="auth-form__resend">
                {resendOk ? <span className="auth-form__resend-ok">{resendOk}</span> : null}
                {resendErr ? <span className="auth-form__resend-err">{resendErr}</span> : null}
                <button type="button" className="auth-form__link auth-form__link--button" onClick={onResend} disabled={resending}>
                    {resending ? "Отправляем…" : "Отправить код повторно"}
                </button>
            </div>
        </form>
    );
}

function Field({ id, name, label, type = "text", autoComplete, defaultValue, error, required, hint, onChange, inputMode, pattern, maxLength, className }) {
    return (
        <div className="auth-form__group">
            <label className="auth-form__label" htmlFor={id}>{label}</label>
            <input
                id={id}
                name={name}
                type={type}
                autoComplete={autoComplete}
                defaultValue={defaultValue ?? ""}
                inputMode={inputMode}
                pattern={pattern}
                maxLength={maxLength}
                required={required}
                aria-invalid={!!error}
                aria-describedby={
                    error ? `${id}-err` : hint ? `${id}-hint` : undefined
                }
                className={`auth-form__input${className ? ` ${className}` : ""}`}
                onChange={onChange}
            />
            {error ? (
                <small id={`${id}-err`} className="auth-form__field-error">{error}</small>
            ) : hint ? (
                <small id={`${id}-hint`} className="auth-form__field-hint">{hint}</small>
            ) : null}
        </div>
    );
}

function Alert({ tone, children }) {
    return <div className={`auth-form__alert auth-form__alert--${tone}`} role="alert">{children}</div>;
}
