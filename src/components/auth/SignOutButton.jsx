"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { signOutAction } from "@/lib/actions/auth";

export default function SignOutButton() {
    const [pending, start] = useTransition();
    const router = useRouter();
    return (
        <button
            type="button"
            className="auth-form__submit auth-form__submit--ghost"
            style={{ maxWidth: 280 }}
            disabled={pending}
            onClick={() =>
                start(async () => {
                    await signOutAction();
                    router.replace("/");
                    router.refresh();
                })
            }
        >
            {pending ? "Выходим…" : "Выйти из аккаунта"}
        </button>
    );
}
