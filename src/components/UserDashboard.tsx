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
  CheckIcon,
  ClockIcon,
  CloseIcon,
  HeartIcon,
  ListIcon,
  LogOutIcon,
  RefreshIcon,
  SearchIcon,
  WalletIcon,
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

  const costLines =
    order.ongkir === null
      ? [`Subtotal ${totalQty} pcs: Rp ${order.subtotal.toLocaleString("id-ID")} (belum termasuk ongkir)`]
      : [
          `Subtotal (${totalQty} pcs): Rp ${order.subtotal.toLocaleString("id-ID")}`,
          `Ongkos kirim: ${order.ongkir === 0 ? "Gratis" : `Rp ${order.ongkir.toLocaleString("id-ID")}`}`,
          `Total pembayaran: Rp ${order.total.toLocaleString("id-ID")}`,
        ];

  const msg = [
    `Halo Seragam Buah Hati, saya ${order.nama}.`,
    `Kode pesanan: ${order.code}`,
    ``,
    itemsBlock,
    ``,
    ...costLines,
    ``,
    `Nama : ${order.nama}`,
    `No. HP : ${order.telepon || "(belum diisi)"}`,
    `Alamat : ${order.alamat || "(belum diisi)"}`,
    ``,
    order.ongkir === null
      ? `Mohon konfirmasi ongkir dan info rekening / cara pembayaran. Terima kasih.`
      : `Mohon info rekening / konfirmasi pembayaran. Terima kasih.`,
  ].join("\n");

  return waLink(msg);
}

function initialsOf(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase() || "?";
}

const PROGRESS_STEPS = [
  { key: "PENDING", label: "Pesanan Dibuat" },
  { key: "CONFIRMED", label: "Stok & Ongkir Siap" },
  { key: "PAID", label: "Lunas" },
] as const;

function OrderProgress({ status }: { status: OrderDTO["status"] }) {
  if (status === "REJECTED") {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
        <p className="font-bold">Pesanan ditolak</p>
        <p className="mt-0.5 text-rose-800">
          Silakan hubungi admin lewat WhatsApp untuk info stok atau penggantian ukuran.
        </p>
      </div>
    );
  }

  const activeIdx = status === "PAID" ? 2 : status === "CONFIRMED" ? 1 : 0;

  return (
    <div className="rounded-xl bg-soft p-4">
      <p className="text-xs font-semibold text-muted">Status pesanan</p>
      <ol className="mt-3 flex items-start">
        {PROGRESS_STEPS.map((step, idx) => {
          const done = idx <= activeIdx;
          const isCurrent = idx === activeIdx;
          const isPast = idx < activeIdx;
          const isLast = idx === PROGRESS_STEPS.length - 1;
          return (
            <li key={step.key} className="relative flex-1">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[calc(50%+20px)] right-[calc(-50%+20px)] top-3.5 h-0.5 rounded-full ${
                    idx < activeIdx ? "bg-ink" : "bg-neutral-300"
                  }`}
                />
              )}
              <span
                className={`relative mx-auto grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold ${
                  isPast
                    ? "bg-ink text-white"
                    : isCurrent
                      ? "bg-brand text-ink ring-4 ring-brand/30"
                      : "border-2 border-neutral-300 bg-white text-muted"
                }`}
              >
                {isPast ? <CheckIcon className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <p
                className={`mt-2 text-center text-[11px] leading-tight ${
                  isCurrent ? "font-bold text-ink" : done ? "font-medium text-body" : "text-muted"
                }`}
              >
                {step.label}
              </p>
            </li>
          );
        })}
      </ol>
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
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-4 bg-ink px-5 py-4 text-white">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-brand">Detail pesanan</p>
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
              className="rounded-full border border-neutral-600 p-1.5 text-white transition-colors hover:bg-neutral-800 lg:hidden"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5">
        <OrderProgress status={order.status} />

        {order.status === "CONFIRMED" && order.ongkir !== null && (
          <div
            role="status"
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs text-indigo-950"
          >
            <p className="font-bold">Ongkos kirim telah dikonfirmasi admin</p>
            <p className="mt-1 leading-relaxed text-indigo-900">
              Ongkir ditetapkan{" "}
              <span className="font-semibold">
                {order.ongkir === 0 ? "Gratis (Rp 0)" : formatRupiah(order.ongkir)}
              </span>
              . Total pembayaran Anda menjadi{" "}
              <span className="font-bold">{formatRupiah(order.total)}</span> (invoice PDF sudah
              otomatis terupdate). Silakan lakukan pembayaran dan konfirmasi lewat WhatsApp.
            </p>
          </div>
        )}

        {order.status === "PENDING" && order.ongkir === null && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <p className="font-bold">Menunggu konfirmasi stok &amp; ongkir</p>
            <p className="mt-1 leading-relaxed text-amber-900">
              Admin akan menghitung ongkos kirim berdasarkan alamat Anda. Total di bawah masih
              berupa subtotal barang.
            </p>
          </div>
        )}

        {order.noteAdmin && (
          <div className="rounded-xl border-l-4 border-brand bg-soft px-4 py-3 text-xs">
            <p className="font-bold text-ink">Catatan dari toko</p>
            <p className="mt-1 text-body">{order.noteAdmin}</p>
          </div>
        )}

        {/* Items */}
        <div>
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
            <p className="text-xs font-semibold text-muted">
              Rincian barang ({order.items.length} jenis · {totalQty} pcs)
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

          <div className="mt-2 space-y-1.5 rounded-xl bg-soft px-3.5 py-3 text-xs">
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
              <span>{order.ongkir === null ? "Subtotal sementara" : "Total tagihan"}</span>
              <span className="tabular-nums">{formatRupiah(order.total)}</span>
            </div>
            {order.ongkir === null && (
              <p className="text-[11px] text-muted">
                *Belum termasuk ongkos kirim (menunggu konfirmasi admin).
              </p>
            )}
          </div>
        </div>

        {/* Shipping Info */}
        <div className="rounded-xl bg-soft p-4">
          <p className="text-xs font-semibold text-muted">Data pengiriman</p>
          <dl className="mt-2.5 grid grid-cols-[84px_1fr] gap-x-3 gap-y-1.5 text-xs">
            <dt className="font-semibold text-muted">Nama</dt>
            <dd className="font-medium text-ink">{order.nama}</dd>
            <dt className="font-semibold text-muted">No. HP</dt>
            <dd className="font-mono text-ink">{order.telepon || "—"}</dd>
            {order.sekolah && (
              <>
                <dt className="font-semibold text-muted">Sekolah</dt>
                <dd className="text-ink">{order.sekolah}</dd>
              </>
            )}
            <dt className="font-semibold text-muted">Alamat</dt>
            <dd className="leading-relaxed text-ink">{order.alamat || "—"}</dd>
            {order.catatan && (
              <>
                <dt className="font-semibold text-muted">Catatan</dt>
                <dd className="italic text-ink">{order.catatan}</dd>
              </>
            )}
          </dl>
        </div>

        {order.status === "PAID" && order.paidAt && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
            <CheckCircleIcon className="h-4 w-4 shrink-0" />
            <span>Pembayaran diterima pada {formatDateTime(order.paidAt)}</span>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 gap-2.5 border-t border-neutral-100 pt-4 sm:grid-cols-2">
          <a
            href={buildCustomerWaHref(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <WhatsAppIcon className="h-4 w-4" /> Chat WhatsApp
          </a>
          <a
            href={invoiceUrl(order.code)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-ink bg-white px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-soft"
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

  const handleRefresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    setError(null);
    try {
      const list = await myOrders();
      setOrders(list);
      setSelectedId((prev) =>
        prev && list.some((o) => o.id === prev) ? prev : (list[0]?.id ?? null),
      );
    } catch (err) {
      if (!silent) {
        setError(err instanceof ApiError ? err.message : "Gagal memuat daftar pesanan.");
      }
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  // Auto-refresh ringan agar pembaruan ongkir & status dari admin cepat terlihat
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void handleRefresh(true);
      }
    }, 25_000);

    const onFocus = () => {
      if (document.visibilityState === "visible") {
        void handleRefresh(true);
      }
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
    };
  }, [handleRefresh]);

  const confirmedWithOngkir = useMemo(
    () => (orders ?? []).filter((o) => o.status === "CONFIRMED" && o.ongkir !== null),
    [orders],
  );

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
  const busy = refreshing || initialLoading;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 md:px-8 xl:px-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="py-4 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Beranda</Link>
        <span className="mx-1">/</span>
        <span className="text-ink">Akun Saya</span>
      </nav>

      {/* Greeting */}
      <header className="flex flex-col justify-between gap-6 pb-2 pt-2 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand font-display text-xl font-black text-ink"
          >
            {initialsOf(user?.name)}
          </div>
          <div>
            <p className="text-sm font-medium text-muted">Akun pelanggan</p>
            <h1 className="font-display text-3xl font-black text-ink md:text-4xl">
              Halo, {user?.name}
            </h1>
            {user && <p className="mt-0.5 text-sm text-muted">{user.email}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRefresh(false)}
            className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-soft disabled:opacity-50"
          >
            <RefreshIcon className={`h-4 w-4 ${busy ? "motion-safe:animate-spin" : ""}`} />
            {busy ? "Memuat..." : "Segarkan"}
          </button>
          <Link
            href="/kategori/semua"
            className="hp-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white"
          >
            <BagIcon className="h-4 w-4" /> Belanja Seragam
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
          >
            <LogOutIcon className="h-4 w-4" /> Keluar
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="mt-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Tutup error" className="ml-4 rounded-full p-1 text-rose-700 hover:text-rose-950">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {confirmedWithOngkir.length > 0 && (
        <div
          role="status"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3.5 text-sm text-indigo-950"
        >
          <div>
            <p className="font-bold">
              {confirmedWithOngkir.length === 1
                ? `Ongkir pesanan ${confirmedWithOngkir[0].code} sudah dikonfirmasi admin`
                : `Ada ${confirmedWithOngkir.length} pesanan yang ongkirnya sudah dikonfirmasi admin`}
            </p>
            <p className="mt-0.5 text-xs text-indigo-900">
              Total tagihan dan invoice PDF sudah diperbarui. Silakan cek rincian dan lanjutkan
              pembayaran.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("CONFIRMED");
              setSelectedId(confirmedWithOngkir[0].id);
            }}
            className="rounded-full bg-indigo-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-800"
          >
            Lihat Tagihan
          </button>
        </div>
      )}

      {/* Summary & Quick Links */}
      <section aria-label="Ringkasan akun" className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "PENDING" ? "ALL" : "PENDING")}
          className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
            statusFilter === "PENDING" ? "border-ink bg-soft" : "border-neutral-200"
          }`}
        >
          <span
            className={`grid h-10 w-10 place-items-center rounded-full ${
              counts.PENDING > 0 ? "bg-brand text-ink" : "bg-soft text-body"
            }`}
          >
            <ClockIcon className="h-5 w-5" />
          </span>
          <p className="mt-4 text-sm font-medium text-muted">Menunggu</p>
          <p className="mt-1 font-display text-3xl font-black tabular-nums text-ink">{counts.PENDING}</p>
          <p className="mt-1 text-xs text-muted">Menunggu konfirmasi toko</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "PAID" ? "ALL" : "PAID")}
          className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
            statusFilter === "PAID" ? "border-ink bg-soft" : "border-neutral-200"
          }`}
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-body">
            <WalletIcon className="h-5 w-5" />
          </span>
          <p className="mt-4 text-sm font-medium text-muted">Pesanan lunas</p>
          <p className="mt-1 font-display text-3xl font-black tabular-nums text-ink">{counts.PAID}</p>
          <p className="mt-1 text-xs tabular-nums text-muted">Total {formatRupiah(counts.paidTotal)}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
            statusFilter === "ALL" ? "border-ink bg-soft" : "border-neutral-200"
          }`}
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-soft text-body">
            <ListIcon className="h-5 w-5" />
          </span>
          <p className="mt-4 text-sm font-medium text-muted">Total pesanan</p>
          <p className="mt-1 font-display text-3xl font-black tabular-nums text-ink">{counts.ALL}</p>
          <p className="mt-1 text-xs tabular-nums text-muted">{counts.totalPcs} pcs dipesan</p>
        </button>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-ink">Akses cepat</p>
          <div className="mt-3 space-y-1 text-sm font-medium">
            <Link
              href="/keranjang"
              className="-mx-2 flex items-center justify-between rounded-lg px-2 py-1.5 text-body transition-colors hover:bg-soft hover:text-ink"
            >
              <span className="inline-flex items-center gap-2">
                <BagIcon className="h-4 w-4 text-muted" /> Tas belanja
              </span>
              <span className="tabular-nums text-muted">{bagQty} pcs</span>
            </Link>
            <Link
              href="/wishlist"
              className="-mx-2 flex items-center justify-between rounded-lg px-2 py-1.5 text-body transition-colors hover:bg-soft hover:text-ink"
            >
              <span className="inline-flex items-center gap-2">
                <HeartIcon className="h-4 w-4 text-muted" /> Wishlist
              </span>
              <span className="tabular-nums text-muted">{wishlist.length} item</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Filter & Search */}
      <section aria-label="Filter riwayat pesanan" className="mt-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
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
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-ink text-white"
                      : "text-body hover:bg-soft hover:text-ink"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-soft text-muted"
                    }`}
                  >
                    {tabCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full min-w-[240px] lg:w-auto">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode pesanan atau produk..."
              className="w-full rounded-full border border-neutral-300 bg-white py-2.5 pl-10 pr-9 text-sm text-ink transition-colors placeholder:text-muted focus:border-ink"
            />
            {query && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted hover:text-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Master-Detail Workspace */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
        <section aria-label="Riwayat pesanan" className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
            <p className="text-sm font-bold text-ink">
              Riwayat pesanan{" "}
              <span className="ml-1 rounded-full bg-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-muted">
                {filteredOrders.length}
              </span>
            </p>
            <span className="hidden text-xs text-muted sm:inline">Pilih pesanan untuk lihat detail & invoice</span>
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
                    className="mt-4 rounded-full border border-ink bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-soft"
                  >
                    Reset filter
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
                    className="hp-btn-primary mt-6 inline-block rounded-full px-8 py-3 text-sm font-semibold text-white"
                  >
                    Mulai Belanja
                  </Link>
                </>
              )}
            </div>
          ) : (
            <ul className="space-y-1.5 p-2">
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
                      className={`w-full rounded-xl px-4 py-3.5 text-left transition-colors ${
                        isSelected
                          ? "bg-soft ring-1 ring-inset ring-neutral-200"
                          : "hover:bg-neutral-50"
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
                          {o.status === "CONFIRMED" && o.ongkir !== null && (
                            <p className="mt-1 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                              Ongkir: {o.ongkir === 0 ? "Gratis" : formatRupiah(o.ongkir)} · Siap
                              dibayar
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <OrderStatusBadge status={o.status} label={o.statusLabel} />
                          <p className="text-sm font-bold tabular-nums text-ink">
                            {formatRupiah(o.total)}
                          </p>
                          {o.ongkir === null && o.status === "PENDING" && (
                            <span className="text-[11px] text-muted">belum termasuk ongkir</span>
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

        {/* Desktop Sticky Detail */}
        <aside aria-label="Detail pesanan" className="hidden lg:sticky lg:top-24 lg:block">
          {selectedOrder ? (
            <UserOrderInspector order={selectedOrder} />
          ) : (
            <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-muted shadow-sm">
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
          <div className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-soft p-4">
            <UserOrderInspector order={selectedOrder} onCloseMobile={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}