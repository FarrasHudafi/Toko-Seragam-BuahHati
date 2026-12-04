"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";
import { myOrders, invoiceUrl, ApiError, type OrderDTO } from "@/lib/api";
import { formatRupiah, waLink } from "@/lib/site";
import {
  ORDER_FILTER_TABS,
  formatDateTime,
  formatShortDate,
  type OrderStatusFilter,
} from "@/lib/orderUi";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import {
  BagIcon,
  CheckCircleIcon,
  CloseIcon,
  HeartIcon,
  SearchIcon,
  WhatsAppIcon,
} from "@/components/Icons";

function buildCustomerWaHref(order: OrderDTO): string {
  const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);
  const itemsBlock = order.items
    .map(
      (it, idx) =>
        `${idx + 1}. ${it.name}\n` +
        `   Warna: ${it.color} | Ukuran: ${it.size} | Jumlah: ${it.qty}\n` +
        `   Rp ${it.unitPrice.toLocaleString("id-ID")} x ${it.qty} = Rp ${(it.unitPrice * it.qty).toLocaleString("id-ID")}`,
    )
    .join("\n\n");

  const msg = [
    `Halo Seragam Buah Hati, saya ${order.nama}.`,
    `Kode pesanan: ${order.code}`,
    ``,
    itemsBlock,
    ``,
    `Total ${totalQty} pcs: Rp ${order.total.toLocaleString("id-ID")}`,
    ``,
    `Nama : ${order.nama}`,
    `No. HP : ${order.telepon || "(belum diisi)"}`,
    `Alamat : ${order.alamat || "(belum diisi)"}`,
    ``,
    `Mohon info rekening / cara pembayaran. Terima kasih.`,
  ].join("\n");

  return waLink(msg);
}

const PROGRESS_STEPS = [
  { key: "PENDING", label: "Pesanan Dibuat" },
  { key: "CONFIRMED", label: "Stok Dikonfirmasi" },
  { key: "PAID", label: "Lunas" },
] as const;

function OrderProgress({ status }: { status: OrderDTO["status"] }) {
  if (status === "REJECTED") {
    return (
      <div className="border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900">
        <p className="font-bold uppercase tracking-wide">Pesanan Ditolak</p>
        <p className="mt-0.5 text-rose-800">
          Silakan hubungi admin lewat WhatsApp untuk info stok atau penggantian ukuran.
        </p>
      </div>
    );
  }

  const activeIdx = status === "PAID" ? 2 : status === "CONFIRMED" ? 1 : 0;

  return (
    <div className="border border-neutral-200 bg-soft p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Status Pesanan</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {PROGRESS_STEPS.map((step, idx) => {
          const done = idx <= activeIdx;
          return (
            <div key={step.key} className="space-y-1.5">
              <div className={`h-1.5 w-full ${done ? "bg-ink" : "bg-neutral-300"}`} />
              <p className={`text-[11px] leading-tight ${done ? "font-bold text-ink" : "text-muted"}`}>
                {idx + 1}. {step.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UserOrderInspector({
  order,
  onCloseMobile,
}: {
  order: OrderDTO;
  onCloseMobile?: () => void;
}) {
  const totalQty = order.items.reduce((sum, it) => sum + it.qty, 0);

  return (
    <div className="border border-ink bg-white">
      <div className="flex items-start justify-between gap-4 bg-ink px-5 py-4 text-white">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand">Detail Pesanan</p>
          <h2 className="mt-1 truncate font-mono text-lg font-bold text-white">{order.code}</h2>
          <p className="mt-0.5 text-xs text-neutral-300">{formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <OrderStatusBadge status={order.status} label={order.statusLabel} />
          {onCloseMobile && (
            <button
              type="button"
              aria-label="Tutup detail"
              onClick={onCloseMobile}
              className="border border-neutral-600 p-1 text-white hover:bg-neutral-800 lg:hidden"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5">
        <OrderProgress status={order.status} />

        {order.noteAdmin && (
          <div className="border-l-4 border-brand bg-soft px-4 py-3 text-xs">
            <p className="font-bold uppercase tracking-wide text-ink">Catatan dari Toko</p>
            <p className="mt-1 text-body">{order.noteAdmin}</p>
          </div>
        )}

        {/* Items */}
        <div>
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Rincian Barang ({order.items.length} jenis · {totalQty} pcs)
            </p>
          </div>
          {order.items.length > 0 ? (
            <ul className="divide-y divide-neutral-100 text-sm">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{it.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {it.color || "Standar"} · Ukuran {it.size || "—"} · {it.qty} × {formatRupiah(it.unitPrice)}
                    </p>
                  </div>
                  <p className="shrink-0 font-bold tabular-nums text-ink">
                    {formatRupiah(it.unitPrice * it.qty)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-xs text-muted">Tidak ada item tercatat.</p>
          )}

          <div className="mt-2 space-y-1.5 border-t border-neutral-200 bg-soft px-3.5 py-3 text-xs">
            <div className="flex justify-between text-muted">
              <span>Subtotal barang</span>
              <span className="tabular-nums text-ink">{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Ongkos kirim</span>
              <span className="tabular-nums text-ink">
                {order.ongkir === null
                  ? "Menunggu konfirmasi"
                  : order.ongkir === 0
                    ? "Gratis"
                    : formatRupiah(order.ongkir)}
              </span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-1.5 text-sm font-bold text-ink">
              <span>Total</span>
              <span className="tabular-nums">{formatRupiah(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Shipping Info */}
        <div className="border border-neutral-200 bg-soft p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Data Pengiriman</p>
          <dl className="mt-2.5 grid grid-cols-[84px_1fr] gap-x-3 gap-y-1.5 text-xs">
            <dt className="font-bold text-muted">Nama</dt>
            <dd className="font-medium text-ink">{order.nama}</dd>
            <dt className="font-bold text-muted">No. HP</dt>
            <dd className="font-mono text-ink">{order.telepon || "—"}</dd>
            {order.sekolah && (
              <>
                <dt className="font-bold text-muted">Sekolah</dt>
                <dd className="text-ink">{order.sekolah}</dd>
              </>
            )}
            <dt className="font-bold text-muted">Alamat</dt>
            <dd className="leading-relaxed text-ink">{order.alamat || "—"}</dd>
            {order.catatan && (
              <>
                <dt className="font-bold text-muted">Catatan</dt>
                <dd className="italic text-ink">{order.catatan}</dd>
              </>
            )}
          </dl>
        </div>

        {order.status === "PAID" && order.paidAt && (
          <div className="flex items-center gap-2 border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
            <CheckCircleIcon className="h-4 w-4 shrink-0" />
            <span>Pembayaran diterima pada {formatDateTime(order.paidAt)}</span>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 gap-2.5 border-t border-neutral-200 pt-4 sm:grid-cols-2">
          <a
            href={buildCustomerWaHref(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 border border-emerald-700 bg-emerald-700 px-4 py-3 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-emerald-800"
          >
            <WhatsAppIcon className="h-4 w-4" /> Chat WhatsApp
          </a>
          <a
            href={invoiceUrl(order.code)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center border border-ink bg-white px-4 py-3 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-soft"
          >
            Unduh Faktur PDF
          </a>
        </div>
      </div>
    </div>
  );
}

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const { totalQty: bagQty, wishlist } = useStore();
  const router = useRouter();

  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    myOrders()
      .then((list) => {
        if (cancelled) return;
        setOrders(list);
        setSelectedId((prev) =>
          prev && list.some((o) => o.id === prev) ? prev : (list[0]?.id ?? null),
        );
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "Gagal memuat daftar pesanan.");
        setOrders([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const list = await myOrders();
      setOrders(list);
      setSelectedId((prev) =>
        prev && list.some((o) => o.id === prev) ? prev : (list[0]?.id ?? null),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memuat daftar pesanan.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  const counts = useMemo(() => {
    const base = {
      ALL: 0,
      PENDING: 0,
      CONFIRMED: 0,
      PAID: 0,
      REJECTED: 0,
      paidTotal: 0,
      totalPcs: 0,
    };
    if (!orders) return base;
    for (const o of orders) {
      base.ALL += 1;
      base[o.status] += 1;
      if (o.status === "PAID") base.paidTotal += o.total;
      if (o.status !== "REJECTED") {
        base.totalPcs += o.items.reduce((acc, it) => acc + it.qty, 0);
      }
    }
    return base;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (q) {
        const hay = [
          o.code,
          o.nama,
          o.sekolah,
          ...o.items.map((it) => it.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, query]);

  const selectedOrder = useMemo(() => {
    if (!filteredOrders.length) return null;
    return filteredOrders.find((o) => o.id === selectedId) ?? filteredOrders[0];
  }, [filteredOrders, selectedId]);

  const initialLoading = orders === null && !error;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 md:px-8 xl:px-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="py-4 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Beranda</Link>
        <span className="mx-1">/</span>
        <span className="text-ink">Akun Saya</span>
      </nav>

      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 pt-2 md:flex-row md:items-end">
        <div>
          <span className="inline-block border border-ink bg-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-ink">
            Akun Pelanggan
          </span>
          <h1 className="mt-2 font-display text-3xl font-black text-ink md:text-5xl">
            Halo, {user?.name}
          </h1>
          {user && <p className="mt-2 text-sm text-muted">{user.email}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={refreshing || initialLoading}
            onClick={handleRefresh}
            className="border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:border-ink hover:bg-soft disabled:opacity-50"
          >
            {refreshing || initialLoading ? "Memuat..." : "Segarkan Data"}
          </button>
          <Link
            href="/kategori/semua"
            className="hp-btn-primary border border-ink bg-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white"
          >
            Belanja Seragam
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:border-ink hover:bg-soft"
          >
            Keluar
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="mt-5 flex items-center justify-between border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Tutup error" className="ml-4 text-rose-700 hover:text-rose-950">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary & Quick Links Strip */}
      <section aria-label="Ringkasan akun" className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "PENDING" ? "ALL" : "PENDING")}
          className={`border p-4 text-left transition-colors sm:p-5 ${
            counts.PENDING > 0 ? "border-t-4 border-t-brand" : ""
          } ${
            statusFilter === "PENDING"
              ? "border-ink bg-soft"
              : "border-neutral-200 bg-white hover:border-neutral-400"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Menunggu</p>
          <p className="mt-2 font-display text-3xl font-black tabular-nums text-ink">{counts.PENDING}</p>
          <p className="mt-1 text-xs text-muted">Menunggu konfirmasi toko</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "PAID" ? "ALL" : "PAID")}
          className={`border p-4 text-left transition-colors sm:p-5 ${
            statusFilter === "PAID"
              ? "border-ink bg-soft"
              : "border-neutral-200 bg-white hover:border-neutral-400"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Pesanan Lunas</p>
          <p className="mt-2 font-display text-3xl font-black tabular-nums text-ink">{counts.PAID}</p>
          <p className="mt-1 text-xs tabular-nums text-muted">
            Total {formatRupiah(counts.paidTotal)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`border p-4 text-left transition-colors sm:p-5 ${
            statusFilter === "ALL"
              ? "border-ink bg-soft"
              : "border-neutral-200 bg-white hover:border-neutral-400"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Total Pesanan</p>
          <p className="mt-2 font-display text-3xl font-black tabular-nums text-ink">{counts.ALL}</p>
          <p className="mt-1 text-xs tabular-nums text-muted">{counts.totalPcs} pcs dipesan</p>
        </button>

        <div className="flex flex-col justify-between border border-neutral-200 bg-soft p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Akses Cepat</p>
          <div className="mt-3 space-y-2 text-xs font-bold">
            <Link href="/keranjang" className="flex items-center justify-between text-ink hover:underline">
              <span className="inline-flex items-center gap-1.5">
                <BagIcon className="h-4 w-4" /> Tas Belanja
              </span>
              <span className="tabular-nums">{bagQty} pcs</span>
            </Link>
            <Link href="/wishlist" className="flex items-center justify-between text-ink hover:underline">
              <span className="inline-flex items-center gap-1.5">
                <HeartIcon className="h-4 w-4" /> Wishlist
              </span>
              <span className="tabular-nums">{wishlist.length} item</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section aria-label="Filter riwayat pesanan" className="mt-6 border border-neutral-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter status pesanan">
            {ORDER_FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              const tabCount = counts[tab.key];
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-2 border px-3 py-2 text-xs font-bold uppercase tracking-wide transition-colors ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-neutral-200 bg-white text-ink hover:border-neutral-400"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-soft text-muted"
                    }`}
                  >
                    {tabCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[240px]">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode pesanan atau produk..."
              className="w-full border border-neutral-300 bg-white py-2 pl-9 pr-8 text-xs text-ink placeholder:text-muted"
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
        </div>
      </section>

      {/* Main Master-Detail Workspace */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
        <section aria-label="Riwayat pesanan" className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 bg-soft px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted">
            <span>Riwayat Pesanan ({filteredOrders.length})</span>
            <span className="hidden sm:inline">Pilih pesanan untuk lihat detail & invoice</span>
          </div>

          {initialLoading ? (
            <div className="py-16 text-center text-sm text-muted">Memuat riwayat pesanan...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              {orders && orders.length > 0 ? (
                <>
                  <p className="text-sm font-medium text-ink">
                    Tidak ada pesanan yang cocok dengan filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("ALL");
                      setQuery("");
                    }}
                    className="mt-3 border border-ink bg-white px-4 py-2 text-xs font-bold uppercase text-ink hover:bg-soft"
                  >
                    Reset Filter
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-ink">Belum ada pesanan yang dibuat.</p>
                  <p className="mt-1 text-xs text-muted">
                    Pilih seragam sekolah sesuai jenjang, masukkan ke tas belanja, dan kirim pesanan.
                  </p>
                  <Link
                    href="/kategori/semua"
                    className="hp-btn-primary mt-5 inline-block bg-ink px-8 py-3 text-xs font-bold uppercase text-white"
                  >
                    Mulai Belanja
                  </Link>
                </>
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
                          ? "border-l-ink bg-soft"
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
                            {firstItem}
                            {o.items.length > 1 ? ` +${o.items.length - 1} produk lainnya` : ""}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {totalQty} pcs · {o.nama}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <OrderStatusBadge status={o.status} label={o.statusLabel} />
                          <p className="text-sm font-bold tabular-nums text-ink">
                            {formatRupiah(o.total)}
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Desktop Sticky Detail */}
        <aside aria-label="Detail pesanan" className="hidden lg:sticky lg:top-24 lg:block">
          {selectedOrder ? (
            <UserOrderInspector order={selectedOrder} />
          ) : (
            <div className="border border-neutral-200 bg-white p-10 text-center text-sm text-muted">
              Pilih pesanan di sebelah kiri untuk melihat status, rincian barang, dan invoice PDF.
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Detail Drawer */}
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
          <div className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-white p-4">
            <UserOrderInspector order={selectedOrder} onCloseMobile={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
