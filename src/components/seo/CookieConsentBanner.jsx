"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readConsentFromDocument, writeConsentCookie } from "@/lib/consent-cookie";

// Bottom-right banner — shown until user picks "essential" or "all".
// "essential" = block all tracking cookies (Yandex Metrica skipped).
// "all" = explicit MARKETING consent → analytics loads.
// Mirrors ФЗ-152 separation between mandatory and marketing consent.
export default function CookieConsentBanner() {
    const [decided, setDecided] = useState(true);

    useEffect(() => {
        setDecided(!!readConsentFromDocument());
    }, []);

    if (decided) return null;

    return (
        <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie-уведомление">
            <div className="cookie-banner__body">
                <strong className="cookie-banner__title">Cookies и аналитика</strong>
                <p className="cookie-banner__text">
                    Сайту нужны технические cookies для входа и оплаты. С вашего согласия мы также включим
                    Yandex Metrica для понимания, какие материалы интересны. Подробнее в{" "}
                    <Link href="/legal/privacy" className="auth-form__link">политике конфиденциальности</Link>.
                </p>
            </div>
            <div className="cookie-banner__actions">
                <button
                    type="button"
                    className="auth-form__submit auth-form__submit--ghost"
                    onClick={() => {
                        writeConsentCookie("essential");
                        setDecided(true);
                    }}
                    style={{ minWidth: 160 }}
                >
                    Только необходимые
                </button>
                <button
                    type="button"
                    className="auth-form__submit"
                    onClick={() => {
                        writeConsentCookie("all");
                        setDecided(true);
                    }}
                    style={{ minWidth: 160 }}
                >
                    Принять все
                </button>
            </div>
        </div>
    );
}
