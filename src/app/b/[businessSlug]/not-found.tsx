"use client";

import Link from "next/link";

export default function BusinessNotFound() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center px-5"
      style={{ background: "var(--rf-canvas)" }}
    >
      <div
        className="w-full max-w-sm rounded-[26px] px-6 py-10 text-center"
        style={{ background: "var(--rf-surface)", boxShadow: "var(--rf-shadow-lg)" }}
      >
        <div
          className="mx-auto grid h-16 w-16 place-items-center rounded-full text-2xl"
          style={{ background: "var(--rf-surface-2)", color: "var(--rf-muted)" }}
        >
          🚫
        </div>
        <h1
          className="mt-4 text-xl font-extrabold"
          style={{ color: "var(--rf-ink)" }}
        >
          Page Unavailable
        </h1>
        <p
          className="mt-2 text-sm"
          style={{ color: "var(--rf-muted)" }}
        >
          This review page is not available. The business may have been deactivated or the link is incorrect.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block text-sm font-semibold"
          style={{ color: "var(--rf-primary)" }}
        >
          Go to homepage
        </Link>
      </div>
    </div>
  );
}
