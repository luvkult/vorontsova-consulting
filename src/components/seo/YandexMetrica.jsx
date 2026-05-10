"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { readConsentFromDocument } from "@/lib/consent-cookie";

const COUNTER_ID = process.env.NEXT_PUBLIC_METRICA_ID;

// Loads the Yandex Metrica tag ONLY after the user accepts "all" cookies.
// Without explicit MARKETING consent we ship zero tracking JS to the browser
// — required by ФЗ-152 + best practice for GDPR-style consent flows.
export default function YandexMetrica() {
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        const sync = () => setEnabled(readConsentFromDocument() === "all");
        sync();
        window.addEventListener("vc-consent-change", sync);
        return () => window.removeEventListener("vc-consent-change", sync);
    }, []);

    if (!COUNTER_ID || !enabled) return null;

    return (
        <>
            <Script id="ym-init" strategy="afterInteractive">{`
                (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
                m[i].l=1*new Date();
                for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
                k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
                (window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

                ym(${COUNTER_ID}, "init", {
                    clickmap: true,
                    trackLinks: true,
                    accurateTrackBounce: true,
                    webvisor: false
                });
            `}</Script>
            <noscript>
                <div>
                    <img
                        src={`https://mc.yandex.ru/watch/${COUNTER_ID}`}
                        style={{ position: "absolute", left: "-9999px" }}
                        alt=""
                    />
                </div>
            </noscript>
        </>
    );
}

// Helper: fire a Yandex Metrica goal from anywhere in the app — only effective
// when consent=all and the tag has loaded. Safe no-op otherwise.
export function trackGoal(goal, params) {
    if (typeof window === "undefined") return;
    const ym = window.ym;
    if (!ym || !COUNTER_ID) return;
    try {
        ym(Number(COUNTER_ID), "reachGoal", goal, params);
    } catch {}
}
