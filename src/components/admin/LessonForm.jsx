"use client";

import { useActionState } from "react";
import { upsertLessonAction } from "@/lib/actions/admin";

export default function LessonForm({ courseId, initial, suggestedOrderIndex = 0 }) {
    const [state, formAction, pending] = useActionState(upsertLessonAction, null);
    const isEdit = !!initial?.id;

    return (
        <form action={formAction} className="auth-form" style={{ maxWidth: 720 }}>
            <input type="hidden" name="courseId" value={courseId} />
            {isEdit ? <input type="hidden" name="id" value={initial.id} /> : null}

            <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: 16 }}>
                <label className="auth-form__field">
                    <span className="auth-form__label">Порядок</span>
                    <input
                        name="orderIndex"
                        type="number"
                        min={0}
                        className="auth-form__input"
                        defaultValue={initial?.orderIndex ?? suggestedOrderIndex}
                        required
                    />
                </label>
                <label className="auth-form__field">
                    <span className="auth-form__label">Slug урока</span>
                    <input
                        name="slug"
                        type="text"
                        className="auth-form__input"
                        defaultValue={initial?.slug ?? ""}
                        placeholder="lesson-1"
                        required
                    />
                    {state?.fieldErrors?.slug ? <small className="auth-form__field-error">{state.fieldErrors.slug}</small> : null}
                </label>
            </div>

            <label className="auth-form__field">
                <span className="auth-form__label">Заголовок урока</span>
                <input
                    name="title"
                    type="text"
                    className="auth-form__input"
                    defaultValue={initial?.title ?? ""}
                    required
                />
                {state?.fieldErrors?.title ? <small className="auth-form__field-error">{state.fieldErrors.title}</small> : null}
            </label>

            <label className="auth-form__field">
                <span className="auth-form__label">Содержание (Markdown)</span>
                <textarea
                    name="contentMd"
                    rows={14}
                    className="auth-form__input"
                    defaultValue={initial?.contentMd ?? ""}
                    required
                    style={{ resize: "vertical", minHeight: 320, fontFamily: "ui-monospace, 'SF Mono', monospace", fontSize: "0.92rem" }}
                />
                <small style={{ color: "#6b6766", marginTop: 4 }}>
                    Поддерживаются заголовки (# ## ###), списки, ссылки [текст](url), bold/italic.
                </small>
                {state?.fieldErrors?.contentMd ? <small className="auth-form__field-error">{state.fieldErrors.contentMd}</small> : null}
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <label className="auth-form__field">
                    <span className="auth-form__label">Mux Playback ID (опционально)</span>
                    <input
                        name="muxPlaybackId"
                        type="text"
                        className="auth-form__input"
                        defaultValue={initial?.muxPlaybackId ?? ""}
                        placeholder="abc123def456"
                    />
                    <small style={{ color: "#6b6766", marginTop: 4 }}>
                        Из Mux dashboard → Asset → Playback ID. Пусто = только текст.
                    </small>
                </label>
                <label className="auth-form__field">
                    <span className="auth-form__label">Drip — открыть через дней после оплаты</span>
                    <input
                        name="dripUnlockDays"
                        type="number"
                        min={0}
                        max={365}
                        className="auth-form__input"
                        defaultValue={initial?.dripUnlockDays ?? 0}
                        required
                    />
                    <small style={{ color: "#6b6766", marginTop: 4 }}>
                        0 — сразу. 7 — через неделю.
                    </small>
                </label>
            </div>

            <label className="auth-form__consent" style={{ marginTop: 8 }}>
                <input
                    type="checkbox"
                    name="hasHomework"
                    defaultChecked={initial?.hasHomework ?? false}
                />
                <span>Урок содержит домашнее задание (студент сможет его сдать)</span>
            </label>

            {state?.error ? <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div> : null}

            <div style={{ marginTop: 16 }}>
                <button type="submit" className="auth-form__submit" disabled={pending}>
                    {pending ? "Сохраняем…" : isEdit ? "Сохранить урок" : "Создать урок"}
                </button>
            </div>
        </form>
    );
}
