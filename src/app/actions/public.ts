"use server";

import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { sendCustomerAcknowledgement, sendFeedbackNotification } from "@/lib/email";
import { analyzeText, detectSpam, normalizeComment } from "@/lib/sentiment";
import type { PublicBusiness, BusinessHours } from "@/lib/types";
import crypto from "crypto";

function parseHours(raw: string | null): BusinessHours[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function hashIp(ip: string): Promise<string> {
  const secret = process.env.JWT_SECRET || "reviewflow-ai-dev-secret";
  return crypto.createHash("sha256").update(`${secret}:${ip}`).digest("hex").slice(0, 32);
}

async function getClientIpHash(): Promise<string> {
  const headersList = await headers();
  const ip = headersList.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return hashIp(ip);
}

function mapBusiness(business: {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  websiteUrl: string | null;
  googleReviewUrl: string | null;
  contactEmail: string | null;
  hoursJson: string | null;
  brandPrimary: string;
  brandAccent: string;
  googleRating: number;
  googleReviewsCount: number;
  positiveThreshold: number;
  gaMeasurementId: string | null;
  metaPixelId: string | null;
  clarityId: string | null;
  categories: { name: string; slug: string }[];
}): PublicBusiness {
  return {
    id: business.id,
    slug: business.slug,
    name: business.name,
    tagline: business.tagline,
    logoUrl: business.logoUrl,
    coverUrl: business.coverUrl,
    address: business.address,
    phone: business.phone,
    whatsapp: business.whatsapp,
    websiteUrl: business.websiteUrl,
    googleReviewUrl: business.googleReviewUrl,
    contactEmail: business.contactEmail,
    hours: parseHours(business.hoursJson),
    brandPrimary: business.brandPrimary,
    brandAccent: business.brandAccent,
    googleRating: business.googleRating,
    googleReviewsCount: business.googleReviewsCount,
    positiveThreshold: business.positiveThreshold,
    categories: business.categories.map((c) => ({ name: c.name, slug: c.slug })),
    gaMeasurementId: business.gaMeasurementId,
    metaPixelId: business.metaPixelId,
    clarityId: business.clarityId,
  };
}

/** Get business by slug — returns null if not found or not active */
export async function getBusinessBySlug(slug: string): Promise<PublicBusiness | null> {
  const business = await prisma.business.findUnique({
    where: { slug },
    include: {
      categories: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!business) return null;
  if (business.status !== "TRIAL" && business.status !== "ACTIVE") return null;

  return mapBusiness(business);
}

/** Legacy: get first business (for backward compat / root redirect) */
export async function getBusiness(): Promise<PublicBusiness> {
  const business = await prisma.business.findFirst({
    where: { status: { in: ["TRIAL", "ACTIVE"] } },
    orderBy: { createdAt: "asc" },
    include: {
      categories: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!business) throw new Error("No business configured.");
  return mapBusiness(business);
}

export async function trackEvent(
  slug: string,
  data: {
    type: "visit" | "rating_select" | "google_click";
    rating?: number;
    sessionId?: string;
    path?: string;
  },
): Promise<{ ok: boolean }> {
  const business = await prisma.business.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });
  if (!business || (business.status !== "TRIAL" && business.status !== "ACTIVE")) {
    return { ok: false };
  }

  const ipHash = await getClientIpHash();

  await prisma.analyticsEvent.create({
    data: {
      businessId: business.id,
      type: data.type,
      rating: data.rating ?? null,
      sessionId: data.sessionId ?? null,
      path: data.path ?? null,
      ipHash,
    },
  });

  return { ok: true };
}

export async function submitFeedback(
  slug: string,
  data: {
    rating: number;
    name?: string;
    email?: string;
    phone?: string;
    comment?: string;
    category?: string;
    sessionId?: string;
  },
): Promise<{ ok: boolean; error?: string; id?: string }> {
  const business = await prisma.business.findUnique({
    where: { slug },
    select: { id: true, name: true, status: true },
  });
  if (!business || (business.status !== "TRIAL" && business.status !== "ACTIVE")) {
    return { ok: false, error: "Business not found." };
  }

  const ipHash = await getClientIpHash();
  const headersList = await headers();
  const userAgent = (headersList.get("user-agent") || "").slice(0, 300);

  // Rate limit: max 6 submissions per IP per 10 minutes, scoped per business
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const recentCount = await prisma.feedback.count({
    where: {
      businessId: business.id,
      ipHash,
      createdAt: { gte: tenMinutesAgo },
    },
  });
  if (recentCount >= 6) {
    return { ok: false, error: "Too many submissions. Please try again shortly." };
  }

  const comment = (data.comment || "").trim();
  const name = (data.name || "").trim() || null;
  const email = (data.email || "").trim() || null;
  const phone = (data.phone || "").trim() || null;
  const category = (data.category || "").trim() || null;

  // Spam + duplicate detection
  const isSpam = detectSpam({ comment, name, email });
  let isDuplicate = false;
  const normalized = normalizeComment(comment);
  if (normalized.length > 8) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const dupeRows = await prisma.feedback.findMany({
      where: {
        businessId: business.id,
        ipHash,
        createdAt: { gte: oneDayAgo },
      },
      select: { comment: true },
      take: 20,
    });
    isDuplicate = dupeRows.some((r) => normalizeComment(r.comment) === normalized);
  }

  const analysis = analyzeText(comment, data.rating);

  const feedback = await prisma.feedback.create({
    data: {
      businessId: business.id,
      rating: data.rating,
      name,
      email,
      phone,
      comment: comment || null,
      category,
      sentiment: analysis.sentiment,
      sentimentScore: analysis.score,
      keywords: JSON.stringify(analysis.keywords),
      isSpam,
      isDuplicate,
      status: "new",
      ipHash,
      userAgent,
    },
  });

  // Track the submission as an analytics event
  await prisma.analyticsEvent.create({
    data: {
      businessId: business.id,
      type: "feedback_submit",
      rating: data.rating,
      sessionId: data.sessionId ?? null,
      ipHash,
    },
  });

  // Notify + auto-acknowledge
  if (!isSpam) {
    const emailData = {
      businessId: business.id,
      businessName: business.name,
      feedbackId: feedback.id,
      rating: data.rating,
      name,
      email,
      phone,
      comment: comment || null,
      category,
      createdAt: feedback.createdAt.toISOString(),
    };
    try {
      await sendFeedbackNotification(emailData);
      await sendCustomerAcknowledgement(emailData);
    } catch (err) {
      console.error("Email notification failed", err);
    }
  }

  return { ok: true, id: feedback.id };
}
