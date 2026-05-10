// «Мы работаем с лидерами» — partner / press logos shown in the bottom marquee.
// Tile background colors picked to harmonise with the dominant tone of each
// logo, while alternating across the brand palette so neighbours don't clash.
export const brands = [
    {
        name: "Национальный центр Россия",
        src: "/press-logos/nczrussia.jpg",
        tone: "pink-deep", // pink magenta backdrop in the logo
    },
    {
        name: "Индустрия Пром",
        src: "/press-logos/industria-prom.jpg",
        tone: "cyan-light", // sky-blue background
    },
    {
        name: "Дальневосточный завод «Звезда»",
        src: "/press-logos/zvezda.jpg",
        tone: "blue", // navy + red star
    },
    {
        name: "Эгида-Прим",
        src: "/press-logos/egida-prim.jpg",
        tone: "blue-deep", // deep navy
    },
    {
        name: "VLPACIFIC",
        src: "/press-logos/vlpacific.jpg",
        tone: "pink-soft", // soft pink card
    },
    {
        name: "Off Magazine",
        src: "/press-logos/off-magazine.jpg",
        tone: "cyan", // bright sky-blue
    },
];

// Tone → CSS background. Stays inside the 3 brand gradients + soft variants.
const TONE_BG = {
    "pink-deep": "var(--brand-pink-solid)",
    "pink-soft": "var(--color-pink)",
    "blue": "var(--brand-blue-solid)",
    "blue-deep": "var(--color-green)", // brand-blue-deep alias in base.css
    "cyan": "var(--brand-cyan-solid)",
    "cyan-light": "var(--brand-cyan-light)",
};

// Kept for back-compat with `assignColorsNoAdjacent` in Marquee.jsx.
export const colors = [
    TONE_BG["pink-deep"],
    TONE_BG["cyan-light"],
    TONE_BG["blue"],
    TONE_BG["pink-soft"],
    TONE_BG["cyan"],
    TONE_BG["blue-deep"],
];

export function brandTileBg(brand, fallback) {
    return TONE_BG[brand.tone] ?? fallback;
}
