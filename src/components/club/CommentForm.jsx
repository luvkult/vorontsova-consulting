"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCommentAction } from "@/lib/actions/club";

const initial = {};

export default function CommentForm({ threadId }) {
    const [state, action, pending] = useActionState(createCommentAction, initial);
    const textareaRef = useRef(null);

    useEffect(() => {
        if (state?.ok && textareaRef.current) textareaRef.current.value = "";
    }, [state]);

    return (
        <form action={action} className="auth-form club-comment-form">
            <input type="hidden" name="threadId" value={threadId} />
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="comment-content">Комментарий</label>
                <textarea
                    ref={textareaRef}
                    id="comment-content"
                    name="contentMd"
                    rows={4}
                    className="auth-form__input"
                    placeholder="Поддержите автора или поделитесь мнением (markdown)"
                    defaultValue={state?.values?.contentMd ?? ""}
                    required
                />
                {state?.fieldErrors?.contentMd ? <small className="auth-form__field-error">{state.fieldErrors.contentMd}</small> : null}
            </div>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err">{state.error}</div> : null}
            <button type="submit" className="auth-form__submit" disabled={pending} style={{ maxWidth: 240 }}>
                {pending ? "Отправляем…" : "Опубликовать"}
            </button>
        </form>
    );
}
