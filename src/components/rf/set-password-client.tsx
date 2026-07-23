"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { setPasswordWithInvite } from "@/app/actions/admin";
import { PrimaryButton } from "./buttons";

export function SetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!token) {
      setError("Missing invite token. Please use the link from your email.");
      return;
    }

    setLoading(true);
    try {
      const res = await setPasswordWithInvite(token, password);
      if (!res.ok) {
        setError(res.error ?? "Failed to set password.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-dvh items-center justify-center px-5"
      style={{ background: "var(--rf-canvas)" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm rounded-[26px] px-6 py-8"
        style={{ background: "var(--rf-surface)", boxShadow: "var(--rf-shadow-lg)" }}
      >
        <div className="flex flex-col items-center text-center">
          <span
            className="grid h-12 w-12 place-items-center rounded-2xl text-white"
            style={{ background: "var(--rf-primary)" }}
          >
            <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
            </svg>
          </span>
          <h1
            className="mt-3 text-xl font-extrabold tracking-tight"
            style={{ color: "var(--rf-ink)" }}
          >
            Set Your Password
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--rf-muted)" }}>
            Create a secure password for your ReviewFlow AI account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              className="mb-1.5 block text-[13px] font-semibold"
              style={{ color: "var(--rf-ink-soft)" }}
            >
              New Password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border px-4 py-3 text-[15px] outline-none"
              style={{
                borderColor: "var(--rf-line)",
                background: "var(--rf-surface)",
                color: "var(--rf-ink)",
              }}
              placeholder="Min 8 characters"
            />
          </div>
          <div>
            <label
              className="mb-1.5 block text-[13px] font-semibold"
              style={{ color: "var(--rf-ink-soft)" }}
            >
              Confirm Password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-2xl border px-4 py-3 text-[15px] outline-none"
              style={{
                borderColor: "var(--rf-line)",
                background: "var(--rf-surface)",
                color: "var(--rf-ink)",
              }}
              placeholder="••••••••"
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
            {loading ? "Setting password..." : "Set Password & Continue"}
          </PrimaryButton>
        </form>
      </motion.div>
    </div>
  );
}
