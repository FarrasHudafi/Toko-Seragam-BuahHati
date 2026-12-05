"use client";

import { useMemo, useState } from "react";
import type { OrderDTO } from "@/lib/api";
import { formatRupiah } from "@/lib/site";
import {
  ORDER_FILTER_TABS,
  formatShortDate,
  type OrderStatusFilter,
} from "@/lib/orderUi";
import { useAdminOrders } from "@/lib/adminStats";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import OrderInspector from "@/components/admin/OrderInspector";
import { CloseIcon, RefreshIcon, SearchIcon } from "@/components/Icons";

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

export default function OrdersWorkspace() {
  const { orders, loading, refreshing, error, notice, setError, setNotice, refresh, saveOrder } =
    useAdminOrders();

  // Deep-link support: /admin/pesanan?status=PENDING (dari KPI card Overview).
  // Aman dibaca di initializer: AdminShell hanya merender children setelah
  // guard auth siap (ready=true), jadi komponen ini selalu mount di client —
  // tidak pernah di-render saat SSR/prerender, tanpa mismatch hidrasi.
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>(() => {
    if (typeof window === "undefined") return "ALL";
    return statusFromSearchParam() ?? "ALL";
  });
  const [datePreset, setDatePreset] = useState<DatePreset>("ALL");
  const [sortBy, setSortBy] = useState<SortBy>("NEWEST");
  const [query, setQuery] = useState("");

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [saving, setSaving] = useState(false);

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
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="max-w-2xl text-sm text-muted">
            Kelola status, ongkir, dan catatan pesanan masuk. Klik salah satu pesanan untuk
            membuka detail.
          </p>
        </div>
        <button
          type="button"
          disabled={refreshing || loading}
          onClick={refresh}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:border-ink hover:bg-soft disabled:opacity-50"
        >
          <RefreshIcon className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing || loading ? "Memuat..." : "Segarkan"}
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div role="alert" className="flex items-center justify-between rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Tutup error" className="ml-4 text-rose-700 hover:text-rose-950">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center justify-between rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Tutup notifikasi" className="ml-4 text-emerald-700 hover:text-emerald-950">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <section aria-label="Filter dan pencarian" className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status tabs */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter status pesanan">
            {ORDER_FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wide transition-colors ${
                    active
                      ? "bg-ink text-white"
                      : "bg-soft text-ink hover:bg-neutral-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-white text-muted"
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
            <div className="relative min-w-[230px] flex-1">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kode, nama, sekolah, produk..."
                className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-9 pr-8 text-xs text-ink placeholder:text-muted"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Hapus pencarian"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter rentang waktu"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DatePreset)}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-ink"
            >
              <option value="ALL">Semua waktu</option>
              <option value="TODAY">Hari ini</option>
              <option value="7D">7 hari terakhir</option>
            </select>

            <select
              aria-label="Urutkan pesanan"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-ink"
            >
              <option value="NEWEST">Terbaru</option>
              <option value="OLDEST">Terlama</option>
              <option value="HIGHEST">Total tertinggi</option>
              <option value="LOWEST">Total terendah</option>
            </select>
          </div>
        </div>
      </section>

      {/* Main Master-Detail Workspace */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.25fr_1fr] xl:grid-cols-[1.35fr_1fr]">
        {/* Left: Order List */}
        <section aria-label="Daftar pesanan" className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-neutral-200 bg-soft px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted">
            <span>Daftar Pesanan ({filteredOrders.length})</span>
            <span className="hidden sm:inline">Klik baris untuk kelola</span>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-muted">Memuat data pesanan...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-ink">
                {orders && orders.length > 0
                  ? "Tidak ada pesanan yang cocok dengan filter."
                  : "Belum ada pesanan masuk."}
              </p>
              {orders && orders.length > 0 && hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("ALL");
                    setDatePreset("ALL");
                    setQuery("");
                  }}
                  className="mt-3 rounded-lg border border-ink bg-white px-4 py-2 text-xs font-bold uppercase text-ink hover:bg-soft"
                >
                  Reset Filter
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200">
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
                      className={`w-full border-l-4 px-4 py-4 text-left transition-colors ${
                        isSelected
                          ? "border-l-brand bg-soft"
                          : "border-l-transparent bg-white hover:bg-neutral-50"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold tracking-wide text-ink">
                              {o.code}
                            </span>
                            <span className="text-xs text-muted">· {formatShortDate(o.createdAt)}</span>
                          </div>
                          <p className="mt-1 truncate text-sm font-bold text-ink">
                            {o.nama}
                            {o.sekolah ? (
                              <span className="ml-2 font-normal text-muted">({o.sekolah})</span>
                            ) : null}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {firstItem}
                            {o.items.length > 1 ? ` +${o.items.length - 1} lainnya` : ""} · {totalQty} pcs
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <OrderStatusBadge status={o.status} label={o.statusLabel} />
                          <p className="text-sm font-bold tabular-nums text-ink">
                            {formatRupiah(o.total)}
                          </p>
                          {o.ongkir !== null && o.ongkir > 0 && (
                            <span className="text-[11px] text-muted">
                              +ongkir {formatRupiah(o.ongkir)}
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
        <aside aria-label="Inspektor pesanan" className="hidden lg:sticky lg:top-24 lg:block">
          {selectedOrder ? (
            <OrderInspector
              key={`${selectedOrder.id}-${selectedOrder.status}-${selectedOrder.ongkir ?? ""}-${selectedOrder.noteAdmin}`}
              order={selectedOrder}
              saving={saving}
              onSave={handleSave}
              onValidationError={setError}
            />
          ) : (
            <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-sm text-muted shadow-sm">
              Pilih pesanan di sebelah kiri untuk melihat rincian dan mengubah status.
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
          aria-label={`Detail pesanan ${selectedOrder.code}`}
        >
          <button
            type="button"
            aria-label="Tutup overlay detail"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-soft p-4">
            <OrderInspector
              key={`mobile-${selectedOrder.id}-${selectedOrder.status}-${selectedOrder.ongkir ?? ""}-${selectedOrder.noteAdmin}`}
              order={selectedOrder}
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