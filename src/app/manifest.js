// Web App Manifest — enables "Add to Home Screen" on mobile.
// Standalone display + brand colours for splash / address bar.
export default function manifest() {
    return {
        name: 'Воронцова Консалтинг — школа бизнес-наставничества',
        short_name: 'Воронцова Консалтинг',
        description:
            'Курсы, менторинг и закрытый клуб для женщин, которые запускают и масштабируют свой бизнес.',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#CF205D',
        lang: 'ru',
        orientation: 'portrait',
        icons: [
            {
                src: '/web-app-manifest-192x192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'maskable',
            },
            {
                src: '/web-app-manifest-512x512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
            },
        ],
        categories: ['education', 'business'],
    };
}
