"use client";

export default function PrintButton({ children = "Сохранить как PDF" }) {
    return (
        <button
            type="button"
            className="auth-form__submit"
            onClick={() => window.print()}
            style={{ maxWidth: 280 }}
        >
            {children}
        </button>
    );
}
