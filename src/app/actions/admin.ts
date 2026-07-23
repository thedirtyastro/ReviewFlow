"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { clearSession, issueSession, requireBusinessAdmin } from "@/lib/auth";
import { tallyTerms } from "@/lib/sentiment";
import type {
  AnalyticsSummary,
  BusinessSettings,
  DashboardStats,
  FeedbackRecord,
  FeedbackStatus,
  Sentiment,
  BusinessHours,
} from "@/lib/types";

// ============== Auth ==============

export async function login(data: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; error?: string; mustResetPassword?: boolean }> {
  const email = data.email.toLowerCase().trim();
  const user = await prisma.adminUser.findUnique({ where: { email } });
  if (!user) return { ok: false, error: "Invalid email or password." };
  if (user.role !== "BUSINESS_ADMIN") return { ok: false, error: "Invalid email or password." };

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) return { ok: false, error: "Invalid email or password." };

  // Check if business is active
  if (user.businessId) {
    const business = await prisma.business.findUnique({
      where: { id: user.businessId },
      select: { status: true },
    });
    if (!business || (business.status !== "TRIAL" && business.status !== "ACTIVE")) {
      return { ok: false, error: "Your account has been suspended. Contact support." };
    }
  }

  await prisma.adminUser.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await issueSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: "BUSINESS_ADMIN",
    businessId: user.businessId,
  });

  if (user.mustResetPassword) {
    return { ok: true, mustResetPassword: true };
  }

  return { ok: true };
}

export async function setPasswordWithInvite(
  token: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!token || password.length < 8) {
    return { ok: false, error: "Invalid token or password too short (min 8 chars)." };
  }

  const user = await prisma.adminUser.findUnique({ where: { inviteToken: token } });
  if (!user) return { ok: false, error: "Invalid or expired invite link." };
  if (user.inviteTokenExpiresAt && user.inviteTokenExpiresAt < new Date()) {
    return { ok: false, error: "Invite link has expired. Contact your admin." };
  }

  const hash = await bcrypt.hash(password, 12);

  await prisma.adminUser.update({
    where: { id: user.id },
    data: {
      passwordHash: hash,
      mustResetPassword: false,
      inviteToken: null,
      inviteTokenExpiresAt: null,
    },
  });

  await issueSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: "BUSINESS_ADMIN",
    businessId: user.businessId,
  });

  return { ok: true };
}

export async function logout(): Promise<{ ok: boolean }> {
  await clearSession();
  return { ok: true };
}

// ============== Dashboard ==============

export async function getDashboard(): Promise<{
  stats: DashboardStats;
  businessName: string;
}> {
  const session = await requireBusinessAdmin();
  const businessId = session.businessId;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [today, week, month, total, unresolved, avgResult] = await Promise.all([
    prisma.feedback.count({ where: { businessId, createdAt: { gte: todayStart } } }),
    prisma.feedback.count({ where: { businessId, createdAt: { gte: weekAgo } } }),
    prisma.feedback.count({ where: { businessId, createdAt: { gte: monthAgo } } }),
    prisma.feedback.count({ where: { businessId } }),
    prisma.feedback.count({ where: { businessId, status: { not: "resolved" } } }),
    prisma.feedback.aggregate({ where: { businessId }, _avg: { rating: true } }),
  ]);

  const distRows = await prisma.feedback.groupBy({
    by: ["rating"],
    where: { businessId },
    _count: true,
  });
  const distMap = new Map(distRows.map((r) => [r.rating, r._count]));
  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: distMap.get(rating) ?? 0,
  }));

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { name: true },
  });

  return {
    stats: {
      today,
      week,
      month,
      total,
      unresolved,
      averageRating: Number((avgResult._avg.rating ?? 0).toFixed(2)),
      ratingDistribution,
    },
    businessName: business?.name ?? "Business",
  };
}

// ============== Feedback ==============

function mapFeedback(row: {
  id: string;
  rating: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  comment: string | null;
  category: string | null;
  sentiment: string | null;
  sentimentScore: number;
  keywords: string | null;
  isSpam: boolean;
  isDuplicate: boolean;
  status: string;
  createdAt: Date;
}): FeedbackRecord {
  let keywords: string[] = [];
  try {
    keywords = row.keywords ? (JSON.parse(row.keywords) as string[]) : [];
  } catch {
    keywords = [];
  }
  return {
    id: row.id,
    rating: row.rating,
    name: row.name,
    email: row.email,
    phone: row.phone,
    comment: row.comment,
    category: row.category,
    sentiment: (row.sentiment as Sentiment | null) ?? null,
    sentimentScore: row.sentimentScore,
    keywords,
    isSpam: row.isSpam,
    isDuplicate: row.isDuplicate,
    status: (row.status as FeedbackStatus) ?? "new",
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listFeedback(filters: {
  search?: string;
  rating?: number;
  status?: "new" | "read" | "resolved";
  category?: string;
  sentiment?: "positive" | "neutral" | "negative";
  page?: number;
  pageSize?: number;
}): Promise<{
  items: FeedbackRecord[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const session = await requireBusinessAdmin();
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;

  const where: Record<string, unknown> = { businessId: session.businessId };
  if (filters.rating) where.rating = filters.rating;
  if (filters.status) where.status = filters.status;
  if (filters.category) where.category = filters.category;
  if (filters.sentiment) where.sentiment = filters.sentiment;
  if (filters.search?.trim()) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { email: { contains: filters.search, mode: "insensitive" } },
      { comment: { contains: filters.search, mode: "insensitive" } },
      { phone: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.feedback.count({ where }),
    prisma.feedback.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(mapFeedback),
    total,
    page,
    pageSize,
  };
}

export async function updateFeedbackStatus(data: {
  id: string;
  status: "new" | "read" | "resolved";
}): Promise<{ ok: boolean }> {
  const session = await requireBusinessAdmin();
  await prisma.feedback.updateMany({
    where: { id: data.id, businessId: session.businessId },
    data: { status: data.status },
  });
  return { ok: true };
}

export async function deleteFeedback(data: { id: string }): Promise<{ ok: boolean }> {
  const session = await requireBusinessAdmin();
  await prisma.feedback.deleteMany({
    where: { id: data.id, businessId: session.businessId },
  });
  return { ok: true };
}

export async function exportFeedbackCsv(): Promise<{ csv: string; count: number }> {
  const session = await requireBusinessAdmin();
  const rows = await prisma.feedback.findMany({
    where: { businessId: session.businessId },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });

  function csvCell(value: unknown): string {
    const s = value === null || value === undefined ? "" : String(value);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  const header = [
    "ID", "Rating", "Name", "Email", "Phone", "Comment",
    "Category", "Sentiment", "Status", "Submitted",
  ];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [r.id, r.rating, r.name, r.email, r.phone, r.comment, r.category, r.sentiment, r.status, r.createdAt.toISOString()]
        .map(csvCell)
        .join(","),
    );
  }
  return { csv: lines.join("\n"), count: rows.length };
}

// ============== Analytics ==============

function lastNDates(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export async function getAnalytics(): Promise<{
  summary: AnalyticsSummary;
  businessName: string;
}> {
  const session = await requireBusinessAdmin();
  const businessId = session.businessId;
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const twoMonthsAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [totalVisitors, googleClicks, ratingSelects, feedbackSubmitted, avgResult] =
    await Promise.all([
      prisma.analyticsEvent.count({ where: { businessId, type: "visit" } }),
      prisma.analyticsEvent.count({ where: { businessId, type: "google_click" } }),
      prisma.analyticsEvent.count({ where: { businessId, type: "rating_select" } }),
      prisma.feedback.count({ where: { businessId } }),
      prisma.feedback.aggregate({ where: { businessId }, _avg: { rating: true } }),
    ]);

  const [curMonth, prevMonth] = await Promise.all([
    prisma.feedback.count({ where: { businessId, createdAt: { gte: monthAgo } } }),
    prisma.feedback.count({
      where: { businessId, createdAt: { gte: twoMonthsAgo, lt: monthAgo } },
    }),
  ]);
  const monthlyGrowth =
    prevMonth === 0
      ? curMonth > 0 ? 100 : 0
      : Number((((curMonth - prevMonth) / prevMonth) * 100).toFixed(1));

  const commentRows = await prisma.feedback.findMany({
    where: { businessId, comment: { not: null } },
    select: { comment: true, sentiment: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const topComplaints = tallyTerms(commentRows, "negative", 8);
  const topPositiveKeywords = tallyTerms(commentRows, "positive", 8);

  const distRows = await prisma.feedback.groupBy({
    by: ["rating"],
    where: { businessId },
    _count: true,
  });
  const distMap = new Map(distRows.map((r) => [r.rating, r._count]));
  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: distMap.get(rating) ?? 0,
  }));

  const catRows = await prisma.feedback.groupBy({
    by: ["category"],
    where: { businessId },
    _count: true,
    orderBy: { _count: { category: "desc" } },
  });
  const categoryBreakdown = catRows.map((r) => ({
    category: r.category || "Uncategorized",
    count: r._count,
  }));

  const days = lastNDates(14);
  const [feedbackTrend, visitTrend, clickTrend] = await Promise.all([
    prisma.feedback.findMany({
      where: { businessId, createdAt: { gte: twoWeeksAgo } },
      select: { createdAt: true },
    }),
    prisma.analyticsEvent.findMany({
      where: { businessId, type: "visit", createdAt: { gte: twoWeeksAgo } },
      select: { createdAt: true },
    }),
    prisma.analyticsEvent.findMany({
      where: { businessId, type: "google_click", createdAt: { gte: twoWeeksAgo } },
      select: { createdAt: true },
    }),
  ]);

  const countByDay = (items: { createdAt: Date }[]) => {
    const map = new Map<string, number>();
    for (const item of items) {
      const d = item.createdAt.toISOString().slice(0, 10);
      map.set(d, (map.get(d) ?? 0) + 1);
    }
    return map;
  };

  const fbMap = countByDay(feedbackTrend);
  const visitMap = countByDay(visitTrend);
  const clickMap = countByDay(clickTrend);

  const trend = days.map((date) => ({
    date,
    feedback: fbMap.get(date) ?? 0,
    visitors: visitMap.get(date) ?? 0,
    googleClicks: clickMap.get(date) ?? 0,
  }));

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { name: true },
  });

  return {
    summary: {
      totalVisitors,
      feedbackSubmitted,
      googleClicks,
      ratingSelects,
      averageRating: Number((avgResult._avg.rating ?? 0).toFixed(2)),
      conversionRate:
        totalVisitors === 0
          ? 0
          : Number(((googleClicks / totalVisitors) * 100).toFixed(1)),
      monthlyGrowth,
      topComplaints,
      topPositiveKeywords,
      trend,
      ratingDistribution,
      categoryBreakdown,
    },
    businessName: business?.name ?? "Business",
  };
}

// ============== Settings ==============

function parseHours(raw: string | null): BusinessHours[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getSettings(): Promise<BusinessSettings> {
  const session = await requireBusinessAdmin();
  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    include: { categories: { orderBy: { sortOrder: "asc" } } },
  });
  if (!business) throw new Error("No business configured.");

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
    googlePlaceId: business.googlePlaceId,
  };
}

export async function updateSettings(data: {
  name: string;
  tagline?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  address?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  websiteUrl?: string | null;
  googleReviewUrl?: string | null;
  googlePlaceId?: string | null;
  contactEmail?: string | null;
  brandPrimary: string;
  brandAccent: string;
  googleRating: number;
  googleReviewsCount: number;
  positiveThreshold: number;
  hours: BusinessHours[];
  gaMeasurementId?: string | null;
  metaPixelId?: string | null;
  clarityId?: string | null;
}): Promise<{ ok: boolean }> {
  const session = await requireBusinessAdmin();

  await prisma.business.update({
    where: { id: session.businessId },
    data: {
      name: data.name,
      tagline: data.tagline ?? null,
      logoUrl: data.logoUrl ?? null,
      coverUrl: data.coverUrl ?? null,
      address: data.address ?? null,
      phone: data.phone ?? null,
      whatsapp: data.whatsapp ?? null,
      websiteUrl: data.websiteUrl ?? null,
      googleReviewUrl: data.googleReviewUrl ?? null,
      googlePlaceId: data.googlePlaceId ?? null,
      contactEmail: data.contactEmail ?? null,
      brandPrimary: data.brandPrimary,
      brandAccent: data.brandAccent,
      googleRating: data.googleRating,
      googleReviewsCount: data.googleReviewsCount,
      positiveThreshold: data.positiveThreshold,
      hoursJson: JSON.stringify(data.hours ?? []),
      gaMeasurementId: data.gaMeasurementId ?? null,
      metaPixelId: data.metaPixelId ?? null,
      clarityId: data.clarityId ?? null,
    },
  });

  return { ok: true };
}

export async function changeOwnCredentials(data: {
  currentPassword: string;
  newEmail?: string;
  newPassword?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireBusinessAdmin();
  const user = await prisma.adminUser.findUnique({ where: { id: session.id } });
  if (!user) return { ok: false, error: "User not found." };

  const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
  if (!valid) return { ok: false, error: "Current password is incorrect." };

  const updates: Record<string, unknown> = {};

  if (data.newEmail && data.newEmail.toLowerCase() !== user.email) {
    const existing = await prisma.adminUser.findUnique({
      where: { email: data.newEmail.toLowerCase() },
    });
    if (existing) return { ok: false, error: "Email already in use." };
    updates.email = data.newEmail.toLowerCase();
  }

  if (data.newPassword && data.newPassword.length >= 8) {
    updates.passwordHash = await bcrypt.hash(data.newPassword, 12);
  }

  if (Object.keys(updates).length > 0) {
    await prisma.adminUser.update({ where: { id: session.id }, data: updates });
  }

  return { ok: true };
}
