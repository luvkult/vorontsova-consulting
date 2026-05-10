"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction } from "@/lib/actions/profile";

export default function PasswordForm() {
    const [state, action, pending] = useActionState(changePasswordAction, null);
    const formRef = useRef(null);

    // Clear inputs after a successful change so the form is empty for the
    // next interaction.
    useEffect(() => {
        if (state?.ok && formRef.current) formRef.current.reset();
    }, [state?.ok]);

    return (
        <form ref={formRef} action={action} className="auth-form" style={{ maxWidth: 480 }}>
            <label className="auth-form__group">
                <span className="auth-form__label">Текущий пароль</span>
                <input
                    type="password"
                    name="currentPassword"
                    className="auth-form__input"
                    autoComplete="current-password"
                    required
                />
                {state?.fieldErrors?.currentPassword ? (
                    <small className="auth-form__field-error">{state.fieldErrors.currentPassword}</small>
                ) : null}
            </label>

            <label className="auth-form__group">
                <span className="auth-form__label">Новый пароль</span>
                <input
                    type="password"
                    name="newPassword"
                    className="auth-form__input"
                    autoComplete="new-password"
                    minLength={8}
                    required
                />
                <small className="auth-form__field-hint">Минимум 8 символов: буква и цифра.</small>
                {state?.fieldErrors?.newPassword ? (
                    <small className="auth-form__field-error">{state.fieldErrors.newPassword}</small>
                ) : null}
            </label>

            <label className="auth-form__group">
                <span className="auth-form__label">Повторите новый пароль</span>
                <input
                    type="password"
                    name="confirmPassword"
                    className="auth-form__input"
                    autoComplete="new-password"
                    minLength={8}
                    required
                />
                {state?.fieldErrors?.confirmPassword ? (
                    <small className="auth-form__field-error">{state.fieldErrors.confirmPassword}</small>
                ) : null}
            </label>

            {state?.error ? (
                <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div>
            ) : null}
            {state?.ok ? (
                <div className="auth-form__alert auth-form__alert--ok" role="status">Пароль обновлён</div>
            ) : null}

            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Сохраняем…" : "Сменить пароль"}
            </button>
        </form>
    );
}
