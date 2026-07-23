"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { createBusiness, checkSlugAvailability } from "@/app/actions/superadmin";
import { PrimaryButton } from "./buttons";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 50);
}

export function AddCompanyClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [slugAuto, setSlugAuto] = useState(true);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleNameChange(value: string) {
    setName(value);
    if (slugAuto) {
      const s = slugify(value);
      setSlug(s);
      checkSlug(s);
    }
  }

  function handleSlugChange(value: string) {
    setSlugAuto(false);
    const cleaned = value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    setSlug(cleaned);
    checkSlug(cleaned);
  }

  async function checkSlug(s: string) {
    if (s.length < 2) {
      setSlugAvailable(null);
      return;
    }
    const res = await checkSlugAvailability(s);
    setSlugAvailable(res.available);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !slug.trim() || !adminEmail.trim()) {
      setError("All fields are required.");
      return;
    }
    if (slugAvailable === false) {
      setError("Slug is already taken.");
      return;
    }
    setLoading(true);
    try {
      const res = await createBusiness({ name: name.trim(), slug, adminEmail: adminEmail.trim() });
      if (!res.ok) {
        setError(res.error ?? "Failed to create business.");
        setLoading(false);
        return;
      }
      router.push(`/super-admin/companies/${res.businessId}`);
      router.refresh();
    } catch {
      setError("Something went wrong.");
      setLoading(false);
    }
  }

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
            Add Company
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border p-6"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h1 className="text-lg font-extrabold" style={{ color: "var(--rf-ink)" }}>
            Onboard a New Business
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--rf-muted)" }}>
            Create a business account. The admin will receive an invite email to set their password.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-[13px] font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
                Business name
              </label>
              <input
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)", color: "var(--rf-ink)" }}
                placeholder="Lumière Coffee & Kitchen"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
                URL slug
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm" style={{ color: "var(--rf-muted)" }}>/b/</span>
                <input
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  required
                  className="flex-1 rounded-xl border px-3 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)", color: "var(--rf-ink)" }}
                  placeholder="lumiere-coffee"
                />
              </div>
              {slug.length >= 2 && slugAvailable !== null && (
                <p className="mt-1 text-[12px] font-medium" style={{ color: slugAvailable ? "var(--rf-success)" : "var(--rf-alert)" }}>
                  {slugAvailable ? "✓ Available" : "✗ Already taken"}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
                Initial admin email
              </label>
              <input
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                type="email"
                required
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)", color: "var(--rf-ink)" }}
                placeholder="owner@business.com"
              />
            </div>

            {error && (
              <div
                className="rounded-xl px-4 py-3 text-sm font-medium"
                style={{ background: "var(--rf-alert-soft)", color: "var(--rf-alert)" }}
              >
                {error}
              </div>
            )}

            <PrimaryButton type="submit" full loading={loading}>
              {loading ? "Creating..." : "Create Business"}
            </PrimaryButton>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
