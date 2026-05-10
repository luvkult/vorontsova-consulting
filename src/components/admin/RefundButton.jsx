"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { refundPurchaseAction } from "@/lib/actions/admin";

export default function RefundButton({ purchaseId }) {
    const [pending, start] = useTransition();
    const [confirming, setConfirming] = useState(false);
    const [reason, setReason] = useState("");
    const [err, setErr] = useState("");
    const router = useRouter();

    if (!confirming) {
        return (
            <button
                type="button"
                className="auth-form__submit auth-form__submit--ghost"
                onClick={() => setConfirming(true)}
                style={{ padding: "8px 14px", fontSize: "0.85rem", maxWidth: 140 }}
            >
                Возврат
            </button>
        );
    }
    return (
        <div style={{ display: "flex", gap: 6, flexDirection: "column", minWidth: 220 }}>
            <input
                type="text"
                placeholder="Причина (опционально)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="auth-form__input"
                style={{ padding: "6px 10px", fontSize: "0.85rem" }}
            />
            {err ? <small className="auth-form__field-error">{err}</small> : null}
            <div style={{ display: "flex", gap: 6 }}>
                <button
                    type="button"
                    onClick={() =>
                        start(async () => {
                            const res = await refundPurchaseAction(purchaseId, reason || undefined);
                            if (res.ok) router.refresh();
                            else setErr(res.error ?? "Ошибка");
                        })
                    }
                    disabled={pending}
                    className="auth-form__submit"
                    style={{ flex: 1, padding: "6px 10px", fontSize: "0.82rem", background: "#D43A4A", boxShadow: "none" }}
                >
                    {pending ? "…" : "Подтвердить"}
                </button>
                <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="auth-form__submit auth-form__submit--ghost"
                    style={{ flex: 1, padding: "6px 10px", fontSize: "0.82rem" }}
                >
                    Отмена
                </button>
            </div>
        </div>
    );
}
