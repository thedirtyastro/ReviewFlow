// Resend email integration + delivery logging.
import { prisma } from "./db";

type FeedbackEmailData = {
  businessId: string;
  businessName: string;
  feedbackId: string;
  rating: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  comment: string | null;
  category: string | null;
  createdAt: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stars(rating: number): string {
  return "★".repeat(rating) + "☆".repeat(Math.max(0, 5 - rating));
}

async function logEmail(entry: {
  businessId: string;
  feedbackId: string | null;
  to: string;
  subject: string;
  status: "sent" | "failed" | "skipped";
  error?: string | null;
}): Promise<void> {
  try {
    await prisma.emailLog.create({
      data: {
        businessId: entry.businessId,
        feedbackId: entry.feedbackId,
        toEmail: entry.to,
        subject: entry.subject,
        provider: "resend",
        status: entry.status,
        error: entry.error ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to write email log", err);
  }
}

async function sendViaResend(
  to: string,
  subject: string,
  html: string,
): Promise<{ status: "sent" | "failed" | "skipped"; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { status: "skipped", error: "RESEND_API_KEY not set" };
  const from = process.env.RESEND_FROM || "ReviewFlow AI <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { status: "failed", error: `Resend ${res.status}: ${body.slice(0, 300)}` };
    }
    return { status: "sent" };
  } catch (err) {
    return { status: "failed", error: err instanceof Error ? err.message : String(err) };
  }
}

const shell = (inner: string) => `
  <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#f6f8fa;padding:28px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e8ee;border-radius:18px;overflow:hidden;">
      <div style="background:#1a73e8;padding:20px 26px;color:#fff;font-weight:800;font-size:18px;">ReviewFlow AI</div>
      <div style="padding:26px;color:#1f2733;font-size:15px;line-height:1.6;">${inner}</div>
      <div style="padding:16px 26px;border-top:1px solid #e4e8ee;color:#8b929c;font-size:12px;">
        Sent by your ReviewFlow AI feedback page.
      </div>
    </div>
  </div>`;

const row = (label: string, value: string) => `
  <tr>
    <td style="padding:8px 0;color:#5f6672;width:130px;vertical-align:top;">${label}</td>
    <td style="padding:8px 0;color:#1f2733;font-weight:600;">${value}</td>
  </tr>`;

export async function sendFeedbackNotification(data: FeedbackEmailData): Promise<void> {
  const business = await prisma.business.findUnique({
    where: { id: data.businessId },
    select: { contactEmail: true },
  });
  const contact = business?.contactEmail;
  if (!contact) {
    await logEmail({
      businessId: data.businessId,
      feedbackId: data.feedbackId,
      to: "(none)",
      subject: "New Customer Feedback",
      status: "skipped",
      error: "No owner contact email configured",
    });
    return;
  }
  const subject = `New Customer Feedback - ${data.rating} Star${data.rating === 1 ? "" : "s"}`;
  const html = shell(`
    <p style="margin:0 0 14px;">You received new private feedback at <strong>${escapeHtml(data.businessName)}</strong>.</p>
    <div style="font-size:22px;color:#f5b301;letter-spacing:2px;margin-bottom:8px;">${stars(data.rating)}</div>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      ${row("Rating", `${data.rating} / 5`)}
      ${data.category ? row("Category", escapeHtml(data.category)) : ""}
      ${row("Name", escapeHtml(data.name || "Not provided"))}
      ${row("Email", escapeHtml(data.email || "Not provided"))}
      ${row("Phone", escapeHtml(data.phone || "Not provided"))}
      ${row("Comments", escapeHtml(data.comment || "Not provided"))}
      ${row("Submitted", escapeHtml(data.createdAt))}
    </table>`);

  const result = await sendViaResend(contact, subject, html);
  await logEmail({
    businessId: data.businessId,
    feedbackId: data.feedbackId,
    to: contact,
    subject,
    status: result.status,
    error: result.error,
  });
}

export async function sendCustomerAcknowledgement(data: FeedbackEmailData): Promise<void> {
  if (!data.email) return;
  const subject = `Thank you for your feedback from ${data.businessName}`;
  const html = shell(`
    <p style="margin:0 0 12px;">Hi ${escapeHtml(data.name || "there")},</p>
    <p style="margin:0 0 12px;">Thank you for taking a moment to share your experience with
      <strong>${escapeHtml(data.businessName)}</strong>. Your feedback goes straight to our team
      and helps us improve.</p>
    <p style="margin:0 0 12px;">We read every message and will follow up if needed.</p>
    <p style="margin:0;color:#5f6672;">Warm regards,<br/>The ${escapeHtml(data.businessName)} team</p>`);
  const result = await sendViaResend(data.email, subject, html);
  await logEmail({
    businessId: data.businessId,
    feedbackId: data.feedbackId,
    to: data.email,
    subject,
    status: result.status,
    error: result.error,
  });
}
