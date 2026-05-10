"use client";

import { useActionState } from "react";
import { submitHomeworkAction } from "@/lib/actions/learn";

const initial = {};

export default function HomeworkForm({ lessonId, existing }) {
    const [state, action, pending] = useActionState(submitHomeworkAction, initial);
    const status = state?.ok ? "SUBMITTED" : existing?.status;

    return (
        <form action={action} className="auth-form" noValidate>
            <input type="hidden" name="lessonId" value={lessonId} />

            {existing?.status === "RETURNED" && existing.curatorComment ? (
                <div className="homework__feedback homework__feedback--err">
                    <strong>Куратор просит доработать:</strong>
                    <p>{existing.curatorComment}</p>
                </div>
            ) : null}

            {existing?.status === "APPROVED" ? (
                <div className="homework__feedback homework__feedback--ok">
                    Домашка принята куратором {existing.reviewedAt ? new Date(existing.reviewedAt).toLocaleDateString("ru-RU") : ""}.
                </div>
            ) : (
                <>
                    <div className="auth-form__group">
                        <label className="auth-form__label" htmlFor="hw-content">Ваше решение</label>
                        <textarea
                            id="hw-content"
                            name="contentMd"
                            className="auth-form__input"
                            rows={10}
                            placeholder="Можно использовать markdown: **жирный**, *курсив*, ссылки [текст](url)"
                            defaultValue={state?.values?.contentMd ?? existing?.contentMd ?? ""}
                            required
                        />
                        {state?.fieldErrors?.contentMd ? (
                            <small className="auth-form__field-error">{state.fieldErrors.contentMd}</small>
                        ) : null}
                    </div>
                    {state?.error ? <div className="auth-form__alert auth-form__alert--err">{state.error}</div> : null}
                    {state?.ok ? (
                        <div className="auth-form__alert auth-form__alert--ok">
                            Отправлено куратору. Когда проверят — придёт письмо на email.
                        </div>
                    ) : null}
                    <button type="submit" className="auth-form__submit" disabled={pending} style={{ maxWidth: 320 }}>
                        {pending
                            ? "Отправляем…"
                            : status === "SUBMITTED"
                                ? "Обновить и отправить заново"
                                : "Отправить на проверку"}
                    </button>
                </>
            )}
        </form>
    );
}
