"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteLessonAction } from "@/lib/actions/admin";

export default function LessonRowActions({ lessonId, courseId }) {
    const [confirming, setConfirming] = useState(false);
    const [pending, startTransition] = useTransition();
    const router = useRouter();

    const handleDelete = () => {
        startTransition(async () => {
            const r = await deleteLessonAction(lessonId);
            if (r?.ok) router.refresh();
            else alert(r?.error ?? "Не удалось удалить");
        });
    };

    if (confirming) {
        return (
            <span style={{ display: "inline-flex", gap: 8 }}>
                <button onClick={handleDelete} disabled={pending} className="auth-form__link" style={{ color: "#D43A4A", cursor: "pointer", background: "none", border: "none" }}>
                    Точно удалить
                </button>
                <button onClick={() => setConfirming(false)} className="auth-form__link" style={{ cursor: "pointer", background: "none", border: "none" }}>
                    Отмена
                </button>
            </span>
        );
    }

    return (
        <button onClick={() => setConfirming(true)} className="auth-form__link" style={{ color: "#D43A4A", cursor: "pointer", background: "none", border: "none" }}>
            Удалить
        </button>
    );
}
