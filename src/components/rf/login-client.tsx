"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { login } from "@/app/actions/admin";
import { PrimaryButton } from "./buttons";

export function LoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await login({ email, password });
      if (!res.ok) {
        setError(res.error ?? "Login failed.");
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
              <path d="M12 2L9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z" />
            </svg>
          </span>
          <h1
            className="mt-3 text-xl font-extrabold tracking-tight"
            style={{ color: "var(--rf-ink)" }}
          >
            ReviewFlow AI
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--rf-muted)" }}>
            Business Admin — Sign in to your dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              className="mb-1.5 block text-[13px] font-semibold"
              style={{ color: "var(--rf-ink-soft)" }}
            >
              Email
            </label>
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border px-4 py-3 text-[15px] outline-none"
              style={{
                borderColor: "var(--rf-line)",
                background: "var(--rf-surface)",
                color: "var(--rf-ink)",
              }}
              placeholder="you@business.com"
            />
          </div>
          <div>
            <label
              className="mb-1.5 block text-[13px] font-semibold"
              style={{ color: "var(--rf-ink-soft)" }}
            >
              Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            {loading ? "Signing in..." : "Sign in"}
          </PrimaryButton>
        </form>
      </motion.div>
    </div>
  );
}
