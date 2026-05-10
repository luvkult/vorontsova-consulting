"use client";

import { useActionState } from "react";
import { createThreadAction } from "@/lib/actions/club";

const initial = {};

export default function ThreadForm() {
    const [state, action, pending] = useActionState(createThreadAction, initial);

    return (
        <form action={action} className="auth-form" noValidate>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="thread-title">Заголовок</label>
                <input
                    id="thread-title"
                    name="title"
                    className="auth-form__input"
                    defaultValue={state?.values?.title ?? ""}
                    required
                    maxLength={140}
                />
                {state?.fieldErrors?.title ? <small className="auth-form__field-error">{state.fieldErrors.title}</small> : null}
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="thread-content">Содержание</label>
                <textarea
                    id="thread-content"
                    name="contentMd"
                    rows={10}
                    className="auth-form__input"
                    placeholder="Поделитесь опытом или задайте вопрос. Поддерживается markdown."
                    defaultValue={state?.values?.contentMd ?? ""}
                    required
                />
                {state?.fieldErrors?.contentMd ? <small className="auth-form__field-error">{state.fieldErrors.contentMd}</small> : null}
            </div>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div> : null}
            <button type="submit" className="auth-form__submit" disabled={pending}>
                {pending ? "Публикуем…" : "Опубликовать"}
            </button>
        </form>
    );
}
