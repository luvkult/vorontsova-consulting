"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSequenceStepAction } from "@/lib/actions/admin";

export default function DeleteStepButton({ stepId }) {
    const [pending, start] = useTransition();
    const router = useRouter();
    return (
        <button
            type="button"
            onClick={() => {
                if (!confirm("Удалить этот шаг?")) return;
                start(async () => {
                    await deleteSequenceStepAction(stepId);
                    router.refresh();
                });
            }}
            disabled={pending}
            className="auth-form__link auth-form__link--button"
            style={{ marginLeft: "auto", color: "#D43A4A" }}
        >
            {pending ? "…" : "Удалить"}
        </button>
    );
}
