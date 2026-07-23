"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { submitFeedback, trackEvent } from "@/app/actions/public";
import type { PublicBusiness } from "@/lib/types";
import { PublicShell } from "./public-shell";
import { StarDisplay } from "./stars";
import { PrimaryButton, GoogleReviewButton } from "./buttons";

type Errors = { category?: string; comment?: string; email?: string };
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FeedbackClient({ business }: { business: PublicBusiness }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rating = Math.min(5, Math.max(1, Number(searchParams.get("rating")) || 3));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("");
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    trackEvent(business.slug, { type: "visit", path: `/b/${business.slug}/feedback` });
  }, [business.slug]);

  function validate(): boolean {
    const next: Errors = {};
    if (!category) next.category = "Please choose a category";
    if (comment.trim().length < 4) next.comment = "Please tell us a little more";
    if (email.trim() && !emailRe.test(email.trim())) next.email = "Enter a valid email";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await submitFeedback(business.slug, {
        rating,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        comment: comment.trim(),
        category,
      });
      if (!res.ok) {
        setServerError(res.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      router.push(`/b/${business.slug}/thank-you?submitted=1&rating=${rating}`);
    } catch {
      setServerError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <PublicShell>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="rounded-[26px] px-5 py-6"
        style={{ background: "var(--rf-surface)", boxShadow: "var(--rf-shadow-lg)" }}
      >
        <div className="flex flex-col items-center text-center">
          <StarDisplay value={rating} size={22} />
          <h1
            className="mt-3 text-[20px] font-extrabold leading-snug tracking-tight"
            style={{ color: "var(--rf-ink)" }}
          >
            We&apos;re sorry your experience wasn&apos;t perfect.
          </h1>
          <p className="mt-1 max-w-[20rem] text-sm" style={{ color: "var(--rf-muted)" }}>
            Tell us what happened. Your feedback goes straight to the owner and helps us make it
            right.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              className="mb-2 block text-[13px] font-semibold"
              style={{ color: "var(--rf-ink-soft)" }}
            >
              What is this about?
            </label>
            <div className="flex flex-wrap gap-2">
              {business.categories.map((cat) => {
                const selected = category === cat.name;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => {
                      setCategory(cat.name);
                      setErrors((p) => ({ ...p, category: undefined }));
                    }}
                    aria-pressed={selected}
                    className="rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors"
                    style={
                      selected
                        ? { borderColor: "var(--rf-primary)", background: "var(--rf-primary)", color: "#fff" }
                        : { borderColor: "var(--rf-line)", background: "var(--rf-surface)", color: "var(--rf-ink-soft)" }
                    }
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
            {errors.category && <FieldError>{errors.category}</FieldError>}
          </div>

          <Field label="Your feedback" error={errors.comment} required>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              placeholder="Share what we could do better..."
              className="w-full resize-none rounded-2xl border px-4 py-3 text-[15px] outline-none transition-colors"
              style={inputStyle}
            />
          </Field>

          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-2xl border px-4 py-3 text-[15px] outline-none"
              style={inputStyle}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Email" error={errors.email}>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                inputMode="email"
                placeholder="you@email.com"
                className="w-full rounded-2xl border px-4 py-3 text-[15px] outline-none"
                style={inputStyle}
              />
            </Field>
            <Field label="Phone">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                type="tel"
                inputMode="tel"
                placeholder="Optional"
                className="w-full rounded-2xl border px-4 py-3 text-[15px] outline-none"
                style={inputStyle}
              />
            </Field>
          </div>

          {serverError && (
            <div
              className="rounded-xl px-4 py-3 text-sm font-medium"
              style={{ background: "var(--rf-alert-soft)", color: "var(--rf-alert)" }}
            >
              {serverError}
            </div>
          )}

          <PrimaryButton type="submit" full loading={submitting}>
            {submitting ? "Sending..." : "Submit feedback"}
          </PrimaryButton>
        </form>

        <div
          className="mt-5 flex flex-col items-center gap-2 border-t pt-5"
          style={{ borderColor: "var(--rf-line)" }}
        >
          <p className="text-center text-[13px]" style={{ color: "var(--rf-faint)" }}>
            You can also share your experience publicly on Google.
          </p>
          <GoogleReviewButton
            href={business.googleReviewUrl ?? ""}
            emphasis="soft"
            onTrack={() => trackEvent(business.slug, { type: "google_click" })}
          />
        </div>
      </motion.div>
    </PublicShell>
  );
}

const inputStyle = {
  borderColor: "var(--rf-line)",
  background: "var(--rf-surface)",
  color: "var(--rf-ink)",
} as const;

function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        className="mb-1.5 block text-[13px] font-semibold"
        style={{ color: "var(--rf-ink-soft)" }}
      >
        {label}
        {required && <span style={{ color: "var(--rf-alert)" }}> *</span>}
      </label>
      {children}
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1 text-[12px] font-medium" style={{ color: "var(--rf-alert)" }}>
      {children}
    </p>
  );
}
