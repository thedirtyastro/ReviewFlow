"use client";

import type { DashboardStats } from "@/lib/types";
import { AdminShell } from "./admin-shell";

export function DashboardClient({
  stats,
  businessName,
  user,
}: {
  stats: DashboardStats;
  businessName: string;
  user: { email: string; name: string | null; role: string };
}) {
  return (
    <AdminShell active="dashboard" user={user} businessName={businessName}>
      <h1 className="mb-4 text-[22px] font-extrabold tracking-tight">Dashboard</h1>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Today" value={stats.today} />
        <StatCard label="This week" value={stats.week} />
        <StatCard label="This month" value={stats.month} />
        <StatCard label="Total" value={stats.total} />
        <StatCard label="Avg rating" value={stats.averageRating.toFixed(2)} />
        <StatCard label="Unresolved" value={stats.unresolved} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border p-4 lg:col-span-2" style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}>
          <h3 className="mb-3 text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Rating distribution
          </h3>
          <div className="space-y-2">
            {stats.ratingDistribution.map((d) => (
              <div key={d.rating} className="flex items-center gap-2">
                <span className="w-4 text-right text-xs font-bold">{d.rating}</span>
                <div className="flex-1 rounded-full h-2" style={{ background: "var(--rf-surface-2)" }}>
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${stats.total ? (d.count / stats.total) * 100 : 0}%`,
                      background: "var(--rf-primary)",
                    }}
                  />
                </div>
                <span className="w-8 text-right text-xs" style={{ color: "var(--rf-muted)" }}>
                  {d.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border p-4 text-center" style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}>
          <h3 className="mb-2 text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Overall
          </h3>
          <div className="rf-tabular text-5xl font-extrabold" style={{ color: "var(--rf-ink)" }}>
            {stats.averageRating.toFixed(1)}
          </div>
          <p className="mt-2 text-[13px]" style={{ color: "var(--rf-muted)" }}>
            from {stats.total} feedback {stats.total === 1 ? "entry" : "entries"}
          </p>
        </div>
      </div>
    </AdminShell>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
    >
      <p className="text-[12px] font-semibold" style={{ color: "var(--rf-muted)" }}>
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold rf-tabular" style={{ color: "var(--rf-ink)" }}>
        {value}
      </p>
    </div>
  );
}
