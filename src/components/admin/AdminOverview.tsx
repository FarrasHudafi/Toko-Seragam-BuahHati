"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "@/lib/site";
import { formatShortDate } from "@/lib/orderUi";
import {
  computeDailyStats,
  computeOrderCounts,
  computeStatusSlices,
  useAdminOrders,
} from "@/lib/adminStats";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import {
  ArrowRightIcon,
  BagIcon,
  CheckCircleIcon,
  ClockIcon,
  CloseIcon,
  RefreshIcon,
  WalletIcon,
} from "@/components/Icons";

const TOOLTIP_STYLE = {
  borderRadius: 8,
  border: "1px solid #e5e7eb",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  fontSize: 12,
  padding: "8px 10px",
} as const;

export default function AdminOverview() {
  const { orders, loading, refreshing, error, setError, refresh } = useAdminOrders();

  const counts = useMemo(() => computeOrderCounts(orders), [orders]);
  const slices = useMemo(() => computeStatusSlices(orders), [orders]);
  const daily = useMemo(() => computeDailyStats(orders, 14), [orders]);
  const recentOrders = useMemo(() => {
    if (!orders) return [];
    return [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);
  }, [orders]);

  const totalSlices = slices.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-6">
      {/* Error alert */}
      {error && (
        <div role="alert" className="flex items-center justify-between rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Tutup error" className="ml-4 text-rose-700 hover:text-rose-950">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI cards */}
      <section aria-label="Ringkasan" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          href="/admin/pesanan?status=PENDING"
          label="Perlu Diproses"
          value={loading ? "–" : String(counts.PENDING)}
          hint="Pesanan status menunggu"
          icon={<ClockIcon className="h-5 w-5" />}
          accent={counts.PENDING > 0}
        />
        <KpiCard
          href="/admin/pesanan?status=CONFIRMED"
          label="Siap Bayar"
          value={loading ? "–" : String(counts.CONFIRMED)}
          hint={`Nilai ${formatRupiah(counts.confirmedValue)}`}
          icon={<WalletIcon className="h-5 w-5" />}
        />
        <KpiCard
          href="/admin/pesanan?status=PAID"
          label="Omzet Lunas"
          value={loading ? "–" : formatRupiah(counts.paidRevenue)}
          hint={`${counts.PAID} pesanan terbayar`}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          valueClass="text-xl sm:text-2xl"
        />
        <KpiCard
          href="/admin/pesanan"
          label="Total Pesanan"
          value={loading ? "–" : String(counts.ALL)}
          hint={`${counts.totalQty} pcs aktif${counts.REJECTED > 0 ? ` · ${counts.REJECTED} ditolak` : ""}`}
          icon={<BagIcon className="h-5 w-5" />}
        />
      </section>

      {/* Charts */}
      <section aria-label="Grafik pesanan" className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_3fr]">
        {/* Donut: status breakdown */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Status Pesanan</h2>
            <button
              type="button"
              disabled={refreshing || loading}
              onClick={refresh}
              aria-label="Segarkan data"
              className="rounded-lg border border-neutral-200 p-1.5 text-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
            >
              <RefreshIcon className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-muted">Memuat...</div>
          ) : totalSlices === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-muted">
              Belum ada pesanan masuk.
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={slices.filter((s) => s.count > 0)}
                      dataKey="count"
                      nameKey="label"
                      innerRadius="68%"
                      outerRadius="95%"
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {slices
                        .filter((s) => s.count > 0)
                        .map((s) => (
                          <Cell key={s.status} fill={s.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(value) => [`${value} pesanan`, ""]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black tabular-nums text-ink">{totalSlices}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Pesanan</span>
                </div>
              </div>

              <ul className="w-full flex-1 space-y-2">
                {slices.map((s) => {
                  const pct = totalSlices > 0 ? Math.round((s.count / totalSlices) * 100) : 0;
                  return (
                    <li key={s.status}>
                      <Link
                        href={`/admin/pesanan?status=${s.status}`}
                        className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-soft"
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
                        <span className="flex-1 text-body">{s.label}</span>
                        <span className="font-bold tabular-nums text-ink">{s.count}</span>
                        <span className="w-10 text-right text-xs tabular-nums text-muted">{pct}%</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Bar: last 14 days */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-ink">Pesanan 14 Hari Terakhir</h2>
          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-muted">Memuat...</div>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#f3f4f6" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={{ stroke: "#e5e7eb" }}
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    interval="preserveStartEnd"
                    minTickGap={18}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,203,0,0.12)" }}
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value) => [`${value} pesanan`, "Pesanan baru"]}
                  />
                  <Bar dataKey="orders" fill="#ffcb00" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Recent orders */}
      <section aria-label="Pesanan terbaru" className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-neutral-200 bg-soft px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink">Pesanan Terbaru</h2>
          <Link
            href="/admin/pesanan"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:text-body"
          >
            Kelola Semua <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-14 text-center text-sm text-muted">Memuat data pesanan...</div>
        ) : recentOrders.length === 0 ? (
          <div className="py-14 text-center text-sm text-muted">Belum ada pesanan masuk.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-[11px] font-bold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3">Kode</th>
                  <th className="px-5 py-3">Pelanggan</th>
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-soft">
                    <td className="px-5 py-3.5">
                      <Link
                        href="/admin/pesanan"
                        className="font-mono text-xs font-bold text-ink hover:underline"
                      >
                        {o.code}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-ink">{o.nama}</p>
                      {o.sekolah && <p className="text-xs text-muted">{o.sekolah}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted">{formatShortDate(o.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <OrderStatusBadge status={o.status} label={o.statusLabel} />
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold tabular-nums text-ink">
                      {formatRupiah(o.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  href,
  label,
  value,
  hint,
  icon,
  accent = false,
  valueClass = "text-3xl",
}: {
  href: string;
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  accent?: boolean;
  valueClass?: string;
}) {
  return (
    <Link
      href={href}
      className={`group rounded-xl border bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        accent ? "border-t-4 border-t-brand border-neutral-200" : "border-neutral-200"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</p>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            accent ? "bg-brand text-ink" : "bg-soft text-body"
          }`}
        >
          {icon}
        </span>
      </div>
      <p className={`mt-2 font-black tabular-nums text-ink ${valueClass}`}>{value}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted">
        <span className="truncate">{hint}</span>
        <ArrowRightIcon className="ml-auto h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
      </p>
    </Link>
  );
}