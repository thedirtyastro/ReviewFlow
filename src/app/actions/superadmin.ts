"use server";

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { clearSession, issueSession, requireSuperAdmin } from "@/lib/auth";
import type { BusinessListItem, BusinessStatus } from "@/lib/types";

// ============== Auth ==============

export async function loginSuperAdmin(data: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; error?: string }> {
  const email = data.email.toLowerCase().trim();
  const user = await prisma.adminUser.findUnique({ where: { email } });
  if (!user || user.role !== "SUPER_ADMIN") {
    return { ok: false, error: "Invalid email or password." };
  }

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) return { ok: false, error: "Invalid email or password." };

  await prisma.adminUser.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await issueSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: "SUPER_ADMIN",
    businessId: null,
  });

  return { ok: true };
}

export async function logoutSuperAdmin(): Promise<{ ok: boolean }> {
  await clearSession();
  return { ok: true };
}

// ============== Company Management ==============

export async function createBusiness(data: {
  name: string;
  slug: string;
  adminEmail: string;
}): Promise<{ ok: boolean; error?: string; businessId?: string }> {
  const session = await requireSuperAdmin();

  const slug = data.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, "");
  if (!slug || slug.length < 2) {
    return { ok: false, error: "Slug must be at least 2 characters." };
  }

  // Check slug uniqueness
  const existingBiz = await prisma.business.findUnique({ where: { slug } });
  if (existingBiz) return { ok: false, error: "This slug is already taken." };

  // Check email uniqueness
  const adminEmail = data.adminEmail.toLowerCase().trim();
  const existingUser = await prisma.adminUser.findUnique({ where: { email: adminEmail } });
  if (existingUser) return { ok: false, error: "This email is already registered." };

  // Generate invite token
  const inviteToken = crypto.randomBytes(32).toString("hex");
  const inviteTokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  // Create business
  const business = await prisma.business.create({
    data: {
      slug,
      name: data.name.trim(),
      status: "TRIAL",
      createdBySuperAdminId: session.id,
    },
  });

  // Create default categories
  const defaultCategories = [
    { name: "Staff", slug: "staff" },
    { name: "Food", slug: "food" },
    { name: "Cleanliness", slug: "cleanliness" },
    { name: "Delivery", slug: "delivery" },
    { name: "Price", slug: "price" },
    { name: "Other", slug: "other" },
  ];

  for (let i = 0; i < defaultCategories.length; i++) {
    await prisma.category.create({
      data: {
        businessId: business.id,
        name: defaultCategories[i].name,
        slug: defaultCategories[i].slug,
        sortOrder: i,
      },
    });
  }

  // Create admin user with invite token (temporary password — must reset)
  const tempPassword = crypto.randomBytes(16).toString("hex");
  const hash = await bcrypt.hash(tempPassword, 12);

  await prisma.adminUser.create({
    data: {
      businessId: business.id,
      email: adminEmail,
      name: null,
      passwordHash: hash,
      role: "BUSINESS_ADMIN",
      mustResetPassword: true,
      inviteToken,
      inviteTokenExpiresAt,
    },
  });

  // Send welcome email (if Resend is configured)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const setPasswordUrl = `${appUrl}/admin/set-password?token=${inviteToken}`;

  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const from = process.env.RESEND_FROM || "ReviewFlow AI <onboarding@resend.dev>";
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: adminEmail,
          subject: `Welcome to ReviewFlow AI — Set up your account for ${data.name}`,
          html: `
            <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#f6f8fa;padding:28px;">
              <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e4e8ee;border-radius:18px;overflow:hidden;">
                <div style="background:#1a73e8;padding:20px 26px;color:#fff;font-weight:800;font-size:18px;">ReviewFlow AI</div>
                <div style="padding:26px;color:#1f2733;font-size:15px;line-height:1.6;">
                  <p>Hi,</p>
                  <p>Your business <strong>${data.name}</strong> has been set up on ReviewFlow AI.</p>
                  <p>Click below to set your password and access your dashboard:</p>
                  <p><a href="${setPasswordUrl}" style="display:inline-block;background:#1a73e8;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Set Your Password</a></p>
                  <p style="color:#5f6672;font-size:13px;">This link expires in 7 days.</p>
                </div>
              </div>
            </div>
          `,
        }),
      });
    } catch (err) {
      console.error("Failed to send invite email", err);
    }
  } else {
    console.log(`[No RESEND_API_KEY] Invite link for ${adminEmail}: ${setPasswordUrl}`);
  }

  return { ok: true, businessId: business.id };
}

export async function checkSlugAvailability(slug: string): Promise<{ available: boolean }> {
  await requireSuperAdmin();
  const cleaned = slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, "");
  if (!cleaned || cleaned.length < 2) return { available: false };
  const existing = await prisma.business.findUnique({ where: { slug: cleaned } });
  return { available: !existing };
}

export async function listBusinesses(filters?: {
  search?: string;
  status?: BusinessStatus;
  page?: number;
  pageSize?: number;
}): Promise<{
  items: BusinessListItem[];
  total: number;
  page: number;
  pageSize: number;
}> {
  await requireSuperAdmin();

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 20;
  const where: Record<string, unknown> = {};

  if (filters?.status) where.status = filters.status;
  if (filters?.search?.trim()) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { slug: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  const [total, businesses] = await Promise.all([
    prisma.business.count({ where }),
    prisma.business.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        adminUsers: {
          where: { role: "BUSINESS_ADMIN" },
          select: { email: true },
          take: 1,
        },
        _count: { select: { feedback: true } },
      },
    }),
  ]);

  // Get average ratings
  const businessIds = businesses.map((b) => b.id);
  const avgRatings = await prisma.feedback.groupBy({
    by: ["businessId"],
    where: { businessId: { in: businessIds } },
    _avg: { rating: true },
  });
  const avgMap = new Map(avgRatings.map((r) => [r.businessId, r._avg.rating ?? 0]));

  const items: BusinessListItem[] = businesses.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: b.name,
    status: b.status as BusinessStatus,
    adminEmail: b.adminUsers[0]?.email ?? null,
    feedbackCount: b._count.feedback,
    averageRating: Number((avgMap.get(b.id) ?? 0).toFixed(2)),
    createdAt: b.createdAt.toISOString(),
  }));

  return { items, total, page, pageSize };
}

export async function getBusinessDetail(businessId: string): Promise<{
  id: string;
  slug: string;
  name: string;
  status: BusinessStatus;
  adminEmail: string | null;
  feedbackCount: number;
  averageRating: number;
  createdAt: string;
  address: string | null;
  phone: string | null;
  contactEmail: string | null;
  websiteUrl: string | null;
  inviteToken: string | null;
} | null> {
  await requireSuperAdmin();

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: {
      adminUsers: {
        where: { role: "BUSINESS_ADMIN" },
        select: { email: true, inviteToken: true },
        take: 1,
      },
      _count: { select: { feedback: true } },
    },
  });

  if (!business) return null;

  const avgResult = await prisma.feedback.aggregate({
    where: { businessId },
    _avg: { rating: true },
  });

  return {
    id: business.id,
    slug: business.slug,
    name: business.name,
    status: business.status as BusinessStatus,
    adminEmail: business.adminUsers[0]?.email ?? null,
    feedbackCount: business._count.feedback,
    averageRating: Number((avgResult._avg.rating ?? 0).toFixed(2)),
    createdAt: business.createdAt.toISOString(),
    address: business.address,
    phone: business.phone,
    contactEmail: business.contactEmail,
    websiteUrl: business.websiteUrl,
    inviteToken: business.adminUsers[0]?.inviteToken ?? null,
  };
}

export async function updateBusinessStatus(
  businessId: string,
  status: BusinessStatus,
): Promise<{ ok: boolean; error?: string }> {
  await requireSuperAdmin();

  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) return { ok: false, error: "Business not found." };

  await prisma.business.update({
    where: { id: businessId },
    data: { status },
  });

  return { ok: true };
}

export async function resendInvite(businessId: string): Promise<{ ok: boolean; error?: string; inviteUrl?: string }> {
  await requireSuperAdmin();

  const admin = await prisma.adminUser.findFirst({
    where: { businessId, role: "BUSINESS_ADMIN" },
  });
  if (!admin) return { ok: false, error: "No admin user found for this business." };

  const inviteToken = crypto.randomBytes(32).toString("hex");
  const inviteTokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { inviteToken, inviteTokenExpiresAt, mustResetPassword: true },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const setPasswordUrl = `${appUrl}/admin/set-password?token=${inviteToken}`;

  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const from = process.env.RESEND_FROM || "ReviewFlow AI <onboarding@resend.dev>";
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: admin.email,
          subject: "Reset your ReviewFlow AI password",
          html: `
            <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#f6f8fa;padding:28px;">
              <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e4e8ee;border-radius:18px;overflow:hidden;">
                <div style="background:#1a73e8;padding:20px 26px;color:#fff;font-weight:800;font-size:18px;">ReviewFlow AI</div>
                <div style="padding:26px;color:#1f2733;font-size:15px;line-height:1.6;">
                  <p>Click below to set a new password for your account:</p>
                  <p><a href="${setPasswordUrl}" style="display:inline-block;background:#1a73e8;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Set Password</a></p>
                  <p style="color:#5f6672;font-size:13px;">This link expires in 7 days.</p>
                </div>
              </div>
            </div>
          `,
        }),
      });
    } catch (err) {
      console.error("Failed to send invite email", err);
    }
  }

  return { ok: true, inviteUrl: setPasswordUrl };
}
