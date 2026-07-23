"use client";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex min-h-dvh items-center justify-center px-4 py-8"
      style={{ background: "var(--rf-canvas)" }}
    >
      <div className="w-full max-w-md space-y-5">{children}</div>
    </div>
  );
}
