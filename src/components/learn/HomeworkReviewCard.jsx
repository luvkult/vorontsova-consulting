"use client";

import { useActionState } from "react";
import ReactMarkdown from "react-markdown";
import { reviewHomeworkAction } from "@/lib/actions/learn";

const initial = {};

export default function HomeworkReviewCard({ homework }) {
    const [state, action, pending] = useActionState(reviewHomeworkAction, initial);

    return (
        <article className="homework-review">
            <header className="homework-review__head">
                <h3 className="homework-review__title">{homework.lesson.title}</h3>
                <span className="homework-review__author">
                    {homework.author.name ?? "—"} · <span style={{ opacity: 0.7 }}>{homework.author.email}</span>
                </span>
                <span className="homework-review__date">
                    {new Date(homework.submittedAt).toLocaleString("ru-RU")}
                </span>
            </header>

            <div className="homework-review__body">
                <ReactMarkdown>{homework.contentMd}</ReactMarkdown>
            </div>

            {state?.ok ? (
                <div className="auth-form__alert auth-form__alert--ok">Решение отправлено ученице.</div>
            ) : (
                <form action={action} className="homework-review__form">
                    <input type="hidden" name="homeworkId" value={homework.id} />
                    <textarea
                        name="comment"
                        rows={3}
                        placeholder="Комментарий (обязателен при возврате)"
                        className="auth-form__input"
                    />
                    {state?.error ? (
                        <div className="auth-form__alert auth-form__alert--err">{state.error}</div>
                    ) : null}
                    <div className="homework-review__buttons">
                        <button
                            type="submit"
                            name="decision"
                            value="APPROVED"
                            className="auth-form__submit"
                            disabled={pending}
                            style={{ flex: 1 }}
                        >
                            {pending ? "Сохраняем…" : "Принять"}
                        </button>
                        <button
                            type="submit"
                            name="decision"
                            value="RETURNED"
                            className="auth-form__submit auth-form__submit--ghost"
                            disabled={pending}
                            style={{ flex: 1 }}
                        >
                            На доработку
                        </button>
                    </div>
                </form>
            )}
        </article>
    );
}
