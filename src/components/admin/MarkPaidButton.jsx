"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { markPaidOutOfBandAction } from "@/lib/actions/admin";

export default function MarkPaidButton({ purchaseId }) {
    const [open, setOpen] = useState(false);
    const [state, action, pending] = useActionState(markPaidOutOfBandAction, null);
    const router = useRouter();

    if (state?.ok) {
        // After server-action returns ok we close + refresh; do it once.
        setTimeout(() => {
            setOpen(false);
            router.refresh();
        }, 0);
    }

    if (!open) {
        return (
            <button
                type="button"
                className="auth-form__link"
                onClick={() => setOpen(true)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "#1F9B6C" }}
            >
                Пометить оплаченным
            </button>
        );
    }

    return (
        <div style={{ background: "#fff", padding: 12, border: "1px solid #ece7e2", borderRadius: 10, marginTop: 6, maxWidth: 320 }}>
            <form action={action}>
                <input type="hidden" name="purchaseId" value={purchaseId} />
                <p style={{ margin: "0 0 8px", fontSize: "0.85rem", color: "#1a1a1a" }}>
                    Подтвердите ручную отметку как оплаченного. Действие попадёт в журнал.
                </p>
                <textarea
                    name="note"
                    required
                    minLength={5}
                    maxLength={500}
                    placeholder="Причина: получен перевод на карту, оплачено в офисе и т.п."
                    rows={3}
                    className="auth-form__input"
                    style={{ fontSize: "0.85rem", resize: "vertical" }}
                />
                {state?.error ? <small className="auth-form__field-error" style={{ display: "block", marginTop: 6 }}>{state.error}</small> : null}
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button type="submit" disabled={pending} className="auth-form__submit" style={{ fontSize: "0.85rem", padding: "8px 14px" }}>
                        {pending ? "…" : "Подтвердить"}
                    </button>
                    <button type="button" onClick={() => setOpen(false)} className="auth-form__submit auth-form__submit--ghost" style={{ fontSize: "0.85rem", padding: "8px 14px" }}>
                        Отмена
                    </button>
                </div>
            </form>
        </div>
    );
}
