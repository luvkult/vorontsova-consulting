"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { upsertCourseAction, deleteCourseAction } from "@/lib/actions/admin";

export default function CourseForm({ initial }) {
    const [state, formAction, pending] = useActionState(upsertCourseAction, null);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const router = useRouter();
    const isEdit = !!initial?.id;

    const handleDelete = async () => {
        const r = await deleteCourseAction(initial.id);
        if (r?.ok) router.push("/admin/courses");
        else alert(r?.error ?? "Не удалось удалить");
    };

    return (
        <form action={formAction} className="auth-form" style={{ maxWidth: 720 }}>
            {isEdit ? <input type="hidden" name="id" value={initial.id} /> : null}

            <label className="auth-form__field">
                <span className="auth-form__label">Slug (URL)</span>
                <input
                    name="slug"
                    type="text"
                    className="auth-form__input"
                    defaultValue={initial?.slug ?? ""}
                    placeholder="lichnyy-brend"
                    required
                />
                {state?.fieldErrors?.slug ? <small className="auth-form__field-error">{state.fieldErrors.slug}</small> : null}
            </label>

            <label className="auth-form__field">
                <span className="auth-form__label">Название</span>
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
                <span className="auth-form__label">Краткое описание (для карточки в каталоге)</span>
                <textarea
                    name="summary"
                    rows={2}
                    className="auth-form__input"
                    defaultValue={initial?.summary ?? ""}
                    required
                    style={{ resize: "vertical", minHeight: 60 }}
                />
                {state?.fieldErrors?.summary ? <small className="auth-form__field-error">{state.fieldErrors.summary}</small> : null}
            </label>

            <label className="auth-form__field">
                <span className="auth-form__label">Полное описание (Markdown — для страницы курса)</span>
                <textarea
                    name="fullDescription"
                    rows={10}
                    className="auth-form__input"
                    defaultValue={initial?.fullDescription ?? ""}
                    required
                    style={{ resize: "vertical", minHeight: 240, fontFamily: "var(--font-manrope), monospace" }}
                />
                {state?.fieldErrors?.fullDescription ? <small className="auth-form__field-error">{state.fieldErrors.fullDescription}</small> : null}
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <label className="auth-form__field">
                    <span className="auth-form__label">Цена, ₽</span>
                    <input
                        name="priceRub"
                        type="number"
                        min={0}
                        className="auth-form__input"
                        defaultValue={initial?.priceRub ?? 0}
                        required
                    />
                </label>
                <label className="auth-form__field">
                    <span className="auth-form__label">Срок доступа, дней</span>
                    <input
                        name="durationDays"
                        type="number"
                        min={1}
                        className="auth-form__input"
                        defaultValue={initial?.durationDays ?? 365}
                        required
                    />
                </label>
            </div>

            <label className="auth-form__field">
                <span className="auth-form__label">Ментор</span>
                <input
                    name="mentorName"
                    type="text"
                    className="auth-form__input"
                    defaultValue={initial?.mentorName ?? "Мария Воронцова"}
                    required
                />
            </label>

            <label className="auth-form__consent" style={{ marginTop: 8 }}>
                <input
                    type="checkbox"
                    name="isPublished"
                    defaultChecked={initial?.isPublished ?? false}
                />
                <span>Опубликован — виден в каталоге</span>
            </label>

            {state?.error ? <div className="auth-form__alert auth-form__alert--err" role="alert">{state.error}</div> : null}

            <div style={{ display: "flex", gap: 12, marginTop: 16, flexWrap: "wrap" }}>
                <button type="submit" className="auth-form__submit" disabled={pending}>
                    {pending ? "Сохраняем…" : isEdit ? "Сохранить" : "Создать курс"}
                </button>
                {isEdit ? (
                    confirmingDelete ? (
                        <>
                            <button type="button" onClick={handleDelete} className="auth-form__submit" style={{ background: "#D43A4A" }}>
                                Точно удалить
                            </button>
                            <button type="button" onClick={() => setConfirmingDelete(false)} className="auth-form__submit auth-form__submit--ghost">
                                Отмена
                            </button>
                        </>
                    ) : (
                        <button type="button" onClick={() => setConfirmingDelete(true)} className="auth-form__submit auth-form__submit--ghost" style={{ color: "#D43A4A", borderColor: "#D43A4A" }}>
                            Удалить курс
                        </button>
                    )
                ) : null}
            </div>
        </form>
    );
}
