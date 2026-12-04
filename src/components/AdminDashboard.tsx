"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  adminOrders,
  updateOrderAdmin,
  invoiceUrl,
  ApiError,
  type OrderDTO,
  type OrderStatus,
} from "@/lib/api";
import { formatRupiah } from "@/lib/site";
import {
  ORDER_FILTER_TABS,
  formatDateTime,
  formatShortDate,
  type OrderStatusFilter,
} from "@/lib/orderUi";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import { CheckCircleIcon, CloseIcon, SearchIcon, WhatsAppIcon } from "@/components/Icons";

type DatePreset = "ALL" | "TODAY" | "7D";
type SortBy = "NEWEST" | "OLDEST" | "HIGHEST" | "LOWEST";

function customerWaUrl(order: OrderDTO): string | null {
  const digits = (order.telepon || "").replace(/\D/g, "");
  if (!digits) return null;
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  const text = `Halo ${order.nama}, kami dari Seragam Buah Hati terkait pesanan ${order.code} (total ${formatRupiah(order.total)}).`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

interface OrderInspectorProps {
  order: OrderDTO;
  saving: boolean;
  onCloseMobile?: () => void;
  onSave: (
    order: OrderDTO,
    patch: { status?: OrderStatus; ongkir?: number | null; note_admin?: string },
    successMsg: string,
  ) => Promise<void>;
  onValidationError: (msg: string) => void;
}

function OrderInspector({
  order,
  saving,
  onCloseMobile,
  onSave,
  onValidationError,
}: OrderInspectorProps) {
  const [ongkirInput, setOngkirInput] = useState(
    order.ongkir !== null ? String(order.ongkir) : "",
  );
  const [noteInput, setNoteInput] = useState(order.noteAdmin || "");
  const [confirmReject, setConfirmReject] = useState(false);

  const totalQty = order.items.reduce((sum, it) => sum + it.qty, 0);
  const parsedPreviewOngkir = (() => {
    const raw = ongkirInput.trim();
    if (!raw) return order.ongkir ?? 0;
    const n = Number.parseInt(raw, 10);
    return Number.isNaN(n) || n < 0 ? 0 : n;
  })();
  const previewTotal = order.subtotal + parsedPreviewOngkir;
  const waHref = customerWaUrl(order);

  function parseOngkir(): number | null | "invalid" {
    const raw = ongkirInput.trim();
    if (raw === "") return null;
    const val = Number.parseInt(raw, 10);
    if (Number.isNaN(val) || val < 0) return "invalid";
    return val;
  }

  function submitUpdate(
    options: { status?: OrderStatus; includeOngkir?: boolean; note?: string },
    successMsg: string,
  ) {
    const patch: { status?: OrderStatus; ongkir?: number | null; note_admin?: string } = {};
    if (options.status) patch.status = options.status;

    if (options.includeOngkir) {
      const parsed = parseOngkir();
      if (parsed === "invalid") {
        onValidationError(`Nominal ongkir untuk ${order.code} tidak valid.`);
        return;
      }
      patch.ongkir = parsed ?? (options.status === "PAID" ? 0 : null);
    }

    patch.note_admin = options.note !== undefined ? options.note.trim() : noteInput.trim();
    void onSave(order, patch, successMsg);
  }

  const isTerminal = order.status === "PAID" || order.status === "REJECTED";

  return (
    <div className="border border-ink bg-white">
      {/* Inspector header */}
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
        {/* Customer Info */}
        <div className="border border-neutral-200 bg-soft p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Data Pemesan</p>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-emerald-600 bg-emerald-600 px-2.5 py-1 text-[11px] font-bold uppercase text-white transition-colors hover:bg-emerald-700"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" /> Hubungi WA
              </a>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-[84px_1fr] gap-x-3 gap-y-1.5 text-xs">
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

        {/* Items */}
        <div>
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Rincian Barang ({order.items.length} jenis · {totalQty} pcs)
            </p>
          </div>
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

          <div className="mt-2 space-y-1.5 border-t border-neutral-200 bg-soft px-3.5 py-3 text-xs">
            <div className="flex justify-between text-muted">
              <span>Subtotal barang</span>
              <span className="tabular-nums text-ink">{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Ongkos kirim</span>
              <span className="tabular-nums text-ink">
                {parsedPreviewOngkir > 0 ? formatRupiah(parsedPreviewOngkir) : "Rp 0"}
              </span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-1.5 text-sm font-bold text-ink">
              <span>Total akhir</span>
              <span className="tabular-nums">{formatRupiah(previewTotal)}</span>
            </div>
          </div>
        </div>

        {/* Admin Controls */}
        <div className="space-y-4 border-t border-neutral-200 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-ink">
              Ongkir (Rp)
              <div className="mt-1 flex">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  placeholder="0"
                  value={ongkirInput}
                  disabled={saving || isTerminal}
                  onChange={(e) => setOngkirInput(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 text-sm font-normal tabular-nums text-ink disabled:bg-soft disabled:text-muted"
                />
                {!isTerminal && (
                  <button
                    type="button"
                    onClick={() => setOngkirInput("0")}
                    className="border border-l-0 border-neutral-300 bg-soft px-2.5 text-[11px] font-bold uppercase text-ink hover:bg-neutral-200"
                    title="Set gratis ongkir"
                  >
                    Gratis
                  </button>
                )}
              </div>
            </label>

            <div className="flex flex-col justify-end text-xs">
              {order.status === "PAID" && order.paidAt ? (
                <div className="flex items-center gap-1.5 border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
                  <CheckCircleIcon className="h-4 w-4 shrink-0" />
                  <span>Lunas: {formatDateTime(order.paidAt)}</span>
                </div>
              ) : (
                <p className="border border-neutral-200 bg-soft px-3 py-2 text-muted">
                  {order.status === "PENDING"
                    ? "Cek stok lalu konfirmasi atau langsung tandai lunas."
                    : order.status === "CONFIRMED"
                      ? "Stok terkonfirmasi. Atur ongkir lalu tandai lunas saat dibayar."
                      : "Pesanan berstatus ditolak."}
                </p>
              )}
            </div>
          </div>

          <label className="block text-xs font-bold text-ink">
            Catatan Admin
            <textarea
              rows={2}
              value={noteInput}
              disabled={saving}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Contoh: Stok siap, resi JNE..., atau alasan penolakan"
              className="mt-1 w-full resize-none border border-neutral-300 bg-white px-3 py-2 text-xs font-normal text-ink"
            />
          </label>

          {/* Status transition buttons */}
          {order.status === "PENDING" && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitUpdate(
                      { status: "CONFIRMED", includeOngkir: true },
                      `Pesanan ${order.code} dikonfirmasi.`,
                    )
                  }
                  className="hp-btn-primary border border-ink bg-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white disabled:opacity-40"
                >
                  {saving ? "Menyimpan..." : "Konfirmasi Stok"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitUpdate(
                      { status: "PAID", includeOngkir: true },
                      `Pesanan ${order.code} ditandai lunas.`,
                    )
                  }
                  className="border border-emerald-700 bg-emerald-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-emerald-800 disabled:opacity-40"
                >
                  Tandai Lunas
                </button>
              </div>
              {!confirmReject ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReject(true)}
                  className="w-full border border-rose-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-promo transition-colors hover:bg-rose-50 disabled:opacity-40"
                >
                  Tolak Pesanan
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-rose-300 bg-rose-50 p-3">
                  <span className="text-xs font-medium text-rose-900">Yakin tolak pesanan {order.code}?</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold uppercase text-ink hover:bg-neutral-100"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        submitUpdate(
                          {
                            status: "REJECTED",
                            note: noteInput.trim() || "Ditolak admin",
                          },
                          `Pesanan ${order.code} ditolak.`,
                        )
                      }
                      className="bg-promo px-3 py-1.5 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-40"
                    >
                      Ya, Tolak
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {order.status === "CONFIRMED" && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitUpdate(
                      { status: "PAID", includeOngkir: true },
                      `Pesanan ${order.code} ditandai lunas.`,
                    )
                  }
                  className="border border-emerald-700 bg-emerald-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-emerald-800 disabled:opacity-40"
                >
                  {saving ? "Menyimpan..." : "Tandai Lunas"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitUpdate(
                      { includeOngkir: true },
                      `Ongkir & catatan ${order.code} disimpan.`,
                    )
                  }
                  className="border border-ink bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-soft disabled:opacity-40"
                >
                  Simpan Ongkir / Catatan
                </button>
              </div>
              {!confirmReject ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReject(true)}
                  className="w-full border border-rose-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-promo transition-colors hover:bg-rose-50 disabled:opacity-40"
                >
                  Tolak Pesanan
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-rose-300 bg-rose-50 p-3">
                  <span className="text-xs font-medium text-rose-900">Yakin tolak pesanan {order.code}?</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold uppercase text-ink hover:bg-neutral-100"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        submitUpdate(
                          {
                            status: "REJECTED",
                            note: noteInput.trim() || "Ditolak admin",
                          },
                          `Pesanan ${order.code} ditolak.`,
                        )
                      }
                      className="bg-promo px-3 py-1.5 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-40"
                    >
                      Ya, Tolak
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {isTerminal && (
            <button
              type="button"
              disabled={saving}
              onClick={() => submitUpdate({}, `Catatan admin untuk ${order.code} disimpan.`)}
              className="w-full border border-ink bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-soft disabled:opacity-40"
            >
              {saving ? "Menyimpan..." : "Simpan Catatan Admin"}
            </button>
          )}
        </div>

        {/* Utility Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
          <a
            href={invoiceUrl(order.code)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-neutral-300 bg-white px-4 py-2 text-xs font-bold uppercase text-ink transition-colors hover:border-ink hover:bg-soft"
          >
            Unduh Faktur PDF
          </a>
          <span className="text-[11px] text-muted">ID #{order.id}</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("ALL");
  const [datePreset, setDatePreset] = useState<DatePreset>("ALL");
  const [sortBy, setSortBy] = useState<SortBy>("NEWEST");
  const [query, setQuery] = useState("");

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminOrders()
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
      const list = await adminOrders();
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

  const handleSaveOrder = useCallback(
    async (
      order: OrderDTO,
      patch: { status?: OrderStatus; ongkir?: number | null; note_admin?: string },
      successMsg: string,
    ) => {
      setError(null);
      setNotice(null);
      setSaving(true);
      try {
        const updated = await updateOrderAdmin(order.id, patch);
        setOrders((prev) => (prev ? prev.map((o) => (o.id === updated.id ? updated : o)) : [updated]));
        setNotice(successMsg);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Gagal memperbarui pesanan.");
      } finally {
        setSaving(false);
      }
    },
    [],
  );

  const counts = useMemo(() => {
    const base = {
      ALL: 0,
      PENDING: 0,
      CONFIRMED: 0,
      PAID: 0,
      REJECTED: 0,
      paidRevenue: 0,
      confirmedValue: 0,
      totalQty: 0,
    };
    if (!orders) return base;
    for (const o of orders) {
      base.ALL += 1;
      base[o.status] += 1;
      if (o.status === "PAID") base.paidRevenue += o.total;
      if (o.status === "CONFIRMED") base.confirmedValue += o.total;
      if (o.status !== "REJECTED") {
        base.totalQty += o.items.reduce((acc, it) => acc + it.qty, 0);
      }
    }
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
        <span className="text-ink">Admin Panel</span>
      </nav>

      {/* Top Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 pt-2 md:flex-row md:items-end">
        <div>
          <span className="inline-block bg-brand px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-ink">
            Admin Workspace
          </span>
          <h1 className="mt-2 font-display text-3xl font-black text-ink md:text-5xl">
            Manajemen Pesanan
          </h1>
          {user && (
            <p className="mt-2 text-sm text-muted">
              Masuk sebagai <span className="font-semibold text-ink">{user.name}</span> ({user.email})
            </p>
          )}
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
            href="/"
            className="border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:border-ink hover:bg-soft"
          >
            Lihat Toko
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="border border-ink bg-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-neutral-800"
          >
            Keluar
          </button>
        </div>
      </header>

      {/* Alerts */}
      {error && (
        <div role="alert" className="mt-5 flex items-center justify-between border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Tutup error" className="ml-4 text-rose-700 hover:text-rose-950">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="mt-5 flex items-center justify-between border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Tutup notifikasi" className="ml-4 text-emerald-700 hover:text-emerald-950">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section aria-label="Ringkasan pesanan" className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Perlu Diproses</p>
          <p className="mt-2 font-display text-3xl font-black tabular-nums text-ink">{counts.PENDING}</p>
          <p className="mt-1 text-xs text-muted">Pesanan status menunggu</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "CONFIRMED" ? "ALL" : "CONFIRMED")}
          className={`border p-4 text-left transition-colors sm:p-5 ${
            statusFilter === "CONFIRMED"
              ? "border-ink bg-soft"
              : "border-neutral-200 bg-white hover:border-neutral-400"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Siap Bayar</p>
          <p className="mt-2 font-display text-3xl font-black tabular-nums text-ink">{counts.CONFIRMED}</p>
          <p className="mt-1 text-xs tabular-nums text-muted">
            Nilai {formatRupiah(counts.confirmedValue)}
          </p>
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
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Omzet Lunas</p>
          <p className="mt-2 font-display text-2xl font-black tabular-nums text-ink sm:text-3xl">
            {formatRupiah(counts.paidRevenue)}
          </p>
          <p className="mt-1 text-xs text-muted">{counts.PAID} pesanan terbayar</p>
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
          <p className="mt-1 text-xs tabular-nums text-muted">
            {counts.totalQty} pcs aktif{counts.REJECTED > 0 ? ` · ${counts.REJECTED} ditolak` : ""}
          </p>
        </button>
      </section>

      {/* Filter & Search Bar */}
      <section aria-label="Filter dan pencarian" className="mt-6 space-y-3 border border-neutral-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status tabs */}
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

          {/* Search + Date + Sort */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-[230px] flex-1">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kode, nama, sekolah, produk..."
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

            <select
              aria-label="Filter rentang waktu"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DatePreset)}
              className="border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-ink"
            >
              <option value="ALL">Semua waktu</option>
              <option value="TODAY">Hari ini</option>
              <option value="7D">7 hari terakhir</option>
            </select>

            <select
              aria-label="Urutkan pesanan"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-ink"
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
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.25fr_1fr] xl:grid-cols-[1.35fr_1fr]">
        {/* Left: Order List */}
        <section aria-label="Daftar pesanan" className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 bg-soft px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted">
            <span>Daftar Pesanan ({filteredOrders.length})</span>
            <span className="hidden sm:inline">Klik baris untuk kelola</span>
          </div>

          {initialLoading ? (
            <div className="py-16 text-center text-sm text-muted">Memuat data pesanan...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-ink">
                {orders && orders.length > 0
                  ? "Tidak ada pesanan yang cocok dengan filter."
                  : "Belum ada pesanan masuk."}
              </p>
              {orders && orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("ALL");
                    setDatePreset("ALL");
                    setQuery("");
                  }}
                  className="mt-3 border border-ink bg-white px-4 py-2 text-xs font-bold uppercase text-ink hover:bg-soft"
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
              onSave={handleSaveOrder}
              onValidationError={setError}
            />
          ) : (
            <div className="border border-neutral-200 bg-white p-10 text-center text-sm text-muted">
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
          <div className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-white p-4">
            <OrderInspector
              key={`mobile-${selectedOrder.id}-${selectedOrder.status}-${selectedOrder.ongkir ?? ""}-${selectedOrder.noteAdmin}`}
              order={selectedOrder}
              saving={saving}
              onCloseMobile={() => setMobileOpen(false)}
              onSave={handleSaveOrder}
              onValidationError={setError}
            />
          </div>
        </div>
      )}
    </div>
  );
}
