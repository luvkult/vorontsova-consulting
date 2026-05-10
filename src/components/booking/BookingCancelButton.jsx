"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelBookingAction } from "@/lib/actions/booking";

export default function BookingCancelButton({ slotId, label = "Отменить запись" }) {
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
                style={{ maxWidth: 240 }}
            >
                {label}
            </button>
        );
    }
    return (
        <div className="auth-form" style={{ maxWidth: 480 }}>
            <textarea
                rows={2}
                className="auth-form__input"
                placeholder="Можно указать причину (не обязательно)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
            />
            {err ? <div className="auth-form__alert auth-form__alert--err">{err}</div> : null}
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button
                    type="button"
                    className="auth-form__submit"
                    disabled={pending}
                    onClick={() =>
                        start(async () => {
                            const res = await cancelBookingAction(slotId, reason || undefined);
                            if (res.ok) router.refresh();
                            else setErr(res.error ?? "Не удалось отменить");
                        })
                    }
                    style={{ flex: 1, background: "#D43A4A", boxShadow: "none" }}
                >
                    {pending ? "Отменяем…" : "Подтвердить"}
                </button>
                <button
                    type="button"
                    className="auth-form__submit auth-form__submit--ghost"
                    onClick={() => setConfirming(false)}
                    disabled={pending}
                    style={{ flex: 1 }}
                >
                    Передумала
                </button>
            </div>
        </div>
    );
}
