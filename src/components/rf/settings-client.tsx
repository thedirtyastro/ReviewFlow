"use client";

import { useState } from "react";
import { updateSettings } from "@/app/actions/admin";
import type { BusinessSettings } from "@/lib/types";
import { AdminShell } from "./admin-shell";
import { PrimaryButton } from "./buttons";

export function SettingsClient({
  settings,
  user,
}: {
  settings: BusinessSettings;
  user: { email: string; name: string | null; role: string };
}) {
  const [form, setForm] = useState({
    name: settings.name,
    tagline: settings.tagline ?? "",
    address: settings.address ?? "",
    phone: settings.phone ?? "",
    websiteUrl: settings.websiteUrl ?? "",
    googleReviewUrl: settings.googleReviewUrl ?? "",
    googlePlaceId: settings.googlePlaceId ?? "",
    contactEmail: settings.contactEmail ?? "",
    brandPrimary: settings.brandPrimary,
    brandAccent: settings.brandAccent,
    googleRating: settings.googleRating,
    googleReviewsCount: settings.googleReviewsCount,
    positiveThreshold: settings.positiveThreshold,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateSettings({
        name: form.name,
        tagline: form.tagline || null,
        address: form.address || null,
        phone: form.phone || null,
        websiteUrl: form.websiteUrl || null,
        googleReviewUrl: form.googleReviewUrl || null,
        googlePlaceId: form.googlePlaceId || null,
        contactEmail: form.contactEmail || null,
        brandPrimary: form.brandPrimary,
        brandAccent: form.brandAccent,
        googleRating: form.googleRating,
        googleReviewsCount: form.googleReviewsCount,
        positiveThreshold: form.positiveThreshold,
        hours: settings.hours,
      });
      setSaved(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  function update(field: string, value: string | number) {
    setForm((p) => ({ ...p, [field]: value }));
    setSaved(false);
  }

  return (
    <AdminShell active="settings" user={user} businessName={settings.name}>
      <h1 className="mb-4 text-[22px] font-extrabold tracking-tight">Settings</h1>

      <form onSubmit={handleSave} className="max-w-2xl space-y-4">
        <SettingsField label="Business name">
          <input
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            required
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </SettingsField>

        <SettingsField label="Tagline">
          <input
            value={form.tagline}
            onChange={(e) => update("tagline", e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </SettingsField>

        <SettingsField label="Address">
          <input
            value={form.address}
            onChange={(e) => update("address", e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </SettingsField>

        <div className="grid grid-cols-2 gap-4">
          <SettingsField label="Phone">
            <input
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </SettingsField>
          <SettingsField label="Contact email">
            <input
              value={form.contactEmail}
              onChange={(e) => update("contactEmail", e.target.value)}
              type="email"
              className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </SettingsField>
        </div>

        <SettingsField label="Website URL">
          <input
            value={form.websiteUrl}
            onChange={(e) => update("websiteUrl", e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </SettingsField>

        <SettingsField label="Google Review URL">
          <input
            value={form.googleReviewUrl}
            onChange={(e) => update("googleReviewUrl", e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </SettingsField>

        <div className="grid grid-cols-2 gap-4">
          <SettingsField label="Google rating (display)">
            <input
              value={form.googleRating}
              onChange={(e) => update("googleRating", Number(e.target.value))}
              type="number"
              step="0.1"
              min="0"
              max="5"
              className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </SettingsField>
          <SettingsField label="Google review count">
            <input
              value={form.googleReviewsCount}
              onChange={(e) => update("googleReviewsCount", Number(e.target.value))}
              type="number"
              min="0"
              className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </SettingsField>
        </div>

        <SettingsField label="Positive threshold (stars)">
          <select
            value={form.positiveThreshold}
            onChange={(e) => update("positiveThreshold", Number(e.target.value))}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={inputStyle}
          >
            <option value={3}>3+ stars</option>
            <option value={4}>4+ stars</option>
            <option value={5}>5 stars only</option>
          </select>
        </SettingsField>

        <div className="grid grid-cols-2 gap-4">
          <SettingsField label="Brand primary color">
            <input
              value={form.brandPrimary}
              onChange={(e) => update("brandPrimary", e.target.value)}
              type="color"
              className="h-10 w-full rounded-xl border"
            />
          </SettingsField>
          <SettingsField label="Brand accent color">
            <input
              value={form.brandAccent}
              onChange={(e) => update("brandAccent", e.target.value)}
              type="color"
              className="h-10 w-full rounded-xl border"
            />
          </SettingsField>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <PrimaryButton type="submit" loading={saving}>
            {saving ? "Saving..." : "Save settings"}
          </PrimaryButton>
          {saved && (
            <span className="text-sm font-medium" style={{ color: "var(--rf-success)" }}>
              Saved!
            </span>
          )}
        </div>
      </form>
    </AdminShell>
  );
}

const inputStyle = {
  borderColor: "var(--rf-line)",
  background: "var(--rf-surface)",
  color: "var(--rf-ink)",
};

function SettingsField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        className="mb-1 block text-[13px] font-semibold"
        style={{ color: "var(--rf-ink-soft)" }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}
