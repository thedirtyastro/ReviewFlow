"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logout } from "@/app/actions/admin";

type Props = {
  children: React.ReactNode;
  active: "dashboard" | "analytics" | "settings";
  user: { email: string; name: string | null; role: string };
  businessName: string;
};

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", href: "/admin" },
  { key: "analytics", label: "Analytics", href: "/admin/analytics" },
  { key: "settings", label: "Settings", href: "/admin/settings" },
] as const;

export function AdminShell({ children, active, user, businessName }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  async function handleLogout() {
    await logout();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh" style={{ background: "var(--rf-canvas)" }}>
      {/* Header */}
      <header
        className="sticky top-0 z-30 border-b px-4 py-3"
        style={{ background: "var(--rf-surface)", borderColor: "var(--rf-line)" }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              className="grid h-8 w-8 place-items-center rounded-lg text-xs font-bold text-white"
              style={{ background: "var(--rf-primary)" }}
            >
              RF
            </span>
            <span className="text-sm font-bold" style={{ color: "var(--rf-ink)" }}>
              {businessName}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[12px]" style={{ color: "var(--rf-muted)" }}>
              {user.email}
            </span>
            <button
              onClick={handleLogout}
              className="text-[12px] font-semibold"
              style={{ color: "var(--rf-alert)" }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Nav */}
      <nav className="border-b px-4" style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}>
        <div className="mx-auto flex max-w-7xl gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-colors ${
                  isActive ? "border-[var(--rf-primary)]" : "border-transparent"
                }`}
                style={{ color: isActive ? "var(--rf-primary)" : "var(--rf-muted)" }}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
