// Tiny server-component shim for JSON-LD scripts. Each schema component renders
// a single <script type="application/ld+json"> via dangerouslySetInnerHTML on
// the server — zero client JS, no hydration cost.
//
// Schema types we use: Organization (site-wide), Course (course detail page),
// BreadcrumbList (nested pages), WebSite (search action — optional).

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://vorontsova-consulting.ru";

function asAbs(path) {
    if (!path) return undefined;
    if (path.startsWith("http")) return path;
    return `${SITE_URL.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

function script(data) {
    // JSON.stringify keeps it safe — no untrusted input is interpolated.
    const json = JSON.stringify(data).replace(/</g, "\\u003c");
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

// Organization — render once in RootLayout. Maps to the school as a legal entity.
export function OrganizationJsonLd() {
    const data = {
        "@context": "https://schema.org",
        "@type": "EducationalOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: "Воронцова Консалтинг",
        legalName: "ИП Воронцова Мария Сергеевна",
        url: SITE_URL,
        logo: asAbs("/logos/header.png"),
        image: asAbs("/opengraph-image"),
        description:
            "Школа бизнес-наставничества для женщин: курсы, менторинг, закрытый клуб выпускниц.",
        address: {
            "@type": "PostalAddress",
            addressLocality: "Владивосток",
            addressRegion: "Приморский край",
            addressCountry: "RU",
        },
        sameAs: [
            "https://t.me/vorontsovadvij",
            "https://instagram.com/vorontsova.consulting",
        ],
        contactPoint: {
            "@type": "ContactPoint",
            email: "hello@vorontsova-consulting.ru",
            contactType: "customer support",
            availableLanguage: ["Russian"],
        },
    };
    return script(data);
}

// Course — on /courses/[slug]. Maps to a single course offering.
export function CourseJsonLd({ course }) {
    const data = {
        "@context": "https://schema.org",
        "@type": "Course",
        name: course.title,
        description: course.summary,
        provider: { "@id": `${SITE_URL}/#organization` },
        inLanguage: "ru",
        url: `${SITE_URL}/courses/${course.slug}`,
        offers: {
            "@type": "Offer",
            price: course.priceRub,
            priceCurrency: "RUB",
            availability: "https://schema.org/InStock",
            url: `${SITE_URL}/checkout/${course.slug}`,
        },
        hasCourseInstance: {
            "@type": "CourseInstance",
            courseMode: "Online",
            inLanguage: "ru",
        },
    };
    return script(data);
}

// BreadcrumbList — nested pages. items: [{name, url}].
export function BreadcrumbsJsonLd({ items }) {
    const data = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((it, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: it.name,
            item: asAbs(it.url),
        })),
    };
    return script(data);
}

// WebSite + sitelinks search box — render once in RootLayout, alongside Organization.
export function WebSiteJsonLd() {
    const data = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Воронцова Консалтинг",
        inLanguage: "ru",
        publisher: { "@id": `${SITE_URL}/#organization` },
    };
    return script(data);
}
