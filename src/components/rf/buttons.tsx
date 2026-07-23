"use client";

import { type ButtonHTMLAttributes } from "react";

type PrimaryButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  full?: boolean;
  loading?: boolean;
};

export function PrimaryButton({
  children,
  full,
  loading,
  ...props
}: PrimaryButtonProps) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center rounded-full px-6 py-3.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 disabled:opacity-60 disabled:pointer-events-none ${full ? "w-full" : ""}`}
      style={{
        background: "var(--rf-primary)",
        color: "var(--rf-primary-ink)",
        boxShadow: "var(--rf-shadow-primary)",
      }}
    >
      {children}
    </button>
  );
}

export function GoogleReviewButton({
  href,
  emphasis = "primary",
  label = "Leave a Google Review",
  onTrack,
}: {
  href: string;
  emphasis?: "primary" | "soft";
  label?: string;
  onTrack?: () => void;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onTrack}
      className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-transform hover:-translate-y-0.5"
      style={
        emphasis === "primary"
          ? {
              background: "var(--rf-primary)",
              color: "var(--rf-primary-ink)",
              boxShadow: "var(--rf-shadow-primary)",
            }
          : {
              background: "var(--rf-surface-2)",
              color: "var(--rf-ink-soft)",
              border: "1px solid var(--rf-line)",
            }
      }
    >
      <svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
      {label}
    </a>
  );
}
