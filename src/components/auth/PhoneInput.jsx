"use client";

import { useEffect, useRef, useState } from "react";

// Russian phone mask "+7 (XXX) XXX-XX-XX". Strips +7/8 prefixes on paste,
// keeps cursor on tail edits. No external deps — keeps the auth bundle slim.
function formatPhone(raw) {
    const digits = raw.replace(/\D/g, "").replace(/^8/, "7").replace(/^7?/, "7").slice(0, 11);
    if (digits.length <= 1) return "+7";
    const a = digits.slice(1, 4);
    const b = digits.slice(4, 7);
    const c = digits.slice(7, 9);
    const d = digits.slice(9, 11);
    let out = "+7";
    if (a) out += ` (${a}`;
    if (a.length === 3) out += ")";
    if (b) out += ` ${b}`;
    if (c) out += `-${c}`;
    if (d) out += `-${d}`;
    return out;
}

export default function PhoneInput({ id, name, defaultValue = "", required, "aria-describedby": describedBy }) {
    const [value, setValue] = useState(() => (defaultValue ? formatPhone(defaultValue) : ""));
    const sync = useRef(defaultValue);

    useEffect(() => {
        if (defaultValue !== sync.current) {
            sync.current = defaultValue;
            setValue(defaultValue ? formatPhone(defaultValue) : "");
        }
    }, [defaultValue]);

    return (
        <input
            id={id}
            name={name}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+7 (___) ___-__-__"
            className="auth-form__input"
            value={value}
            onChange={(e) => setValue(formatPhone(e.target.value))}
            onFocus={(e) => {
                if (!e.target.value) setValue("+7");
            }}
            // If user focused but typed nothing, clear the lone "+7" so optional
            // fields stay truly optional and don't trip the server-side regex.
            onBlur={() => {
                if (value === "+7") setValue("");
            }}
            required={required}
            aria-describedby={describedBy}
        />
    );
}
