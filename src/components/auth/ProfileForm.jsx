"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { updateProfileAction } from "@/lib/actions/profile";

const initial = {};

export default function ProfileForm({ defaultName, defaultImage }) {
    const [state, action, pending] = useActionState(updateProfileAction, initial);
    const router = useRouter();

    useEffect(() => {
        if (state?.ok) router.refresh();
    }, [state, router]);

    return (
        <form action={action} className="auth-form" style={{ maxWidth: 480 }}>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="profile-name">Имя</label>
                <input
                    id="profile-name"
                    name="name"
                    className="auth-form__input"
                    defaultValue={defaultName ?? ""}
                    required
                />
                {state?.fieldErrors?.name ? <small className="auth-form__field-error">{state.fieldErrors.name}</small> : null}
            </div>
            <div className="auth-form__group">
                <label className="auth-form__label" htmlFor="profile-image">Ссылка на аватар <span className="auth-form__optional">(опционально)</span></label>
                <input
                    id="profile-image"
                    name="image"
                    type="url"
                    className="auth-form__input"
                    placeholder="https://..."
                    defaultValue={defaultImage ?? ""}
                />
                {state?.fieldErrors?.image ? <small className="auth-form__field-error">{state.fieldErrors.image}</small> : null}
                <small className="auth-form__field-hint">Если не указать — в кабинете покажется первая буква имени.</small>
            </div>
            {state?.error ? <div className="auth-form__alert auth-form__alert--err">{state.error}</div> : null}
            {state?.ok ? <div className="auth-form__alert auth-form__alert--ok">Сохранено.</div> : null}
            <button type="submit" className="auth-form__submit" disabled={pending} style={{ maxWidth: 240 }}>
                {pending ? "Сохраняем…" : "Сохранить"}
            </button>
        </form>
    );
}
