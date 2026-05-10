"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

// Cloudflare Turnstile widget — issues a single-use token, expires in 5 min,
// must be re-issued after every server-side rejection. Window-event API lets
// the parent form ask for a reset without lifting widget id into state.

export const TURNSTILE_RESET_EVENT = "vika:turnstile-reset";
export function resetTurnstile() {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent(TURNSTILE_RESET_EVENT));
}

export default function TurnstileWidget() {
    const ref = useRef(null);
    const idRef = useRef(null);
    const [siteKey] = useState(() => process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
    const [scriptLoaded, setScriptLoaded] = useState(false);

    useEffect(() => {
        if (!siteKey || !scriptLoaded || !ref.current) return;
        const turnstile = window.turnstile;
        if (!turnstile) return;
        idRef.current = turnstile.render(ref.current, {
            sitekey: siteKey,
            theme: "light",
            language: "ru",
        });
        const onReset = () => {
            try {
                if (idRef.current != null) turnstile.reset(idRef.current);
            } catch {}
        };
        window.addEventListener(TURNSTILE_RESET_EVENT, onReset);
        return () => {
            window.removeEventListener(TURNSTILE_RESET_EVENT, onReset);
            try {
                if (idRef.current != null) turnstile.remove(idRef.current);
            } catch {}
        };
    }, [siteKey, scriptLoaded]);

    if (!siteKey) return null;
    return (
        <>
            <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js"
                strategy="lazyOnload"
                onLoad={() => setScriptLoaded(true)}
            />
            <div ref={ref} className="auth-form__turnstile" />
        </>
    );
}
