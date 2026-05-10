import Link from "next/link";

// Centered card on warm halo. Pure JSX — no DOM mutations, no lazy GSAP imports
// (those raced with React 19 strict-mode double-effect and corrupted reconciliation).
// Entry animation lives in CSS (`.auth-shell__card { animation: ... }`).
export default function AuthShell({ overline, prefix, accent, suffix, lead, children, footer }) {
    return (
        <section className="auth-shell">
            <div className="auth-shell__halo" aria-hidden="true" />
            <div className="auth-shell__card">
                <header className="auth-shell__header">
                    {overline ? <p className="auth-shell__overline">{overline}</p> : null}
                    <h1 className="auth-shell__title">
                        {prefix ? <span>{prefix} </span> : null}
                        {accent ? <em className="auth-shell__accent">{accent}</em> : null}
                        {suffix ? <span> {suffix}</span> : null}
                    </h1>
                    {lead ? <p className="auth-shell__lead">{lead}</p> : null}
                </header>
                <div className="auth-shell__body">{children}</div>
                {footer ? <footer className="auth-shell__footer">{footer}</footer> : null}
            </div>
            <Link href="/" className="auth-shell__home" data-cursor-bubble="На главную">← На главную</Link>
        </section>
    );
}
