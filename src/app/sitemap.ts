import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  let businesses: { slug: string; updatedAt: Date }[] = [];
  try {
    businesses = await prisma.business.findMany({
      where: { status: "ACTIVE" },
      select: { slug: true, updatedAt: true },
    });
  } catch {
    // Database may not be ready during build
  }

  const entries: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
  ];

  for (const biz of businesses) {
    entries.push(
      { url: `${baseUrl}/b/${biz.slug}`, lastModified: biz.updatedAt, changeFrequency: "weekly", priority: 0.9 },
      { url: `${baseUrl}/b/${biz.slug}/review`, lastModified: biz.updatedAt, changeFrequency: "weekly", priority: 0.8 },
    );
  }

  return entries;
}
