"use client";

import { useEffect, useMemo, useState } from "react";
import {
  adminGetStoreSettings,
  type OrderDTO,
  type StoreSettingsDTO,
} from "@/lib/api";
import { formatRupiah } from "@/lib/site";
import {
  formatDateTime,
  formatShortDate,
  getOrderFilterTabs,
  getOrderStatusLabel,
  type OrderStatusFilter,
} from "@/lib/orderUi";
import { useAdminOrders } from "@/lib/adminStats";
import { usePreferences, type ShopLang } from "@/context/PreferencesContext";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import OrderInspector from "@/components/admin/OrderInspector";
import { CloseIcon, DocumentIcon, RefreshIcon, SearchIcon } from "@/components/Icons";

type DatePreset = "ALL" | "TODAY" | "7D";
type SortBy = "NEWEST" | "OLDEST" | "HIGHEST" | "LOWEST";

const STATUS_KEYS: OrderStatusFilter[] = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "PAID",
  "REJECTED",
];

function statusFromSearchParam(): OrderStatusFilter | null {
  const raw = (new URLSearchParams(window.location.search).get("status") ?? "").toUpperCase();
  return STATUS_KEYS.includes(raw as OrderStatusFilter) ? (raw as OrderStatusFilter) : null;
}

function orderIdFromSearchParam(): number | null {
  const raw = new URLSearchParams(window.location.search).get("order");
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function queryFromSearchParam(): string {
  return new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
}

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadOrdersCsv(orders: OrderDTO[], lang: ShopLang) {
  const header =
    lang === "en"
      ? [
          "Code",
          "Date",
          "Status",
          "Customer Name",
          "Account Email",
          "Phone",
          "School",
          "Address",
          "Total Pcs",
          "Subtotal (Rp)",
          "Shipping (Rp)",
          "Total (Rp)",
          "Paid At",
          "Admin Note",
        ]
      : [
          "Kode",
          "Tanggal",
          "Status",
          "Nama Pemesan",
          "Email Akun",
          "No. HP",
          "Sekolah",
          "Alamat",
          "Jumlah Pcs",
          "Subtotal (Rp)",
          "Ongkir (Rp)",
          "Total (Rp)",
          "Tanggal Lunas",
          "Catatan Admin",
        ];
  const rows = orders.map((o) => {
    const qty = o.items.reduce((sum, it) => sum + it.qty, 0);
    return [
      o.code,
      formatDateTime(o.createdAt, lang),
      getOrderStatusLabel(o.status, lang, "admin"),
      o.nama,
      o.userEmail ?? "",
      o.telepon,
      o.sekolah,
      o.alamat,
      qty,
      o.subtotal,
      o.ongkir === null ? "" : o.ongkir,
      o.total,
      o.paidAt ? formatDateTime(o.paidAt, lang) : "",
      o.noteAdmin,
    ];
  });
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `${lang === "en" ? "orders" : "pesanan"}-buah-hati-${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function OrdersWorkspace() {
  const { lang, tr } = usePreferences();
  const { orders, loading, refreshing, error, notice, setError, setNotice, refresh, saveOrder } =
    useAdminOrders();
  const filterTabs = useMemo(() => getOrderFilterTabs(lang), [lang]);

  // Deep-link support: /admin/pesanan?status=PENDING, ?order=<id>, ?q=<keyword>.
  // Aman dibaca di initializer: AdminShell hanya merender children setelah
  // guard auth siap (ready=true), jadi komponen ini selalu mount di client —
  // tidak pernah di-render saat SSR/prerender, tanpa mismatch hidrasi.
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>(() => {
    if (typeof window === "undefined") return "ALL";
    return statusFromSearchParam() ?? "ALL";
  });
  const [datePreset, setDatePreset] = useState<DatePreset>("ALL");
  const [sortBy, setSortBy] = useState<SortBy>("NEWEST");
  const [query, setQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return queryFromSearchParam();
  });

  const [selectedId, setSelectedId] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    return orderIdFromSearchParam();
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [storeSettings, setStoreSettings] = useState<StoreSettingsDTO | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminGetStoreSettings()
      .then((s) => {
        if (!cancelled) setStoreSettings(s);
      })
      .catch(() => {
        /* fallback ke konstanta SITE di OrderInspector */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const base: Record<OrderStatusFilter, number> = {
      ALL: 0,
      PENDING: 0,
      CONFIRMED: 0,
      PAID: 0,
      REJECTED: 0,
    };
    for (const o of orders ?? []) base[o.status] += 1;
    base.ALL = orders?.length ?? 0;
    return base;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    const q = query.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;

    const list = orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (datePreset !== "ALL") {
        const ts = new Date(o.createdAt).getTime();
        if (datePreset === "TODAY" && ts < startOfToday) return false;
        if (datePreset === "7D" && ts < sevenDaysAgo) return false;
      }
      if (q) {
        const hay = [
          o.code,
          o.nama,
          o.userEmail ?? "",
          o.telepon,
          o.sekolah,
          o.alamat,
          ...o.items.map((it) => it.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "OLDEST") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === "HIGHEST") return b.total - a.total;
      if (sortBy === "LOWEST") return a.total - b.total;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [orders, statusFilter, datePreset, sortBy, query]);

  // Selection selalu valid tanpa effect: fallback ke order pertama yang
  // terlihat saat selectedId tidak ada di list (mis. filter/status berubah).
  const selectedOrder: OrderDTO | null =
    filteredOrders.find((o) => o.id === selectedId) ?? filteredOrders[0] ?? null;

  async function handleSave(
    order: OrderDTO,
    patch: Parameters<typeof saveOrder>[1],
    successMsg: string,
  ) {
    setSaving(true);
    try {
      await saveOrder(order, patch, successMsg);
    } finally {
      setSaving(false);
    }
  }

  const hasActiveFilters = statusFilter !== "ALL" || datePreset !== "ALL" || query !== "";

  return (
    <div className="space-y-5">
      {/* Page intro + refresh */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            {tr("Daftar & Detail Pesanan", "Order List & Details")}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tr(
              "Kelola status, ongkir, dan catatan pesanan masuk. Klik salah satu pesanan untuk membuka detail.",
              "Manage incoming order statuses, shipping fees, and notes. Click an order to inspect details.",
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading || filteredOrders.length === 0}
            onClick={() => downloadOrdersCsv(filteredOrders, lang)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            <DocumentIcon className="h-3.5 w-3.5" />
            {tr("Ekspor CSV", "Export CSV")}
          </button>
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={refresh}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing || loading ? tr("Memuat...", "Loading...") : tr("Segarkan", "Refresh")}
          </button>
        </div>
      </div>

      {/* Alerts */}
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
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-2xs dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label={tr("Tutup notifikasi", "Dismiss notice")}
            className="ml-4 rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-500/20 dark:hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <section
        aria-label={tr("Filter dan pencarian", "Filters and search")}
        className="rounded-2xl border border-admin-line bg-white p-4 shadow-2xs transition-colors dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Status tabs */}
          <div
            className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800/90"
            role="tablist"
            aria-label={tr("Filter status pesanan", "Filter order status")}
          >
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs dark:bg-indigo-500"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/70 dark:hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {counts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Date + Sort */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1 sm:min-w-[230px]">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(
                  "Cari kode, nama, sekolah, produk...",
                  "Search code, name, school, product...",
                )}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500 dark:focus:bg-slate-800"
              />
              {query && (
                <button
                  type="button"
                  aria-label={tr("Hapus pencarian", "Clear search")}
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label={tr("Filter rentang waktu", "Filter date range")}
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DatePreset)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:focus:border-indigo-500 dark:focus:bg-slate-800"
            >
              <option value="ALL">{tr("Semua waktu", "All time")}</option>
              <option value="TODAY">{tr("Hari ini", "Today")}</option>
              <option value="7D">{tr("7 hari terakhir", "Last 7 days")}</option>
            </select>

            <select
              aria-label={tr("Urutkan pesanan", "Sort orders")}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:focus:border-indigo-500 dark:focus:bg-slate-800"
            >
              <option value="NEWEST">{tr("Terbaru", "Newest")}</option>
              <option value="OLDEST">{tr("Terlama", "Oldest")}</option>
              <option value="HIGHEST">{tr("Total tertinggi", "Highest total")}</option>
              <option value="LOWEST">{tr("Total terendah", "Lowest total")}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Main Master-Detail Workspace */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.25fr_1fr] xl:grid-cols-[1.35fr_1fr]">
        {/* Left: Order List */}
        <section
          aria-label={tr("Daftar pesanan", "Order list")}
          className="min-w-0 overflow-hidden rounded-2xl border border-admin-line bg-white shadow-2xs transition-colors dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-admin-line bg-slate-50/80 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
            <span>
              {tr("Daftar Pesanan", "Orders")} ({filteredOrders.length})
            </span>
            <span className="hidden sm:inline">
              {tr("Klik baris untuk kelola", "Click a row to manage")}
            </span>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400 dark:text-slate-500">
              {tr("Memuat data pesanan...", "Loading orders...")}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {orders && orders.length > 0
                  ? tr(
                      "Tidak ada pesanan yang cocok dengan filter.",
                      "No orders match the current filters.",
                    )
                  : tr("Belum ada pesanan masuk.", "No orders yet.")}
              </p>
              {orders && orders.length > 0 && hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("ALL");
                    setDatePreset("ALL");
                    setQuery("");
                  }}
                  className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                >
                  {tr("Reset Filter", "Reset Filters")}
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredOrders.map((o) => {
                const isSelected = selectedOrder?.id === o.id;
                const totalQty = o.items.reduce((sum, it) => sum + it.qty, 0);
                const firstItem = o.items[0]?.name ?? "—";
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(o.id);
                        setMobileOpen(true);
                      }}
                      className={`w-full border-l-4 px-5 py-4 text-left transition-all ${
                        isSelected
                          ? "border-l-indigo-600 bg-indigo-50/65 dark:border-l-indigo-500 dark:bg-indigo-500/15"
                          : "border-l-transparent bg-white hover:bg-slate-50/80 dark:bg-transparent dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold tracking-wide ${
                                isSelected
                                  ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-300"
                                  : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                              }`}
                            >
                              {o.code}
                            </span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                              {formatShortDate(o.createdAt, lang)}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                            {o.nama}
                            {o.sekolah ? (
                              <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
                                ({o.sekolah})
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {firstItem}
                            {o.items.length > 1
                              ? lang === "en"
                                ? ` +${o.items.length - 1} more`
                                : ` +${o.items.length - 1} lainnya`
                              : ""}{" "}
                            ·{" "}
                            <span className="font-medium text-slate-600 dark:text-slate-300">
                              {totalQty} pcs
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <OrderStatusBadge
                            status={o.status}
                            label={getOrderStatusLabel(o.status, lang, "admin")}
                          />
                          <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatRupiah(o.total)}
                          </p>
                          {o.ongkir !== null && o.ongkir > 0 && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              +{tr("ongkir", "shipping")} {formatRupiah(o.ongkir)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right: Desktop Sticky Inspector */}
        <aside aria-label={tr("Inspektor pesanan", "Order inspector")} className="hidden min-w-0 lg:sticky lg:top-24 lg:block">
          {selectedOrder ? (
            <OrderInspector
              key={`${selectedOrder.id}-${selectedOrder.status}-${selectedOrder.ongkir ?? ""}-${selectedOrder.noteAdmin}`}
              order={selectedOrder}
              storeSettings={storeSettings}
              saving={saving}
              onSave={handleSave}
              onValidationError={setError}
            />
          ) : (
            <div className="rounded-2xl border border-admin-line bg-white p-10 text-center text-sm text-slate-400 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500">
              {tr(
                "Pilih pesanan di sebelah kiri untuk melihat rincian dan mengubah status.",
                "Select an order on the left to inspect details and update its status.",
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Inspector Drawer */}
      {mobileOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={
            lang === "en"
              ? `Order details ${selectedOrder.code}`
              : `Detail pesanan ${selectedOrder.code}`
          }
        >
          <button
            type="button"
            aria-label={tr("Tutup overlay detail", "Close details overlay")}
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-admin-bg p-4 dark:bg-slate-950">
            <OrderInspector
              key={`mobile-${selectedOrder.id}-${selectedOrder.status}-${selectedOrder.ongkir ?? ""}-${selectedOrder.noteAdmin}`}
              order={selectedOrder}
              storeSettings={storeSettings}
              saving={saving}
              onCloseMobile={() => setMobileOpen(false)}
              onSave={handleSave}
              onValidationError={setError}
            />
          </div>
        </div>
      )}
    </div>
  );
}
