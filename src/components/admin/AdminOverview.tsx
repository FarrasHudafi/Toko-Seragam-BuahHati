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
import { formatShortDate, getOrderStatusLabel } from "@/lib/orderUi";
import {
  computeDailyStats,
  computeOrderCounts,
  computeStatusSlices,
  useAdminOrders,
} from "@/lib/adminStats";
import { useAdminTheme } from "@/context/AdminThemeContext";
import { usePreferences } from "@/context/PreferencesContext";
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

type KpiTone = "amber" | "indigo" | "emerald" | "sky";

const KPI_TONE_CLASSES: Record<
  KpiTone,
  { iconBox: string; badge: string; ringHover: string }
> = {
  amber: {
    iconBox:
      "bg-amber-50 text-amber-600 ring-1 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/30",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    ringHover: "hover:border-amber-300 dark:hover:border-amber-500/50",
  },
  indigo: {
    iconBox:
      "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/30",
    badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300",
    ringHover: "hover:border-indigo-300 dark:hover:border-indigo-500/50",
  },
  emerald: {
    iconBox:
      "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
    ringHover: "hover:border-emerald-300 dark:hover:border-emerald-500/50",
  },
  sky: {
    iconBox:
      "bg-sky-50 text-sky-600 ring-1 ring-sky-200/70 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/30",
    badge: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
    ringHover: "hover:border-sky-300 dark:hover:border-sky-500/50",
  },
};

export default function AdminOverview() {
  const { orders, loading, refreshing, error, setError, refresh } = useAdminOrders();
  const { isDark } = useAdminTheme();
  const { lang, tr } = usePreferences();

  const counts = useMemo(() => computeOrderCounts(orders), [orders]);
  const slices = useMemo(() => computeStatusSlices(orders, lang), [orders, lang]);
  const daily = useMemo(() => computeDailyStats(orders, 14, lang), [orders, lang]);
  const recentOrders = useMemo(() => {
    if (!orders) return [];
    return [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);
  }, [orders]);

  const totalSlices = slices.reduce((sum, s) => sum + s.count, 0);
  const last14OrdersCount = daily.reduce((sum, d) => sum + d.orders, 0);

  const tooltipStyle = useMemo(
    () => ({
      borderRadius: 12,
      border: isDark ? "1px solid #272b36" : "1px solid #e2e8f0",
      backgroundColor: isDark ? "#15171d" : "#ffffff",
      color: isDark ? "#f5f5f4" : "#0f172a",
      boxShadow: isDark
        ? "0 12px 28px -5px rgba(0, 0, 0, 0.65)"
        : "0 10px 25px -5px rgba(15, 23, 42, 0.12)",
      fontSize: 12,
      padding: "8px 12px",
    }),
    [isDark],
  );

  const tooltipItemStyle = useMemo(
    () => ({ color: isDark ? "#d4d4d8" : "#0f172a" }),
    [isDark],
  );

  return (
    <div className="space-y-6">
      {/* Error alert */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 shadow-2xs dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label={tr("Tutup error", "Dismiss error")}
            className="ml-4 rounded-lg p-1 text-rose-700 hover:bg-rose-100 hover:text-rose-950 dark:text-rose-300 dark:hover:bg-rose-500/20 dark:hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Action bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            {tr("Ringkasan Penjualan & Pesanan", "Sales & Order Summary")}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tr(
              "Pantau antrean konfirmasi stok, tagihan siap bayar, dan pemasukan lunas secara real-time.",
              "Track pending stock confirmations, invoices ready for payment, and paid revenue in real time.",
            )}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing || loading ? tr("Memuat...", "Loading...") : tr("Segarkan", "Refresh")}
          </button>
          <Link
            href="/admin/pesanan"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-700 dark:bg-indigo-500 dark:shadow-indigo-500/20 dark:hover:bg-indigo-600"
          >
            {tr("Kelola Pesanan", "Manage Orders")} <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <section aria-label={tr("Ringkasan", "Summary")} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          href="/admin/pesanan?status=PENDING"
          label={tr("Perlu Diproses", "Needs Action")}
          value={loading ? "–" : String(counts.PENDING)}
          hint={tr("Menunggu konfirmasi admin", "Awaiting admin confirmation")}
          icon={<ClockIcon className="h-5 w-5" />}
          tone="amber"
          highlight={counts.PENDING > 0}
          badgeText={counts.PENDING > 0 ? tr("Perlu aksi", "Action needed") : undefined}
        />
        <KpiCard
          href="/admin/pesanan?status=CONFIRMED"
          label={tr("Siap Bayar", "Ready to Pay")}
          value={loading ? "–" : String(counts.CONFIRMED)}
          hint={tr(`Potensi ${formatRupiah(counts.confirmedValue)}`, `Potential ${formatRupiah(counts.confirmedValue)}`)}
          icon={<WalletIcon className="h-5 w-5" />}
          tone="indigo"
        />
        <KpiCard
          href="/admin/pesanan?status=PAID"
          label={tr("Omzet Lunas", "Paid Revenue")}
          value={loading ? "–" : formatRupiah(counts.paidRevenue)}
          hint={tr(`${counts.PAID} pesanan terbayar`, `${counts.PAID} paid orders`)}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          tone="emerald"
          valueClass="text-xl sm:text-2xl"
        />
        <KpiCard
          href="/admin/pesanan"
          label={tr("Total Pesanan", "Total Orders")}
          value={loading ? "–" : String(counts.ALL)}
          hint={
            lang === "en"
              ? `${counts.totalQty} active pcs${counts.REJECTED > 0 ? ` · ${counts.REJECTED} rejected` : ""}`
              : `${counts.totalQty} pcs aktif${counts.REJECTED > 0 ? ` · ${counts.REJECTED} ditolak` : ""}`
          }
          icon={<BagIcon className="h-5 w-5" />}
          tone="sky"
        />
      </section>

      {/* Charts */}
      <section aria-label={tr("Grafik pesanan", "Order charts")} className="grid grid-cols-1 gap-5 xl:grid-cols-[2fr_3fr]">
        {/* Donut: status breakdown */}
        <div className="rounded-2xl border border-admin-line bg-white p-6 shadow-2xs transition-colors dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {tr("Distribusi Status", "Status Distribution")}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {tr("Proporsi seluruh pesanan masuk", "Breakdown of all incoming orders")}
              </p>
            </div>
            <button
              type="button"
              disabled={refreshing || loading}
              onClick={refresh}
              aria-label={tr("Segarkan data", "Refresh data")}
              className="rounded-xl border border-slate-200 p-1.5 text-slate-500 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
            >
              <RefreshIcon className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400 dark:text-slate-500">
              {tr("Memuat grafik...", "Loading chart...")}
            </div>
          ) : totalSlices === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400 dark:text-slate-500">
              {tr("Belum ada pesanan masuk.", "No orders yet.")}
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={slices.filter((s) => s.count > 0)}
                      dataKey="count"
                      nameKey="label"
                      innerRadius="68%"
                      outerRadius="95%"
                      paddingAngle={3}
                      cornerRadius={4}
                      strokeWidth={0}
                    >
                      {slices
                        .filter((s) => s.count > 0)
                        .map((s) => (
                          <Cell key={s.status} fill={s.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      itemStyle={tooltipItemStyle}
                      formatter={(value) => [
                        lang === "en" ? `${value} orders` : `${value} pesanan`,
                        "",
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {totalSlices}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Total
                  </span>
                </div>
              </div>

              <ul className="w-full flex-1 space-y-2">
                {slices.map((s) => {
                  const pct = totalSlices > 0 ? Math.round((s.count / totalSlices) * 100) : 0;
                  return (
                    <li key={s.status}>
                      <Link
                        href={`/admin/pesanan?status=${s.status}`}
                        className="group block rounded-xl border border-transparent px-3 py-2 transition-all hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700/80 dark:hover:bg-slate-800/70"
                      >
                        <div className="flex items-center gap-2.5 text-sm">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: s.color }}
                            aria-hidden="true"
                          />
                          <span className="flex-1 text-xs font-semibold text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-white">
                            {s.label}
                          </span>
                          <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {s.count}
                          </span>
                          <span className="w-9 text-right text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                            {pct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: s.color }}
                          />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Bar: last 14 days */}
        <div className="rounded-2xl border border-admin-line bg-white p-6 shadow-2xs transition-colors dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {tr("Tren Pesanan 14 Hari Terakhir", "14-Day Order Trend")}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  "Volume pesanan aktif harian (tidak termasuk yang ditolak)",
                  "Daily active order volume (excluding rejected orders)",
                )}
              </p>
            </div>
            {!loading && (
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
                {lang === "en" ? `${last14OrdersCount} orders` : `${last14OrdersCount} pesanan`}
              </span>
            )}
          </div>
          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400 dark:text-slate-500">
              {tr("Memuat grafik...", "Loading chart...")}
            </div>
          ) : (
            <div className="mt-5 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminOrderBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isDark ? "#818cf8" : "#6366f1"} />
                      <stop offset="100%" stopColor={isDark ? "#4f46e5" : "#4338ca"} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={isDark ? "#1e293b" : "#f1f5f9"} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={{ stroke: isDark ? "#334155" : "#e2e8f0" }}
                    tick={{ fontSize: 11, fill: isDark ? "#94a3b8" : "#64748b" }}
                    interval="preserveStartEnd"
                    minTickGap={18}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: isDark ? "#94a3b8" : "#64748b" }}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? "rgba(129, 140, 248, 0.12)" : "rgba(99, 102, 241, 0.08)" }}
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                    labelStyle={{ color: isDark ? "#94a3b8" : "#64748b", marginBottom: 2 }}
                    formatter={(value) => [
                      lang === "en" ? `${value} orders` : `${value} pesanan`,
                      tr("Pesanan baru", "New orders"),
                    ]}
                  />
                  <Bar
                    dataKey="orders"
                    fill="url(#adminOrderBarGradient)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Recent orders */}
      <section
        aria-label={tr("Pesanan terbaru", "Recent orders")}
        className="overflow-hidden rounded-2xl border border-admin-line bg-white shadow-2xs transition-colors dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-admin-line bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {tr("Pesanan Terbaru", "Recent Orders")}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr("8 transaksi terakhir yang masuk ke toko", "Latest 8 transactions placed in the store")}
            </p>
          </div>
          <Link
            href="/admin/pesanan"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            {tr("Kelola Semua", "Manage All")} <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-14 text-center text-sm text-slate-400 dark:text-slate-500">
            {tr("Memuat data pesanan...", "Loading orders...")}
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400 dark:text-slate-500">
            {tr("Belum ada pesanan masuk.", "No orders yet.")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-admin-line bg-slate-50/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-400">
                  <th className="px-6 py-3">{tr("Kode", "Code")}</th>
                  <th className="px-6 py-3">{tr("Pelanggan", "Customer")}</th>
                  <th className="px-6 py-3">{tr("Tanggal", "Date")}</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentOrders.map((o) => (
                  <tr
                    key={o.id}
                    className="group transition-colors hover:bg-indigo-50/35 dark:hover:bg-indigo-500/10"
                  >
                    <td className="px-6 py-3.5">
                      <Link
                        href={`/admin/pesanan?order=${o.id}`}
                        className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 transition-colors group-hover:bg-indigo-100 group-hover:text-indigo-800 dark:bg-slate-800 dark:text-slate-200 dark:group-hover:bg-indigo-500/20 dark:group-hover:text-indigo-300"
                      >
                        {o.code}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{o.nama}</p>
                      {o.sekolah && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{o.sekolah}</p>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatShortDate(o.createdAt, lang)}
                    </td>
                    <td className="px-6 py-3.5">
                      <OrderStatusBadge
                        status={o.status}
                        label={getOrderStatusLabel(o.status, lang, "admin")}
                      />
                    </td>
                    <td className="px-6 py-3.5 text-right font-bold tabular-nums text-slate-900 dark:text-slate-100">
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
  tone,
  highlight = false,
  badgeText,
  valueClass = "text-3xl",
}: {
  href: string;
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  tone: KpiTone;
  highlight?: boolean;
  badgeText?: string;
  valueClass?: string;
}) {
  const palette = KPI_TONE_CLASSES[tone];
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-2xl border bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 dark:shadow-none ${
        highlight
          ? "border-amber-300 ring-1 ring-amber-200/60 dark:border-amber-500/50 dark:ring-amber-500/20"
          : `border-admin-line dark:border-slate-800 ${palette.ringHover}`
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {label}
            </p>
            {badgeText && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${palette.badge}`}>
                {badgeText}
              </span>
            )}
          </div>
          <p
            className={`mt-2.5 font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white ${valueClass}`}
          >
            {value}
          </p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${palette.iconBox}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 flex items-center gap-1 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="truncate">{hint}</span>
        <ArrowRightIcon className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:text-slate-500 dark:group-hover:text-indigo-400" />
      </p>
    </Link>
  );
}
