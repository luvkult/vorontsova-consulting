import Link from "next/link";
import { auth } from "@/auth";

function initialFrom(name, email) {
    const src = (name?.trim() || email || "").trim();
    return src ? src[0].toUpperCase() : "?";
}

export default async function AuthPill() {
    const session = await auth();
    const logged = !!session?.user;

    if (!logged) {
        return (
            <Link href="/sign-in" className="auth-pill" data-cursor-bubble="Войти" aria-label="Войти">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <polyline points="10 17 15 12 10 7" />
                    <line x1="15" y1="12" x2="3" y2="12" />
                </svg>
            </Link>
        );
    }

    const u = session.user;
    return (
        <Link href="/account" className="auth-pill auth-pill--avatar" data-cursor-bubble="Кабинет" aria-label="Личный кабинет">
            {u.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.image} alt="" className="auth-pill__avatar" />
            ) : (
                <span className="auth-pill__initial">{initialFrom(u.name, u.email)}</span>
            )}
        </Link>
    );
}
