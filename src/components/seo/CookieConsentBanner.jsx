"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readConsentFromDocument, writeConsentCookie } from "@/lib/consent-cookie";

export default function CookieConsentBanner() {
    const [decided, setDecided] = useState(true);

    useEffect(() => {
        setDecided(!!readConsentFromDocument());
    }, []);

    if (decided) return null;

    return (
        <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Файлы cookie">
            <p className="cookie-banner__text">
                Мы используем файлы cookie, чтобы сайт работал корректно и помогал нам становиться лучше.{" "}
                <Link href="/legal/cookies" className="cookie-banner__link">Подробнее</Link>.
            </p>
            <div className="cookie-banner__actions">
                <button
                    type="button"
                    className="cookie-banner__btn cookie-banner__btn--ghost"
                    onClick={() => {
                        writeConsentCookie("essential");
                        setDecided(true);
                    }}
                >
                    Только необходимые
                </button>
                <button
                    type="button"
                    className="cookie-banner__btn cookie-banner__btn--primary"
                    onClick={() => {
                        writeConsentCookie("all");
                        setDecided(true);
                    }}
                >
                    Принять
                </button>
            </div>
        </div>
    );
}
