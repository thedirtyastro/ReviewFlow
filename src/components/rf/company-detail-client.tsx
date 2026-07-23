"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateBusinessStatus, resendInvite } from "@/app/actions/superadmin";
import type { BusinessStatus } from "@/lib/types";
import { PrimaryButton } from "./buttons";
import { formatDateTime } from "@/lib/utils";

type BusinessDetail = {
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
};

export function CompanyDetailClient({ business }: { business: BusinessDetail }) {
  const router = useRouter();
  const [status, setStatus] = useState<BusinessStatus>(business.status);
  const [saving, setSaving] = useState(false);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  async function handleStatusChange(newStatus: BusinessStatus) {
    setSaving(true);
    await updateBusinessStatus(business.id, newStatus);
    setStatus(newStatus);
    setSaving(false);
    router.refresh();
  }

  async function handleResendInvite() {
    const result = await resendInvite(business.id);
    if (result.ok && result.inviteUrl) {
      setInviteUrl(result.inviteUrl);
    }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <div className="min-h-dvh" style={{ background: "var(--rf-canvas)" }}>
      <header
        className="sticky top-0 z-30 border-b px-4 py-3"
        style={{ background: "var(--rf-surface)", borderColor: "var(--rf-line)" }}
      >
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <Link
            href="/super-admin"
            className="text-sm font-semibold"
            style={{ color: "var(--rf-primary)" }}
          >
            ← Back
          </Link>
          <span className="text-sm font-bold" style={{ color: "var(--rf-ink)" }}>
            {business.name}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 space-y-5">
        {/* Info Card */}
        <div
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h2 className="text-lg font-extrabold" style={{ color: "var(--rf-ink)" }}>
            {business.name}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <InfoRow label="Slug" value={`/b/${business.slug}`} />
            <InfoRow label="Status" value={status} />
            <InfoRow label="Admin email" value={business.adminEmail ?? "—"} />
            <InfoRow label="Feedback count" value={String(business.feedbackCount)} />
            <InfoRow label="Avg rating" value={business.averageRating > 0 ? business.averageRating.toFixed(1) : "—"} />
            <InfoRow label="Created" value={formatDateTime(business.createdAt)} />
            <InfoRow label="Address" value={business.address ?? "—"} />
            <InfoRow label="Phone" value={business.phone ?? "—"} />
          </div>
        </div>

        {/* Status Controls */}
        <div
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h3 className="text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Status Control
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["TRIAL", "ACTIVE", "SUSPENDED", "CANCELLED"] as BusinessStatus[]).map((s) => (
              <button
                key={s}
                disabled={saving || s === status}
                onClick={() => handleStatusChange(s)}
                className="rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors disabled:opacity-40"
                style={
                  s === status
                    ? { borderColor: "var(--rf-primary)", background: "var(--rf-primary)", color: "#fff" }
                    : { borderColor: "var(--rf-line)", background: "var(--rf-surface)", color: "var(--rf-ink-soft)" }
                }
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h3 className="text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Actions
          </h3>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              onClick={handleResendInvite}
              className="rounded-full border px-4 py-2 text-[13px] font-semibold"
              style={{ borderColor: "var(--rf-line)", color: "var(--rf-ink-soft)" }}
            >
              Resend Invite / Force Password Reset
            </button>
            <a
              href={`/b/${business.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border px-4 py-2 text-[13px] font-semibold"
              style={{ borderColor: "var(--rf-line)", color: "var(--rf-primary)" }}
            >
              Preview Public Page ↗
            </a>
          </div>
          {inviteUrl && (
            <div className="mt-3 rounded-xl px-3 py-2 text-[12px] break-all" style={{ background: "var(--rf-surface-2)", color: "var(--rf-muted)" }}>
              Invite link: {inviteUrl}
            </div>
          )}
          {business.inviteToken && !inviteUrl && (
            <p className="mt-2 text-[12px]" style={{ color: "var(--rf-muted)" }}>
              Admin has a pending invite (password not yet set).
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-[12px] font-semibold" style={{ color: "var(--rf-muted)" }}>
        {label}
      </span>
      <p className="text-sm font-medium" style={{ color: "var(--rf-ink)" }}>
        {value}
      </p>
    </div>
  );
}
