"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { getLessonPlaybackTokenAction, markLessonCompleteAction } from "@/lib/actions/learn";

// Lazy-load mux-player only on client — keeps the lesson page bundle small
// and avoids dragging Hls.js into SSR.
const MuxPlayer = dynamic(() => import("@mux/mux-player-react").then((m) => m.default), {
    ssr: false,
    loading: () => <div className="lesson-player__skeleton" aria-hidden="true" />,
});

export default function LessonPlayer({ lessonId, playbackId, alreadyCompleted }) {
    const [token, setToken] = useState(null);
    const [tokenError, setTokenError] = useState("");
    const [completed, setCompleted] = useState(alreadyCompleted);
    const [marking, setMarking] = useState(false);
    const [mocked, setMocked] = useState(false);

    useEffect(() => {
        if (!playbackId) return;
        let alive = true;
        (async () => {
            const res = await getLessonPlaybackTokenAction(lessonId);
            if (!alive) return;
            if (!res.ok) {
                setTokenError(res.error ?? "Не удалось получить доступ к видео");
                return;
            }
            if (res.mocked) setMocked(true);
            else setToken(res.token);
        })();
        return () => {
            alive = false;
        };
    }, [lessonId, playbackId]);

    async function onComplete() {
        setMarking(true);
        const res = await markLessonCompleteAction(lessonId);
        setMarking(false);
        if (res.ok) setCompleted(true);
    }

    return (
        <div className="lesson-player">
            {playbackId ? (
                tokenError ? (
                    <div className="auth-form__alert auth-form__alert--err">{tokenError}</div>
                ) : token ? (
                    <MuxPlayer
                        playbackId={playbackId}
                        tokens={{ playback: token }}
                        accentColor="#CF205D"
                        metadata={{ video_title: "Урок Воронцова Консалтинг" }}
                        streamType="on-demand"
                    />
                ) : mocked ? (
                    <div className="lesson-player__placeholder">
                        Видео-плеер будет доступен после подключения Mux в продакшене.<br />
                        В демо-режиме отметьте урок как пройденный, чтобы протестировать прогресс.
                    </div>
                ) : (
                    <div className="lesson-player__skeleton" aria-hidden="true" />
                )
            ) : (
                <div className="lesson-player__placeholder">
                    Текстовый урок — видео не предусмотрено.
                </div>
            )}

            <div className="lesson-player__actions">
                {completed ? (
                    <span className="lesson-player__completed">✓ Урок пройден</span>
                ) : (
                    <button
                        type="button"
                        className="auth-form__submit"
                        onClick={onComplete}
                        disabled={marking}
                        style={{ maxWidth: 280 }}
                    >
                        {marking ? "Сохраняем…" : "Отметить пройденным"}
                    </button>
                )}
            </div>
        </div>
    );
}
