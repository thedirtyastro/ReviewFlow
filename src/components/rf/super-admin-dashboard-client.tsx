"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { logoutSuperAdmin } from "@/app/actions/superadmin";
import type { BusinessListItem } from "@/lib/types";
import { PrimaryButton } from "./buttons";

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  TRIAL: { bg: "var(--rf-primary-soft)", text: "var(--rf-primary)" },
  ACTIVE: { bg: "var(--rf-success-soft, #dcfce7)", text: "var(--rf-success)" },
  SUSPENDED: { bg: "var(--rf-alert-soft)", text: "var(--rf-alert)" },
  CANCELLED: { bg: "var(--rf-surface-2)", text: "var(--rf-muted)" },
};

export function SuperAdminDashboardClient({
  businesses,
  total,
  user,
}: {
  businesses: BusinessListItem[];
  total: number;
  user: { email: string };
}) {
  const router = useRouter();

  async function handleLogout() {
    await logoutSuperAdmin();
    router.push("/super-admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh" style={{ background: "var(--rf-canvas)" }}>
      <header
        className="sticky top-0 z-30 border-b px-4 py-3"
        style={{ background: "var(--rf-surface)", borderColor: "var(--rf-line)" }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              className="grid h-8 w-8 place-items-center rounded-lg text-xs font-bold text-white"
              style={{ background: "#1f2733" }}
            >
              SA
            </span>
            <span className="text-sm font-bold" style={{ color: "var(--rf-ink)" }}>
              ReviewFlow AI — Platform Admin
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

      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-extrabold tracking-tight" style={{ color: "var(--rf-ink)" }}>
              Companies
            </h1>
            <p className="mt-0.5 text-sm" style={{ color: "var(--rf-muted)" }}>
              {total} business{total !== 1 ? "es" : ""} on the platform
            </p>
          </div>
          <Link href="/super-admin/companies/new">
            <PrimaryButton type="button">+ Add Company</PrimaryButton>
          </Link>
        </div>

        <div
          className="overflow-hidden rounded-2xl border"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--rf-line)" }}>
                <th className="px-4 py-3 font-semibold" style={{ color: "var(--rf-ink-soft)" }}>Business</th>
                <th className="px-4 py-3 font-semibold" style={{ color: "var(--rf-ink-soft)" }}>Slug</th>
                <th className="px-4 py-3 font-semibold" style={{ color: "var(--rf-ink-soft)" }}>Status</th>
                <th className="px-4 py-3 font-semibold" style={{ color: "var(--rf-ink-soft)" }}>Admin</th>
                <th className="px-4 py-3 font-semibold text-right" style={{ color: "var(--rf-ink-soft)" }}>Feedback</th>
                <th className="px-4 py-3 font-semibold text-right" style={{ color: "var(--rf-ink-soft)" }}>Avg Rating</th>
              </tr>
            </thead>
            <tbody>
              {businesses.map((biz) => {
                const sc = STATUS_COLORS[biz.status] ?? STATUS_COLORS.TRIAL;
                return (
                  <tr
                    key={biz.id}
                    className="cursor-pointer transition-colors hover:bg-[var(--rf-surface-2)]"
                    style={{ borderBottom: "1px solid var(--rf-line)" }}
                    onClick={() => router.push(`/super-admin/companies/${biz.id}`)}
                  >
                    <td className="px-4 py-3 font-semibold" style={{ color: "var(--rf-ink)" }}>
                      {biz.name}
                    </td>
                    <td className="px-4 py-3" style={{ color: "var(--rf-muted)" }}>
                      /b/{biz.slug}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{ background: sc.bg, color: sc.text }}
                      >
                        {biz.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[13px]" style={{ color: "var(--rf-muted)" }}>
                      {biz.adminEmail ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right rf-tabular" style={{ color: "var(--rf-ink)" }}>
                      {biz.feedbackCount}
                    </td>
                    <td className="px-4 py-3 text-right rf-tabular" style={{ color: "var(--rf-ink)" }}>
                      {biz.averageRating > 0 ? biz.averageRating.toFixed(1) : "—"}
                    </td>
                  </tr>
                );
              })}
              {businesses.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm" style={{ color: "var(--rf-muted)" }}>
                    No companies yet. Click &quot;Add Company&quot; to onboard your first business.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
