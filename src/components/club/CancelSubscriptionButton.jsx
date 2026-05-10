"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelSubscriptionAction } from "@/lib/actions/subscription";

export default function CancelSubscriptionButton() {
    const [pending, start] = useTransition();
    const [confirming, setConfirming] = useState(false);
    const [reason, setReason] = useState("");
    const router = useRouter();

    if (!confirming) {
        return (
            <button
                type="button"
                className="auth-form__submit auth-form__submit--ghost"
                onClick={() => setConfirming(true)}
                style={{ maxWidth: 280 }}
            >
                Отменить подписку
            </button>
        );
    }

    return (
        <div className="auth-form" style={{ maxWidth: 480 }}>
            <p className="auth-form__lead">
                Подписка прекратится после окончания оплаченного периода — деньги больше не спишутся.
                Доступ к клубу останется до даты, указанной выше. Можно подписаться заново в любой момент.
            </p>
            <textarea
                rows={3}
                className="auth-form__input"
                placeholder="Если хотите — расскажите, почему уходите. Это не обязательно."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
            />
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button
                    type="button"
                    className="auth-form__submit"
                    disabled={pending}
                    style={{ flex: 1, background: "#D43A4A", boxShadow: "none" }}
                    onClick={() =>
                        start(async () => {
                            const res = await cancelSubscriptionAction(reason || undefined);
                            if (res.ok) router.refresh();
                            else alert(res.error ?? "Не удалось отменить");
                        })
                    }
                >
                    {pending ? "Отменяем…" : "Подтвердить отмену"}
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
