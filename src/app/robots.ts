import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://vorontsova-consulting.ru").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        // Marketing surface is open. Everything authenticated/private is closed.
        allow: ["/"],
        disallow: [
          "/admin",
          "/admin/*",
          "/api",
          "/api/*",
          "/account",
          "/account/*",
          "/learn",
          "/learn/*",
          "/club/[id]",
          "/club/new-thread",
          "/curator",
          "/curator/*",
          "/booking/*", // detail pages with stale slot IDs serve no SEO value
          "/checkout",
          "/checkout/*",
          "/sign-in",
          "/sign-up",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
