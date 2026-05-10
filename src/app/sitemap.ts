import type { MetadataRoute } from "next";

import { prisma } from "@/lib/db";

// Force dynamic — needs live DB at request time, not build time.
export const dynamic = "force-dynamic";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://vorontsova-consulting.ru").replace(/\/$/, "");
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/courses`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/club`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/contacts`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${base}/booking`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/legal/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/cookies`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/sign-in`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/sign-up`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  let courses: { slug: string; updatedAt: Date }[] = [];
  try {
    courses = await prisma.course.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
    });
  } catch {
    // Build-time placeholder DB unreachable — return static entries only.
  }
  const courseEntries: MetadataRoute.Sitemap = courses.map((c) => ({
    url: `${base}/courses/${c.slug}`,
    lastModified: c.updatedAt,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  // Hardcoded lead magnets (see src/app/lead/[slug]/page.jsx).
  const leadEntries: MetadataRoute.Sitemap = ["checklist-launch", "brand-canvas"].map((slug) => ({
    url: `${base}/lead/${slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticEntries, ...courseEntries, ...leadEntries];
}
