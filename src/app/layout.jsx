import './globals.css';
import Image from 'next/image';
import { Manrope, Unbounded, Marck_Script } from 'next/font/google';
import TransitionScribble from '@/components/motion/TransitionScribble';
import { OrganizationJsonLd, WebSiteJsonLd } from '@/components/seo/JsonLd';
import CookieConsentBanner from '@/components/seo/CookieConsentBanner';
import YandexMetrica from '@/components/seo/YandexMetrica';

const manrope = Manrope({
    variable: '--font-manrope',
    subsets: ['latin', 'cyrillic'],
    display: 'swap',
});

const unbounded = Unbounded({
    variable: '--font-unbounded',
    subsets: ['latin', 'cyrillic'],
    display: 'swap',
});

const marckScript = Marck_Script({
    variable: '--font-marck',
    subsets: ['latin', 'cyrillic'],
    weight: '400',
    display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://vorontsova-consulting.ru';

// device-width + initial-scale 1 so layout starts at the right reference width.
// Pinch-zoom stays enabled — disabling it violates WCAG 2.1 SC 1.4.4.
export const viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
};

export const metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: 'Воронцова Консалтинг — школа бизнес-наставничества для женщин',
        template: '%s — Воронцова Консалтинг',
    },
    description:
        'Курсы, менторинг и закрытый клуб для женщин, которые запускают и масштабируют свой бизнес. Программы Марии Воронцовой и команды наставников.',
    keywords: [
        'бизнес-наставничество',
        'школа предпринимательниц',
        'личный бренд',
        'менторинг для женщин',
        'запуск бизнеса',
        'Воронцова Консалтинг',
    ],
    authors: [{ name: 'Мария Воронцова' }],
    openGraph: {
        type: 'website',
        locale: 'ru_RU',
        url: SITE_URL,
        siteName: 'Воронцова Консалтинг',
        title: 'Воронцова Консалтинг — школа бизнес-наставничества',
        description:
            'Курсы, менторинг и закрытый клуб для женщин, которые запускают и масштабируют свой бизнес.',
        images: [
            {
                url: '/opengraph-image',
                width: 1200,
                height: 630,
                alt: 'Школа бизнес-наставничества Воронцова Консалтинг',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Воронцова Консалтинг — школа бизнес-наставничества',
        description:
            'Курсы, менторинг и закрытый клуб для женщин-предпринимательниц.',
        images: ['/opengraph-image'],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
    },
    alternates: { canonical: SITE_URL },
    manifest: '/manifest.webmanifest',
};

export default function RootLayout({ children }) {
    return (
        <html lang="ru" className={`is-splashing ${manrope.variable} ${unbounded.variable} ${marckScript.variable}`}>
            <head>
                {/* Preconnect to Unsplash so the testimonials marquee photos
                    finish DNS+TLS handshake during initial paint instead of
                    blocking the first frame on mobile. */}
                <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="" />
                <link rel="dns-prefetch" href="https://images.unsplash.com" />
                {/* Mirror is-splashing onto <body> as soon as JS parses, so the
                    body-scoped CSS rule (touch-action: none) kicks in even
                    before React hydrates. */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: "document.body && document.body.classList.add('is-splashing');",
                    }}
                />
            </head>
            <body className="is-splashing">
                {/* Initial preloader cover — server-rendered with inline styles so it's visible
                    on first paint, before global CSS loads. TransitionScribble fades it out
                    after the intro scribble animation completes. */}
                <div
                    id="splash-cover"
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: '#ffffff',
                        zIndex: 9999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'auto',
                    }}
                    aria-hidden="true"
                >
                    <Image
                        src="/logos/splash.png"
                        alt="Воронцова Консалтинг"
                        width={500}
                        height={186}
                        priority
                        sizes="(max-width: 640px) 70vw, 480px"
                        style={{ width: 'min(480px, 70vw)', height: 'auto' }}
                    />
                </div>
                {/* Stable wrapper around route content — без него React 19 + Next 16
                    падает с NotFoundError(removeChild) на навигации, когда на body
                    есть siblings, добавленные не-React кодом (Lenis, GSAP-overlay,
                    скрипты Turnstile, расширения браузера). См. facebook/react#17256
                    и vercel/next.js#58055. */}
                <div id="page-root">{children}</div>
                {/* Persistent across navigations — keeps the scribble timeline + global
                    anchor-click handler alive instead of remounting per route. */}
                <TransitionScribble />
                <CookieConsentBanner />
                <YandexMetrica />
                <OrganizationJsonLd />
                <WebSiteJsonLd />
            </body>
        </html>
    );
}
