"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { useAuth } from "@/context/AuthContext";
import { myOrders, adminOrders, updateOrderAdmin, invoiceUrl, ApiError, type OrderDTO } from "@/lib/api";
import { formatRupiah, waLink } from "@/lib/site";
import { WhatsAppIcon } from "@/components/Icons";

const STATUS_STYLES: Record<string, string> = {
  PENDING:   "bg-amber-50 text-amber-800 border-amber-200",
  CONFIRMED: "bg-blue-50 text-blue-800 border-blue-200",
  PAID:      "bg-green-50 text-green-800 border-green-200",
  REJECTED:  "bg-red-50 text-red-800 border-red-200",
};

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/* ── Small action button used only in admin mode ─────────────────────── */
function ActionBtn({ label, tone = "default", onClick }: {
  label: string;
  tone?: "default" | "green" | "red";
  onClick: () => void;
}) {
  const base = "px-3 py-1.5 text-xs font-bold uppercase border transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
  const tones = {
    default: "border-neutral-300 bg-white text-ink hover:bg-neutral-50",
    green:   "border-green-300 bg-green-50 text-green-800 hover:bg-green-100",
    red:     "border-red-300 bg-red-50 text-red-700 hover:bg-red-100",
  };
  return (
    <button type="button" onClick={onClick} className={`${base} ${tones[tone]}`}>
      {label}
    </button>
  );
}

export default function AccountPage() {
  const { user, logout, ready } = useAuth();
  const isAdmin = !!user?.isAdmin;

  const [orders, setOrders]       = useState<OrderDTO[] | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const [loading, setLoading]     = useState(false);
  const [busyId, setBusyId]      = useState<number | null>(null);
  // Inline ongkir input values keyed by order id (admin only)
  const [ongkirInputs, setOngkirInputs] = useState<Record<number, string>>({});

  /* ── Fetch orders (admin vs customer) ─────────────────────────────── */
  const fetchOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const list = isAdmin ? await adminOrders() : await myOrders();
      setOrders(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memuat daftar pesanan.");
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (ready && user) fetchOrders();
  }, [ready, user, fetchOrders]);

  /* ── Admin: change order status ───────────────────────────────────── */
  async function handleStatus(order: OrderDTO, newStatus: string, extra?: Record<string, unknown>) {
    if (newStatus === "PAID") {
      // Read ongkir from inline input (default to 0)
      const raw = (ongkirInputs[order.id] ?? "").trim();
      const ongkir = raw === "" ? 0 : parseInt(raw, 10);
      if (isNaN(ongkir) || ongkir < 0) {
        setError(`Ongkir untuk ${order.code} tidak valid.`);
        return;
      }
      extra = { ...extra, ongkir };
    }
    setBusyId(order.id);
    try {
      await updateOrderAdmin(order.id, { status: newStatus, ...extra });
      // Refresh list to reflect updated total / paid_at
      const fresh = isAdmin ? await adminOrders() : await myOrders();
      setOrders(fresh);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memperbarui status.");
    } finally {
      setBusyId(null);
    }
  }

  /* ── Not logged in ────────────────────────────────────────────────── */
  if (!user) {
    return (
      <PageShell title="Akun" narrow intro="Login untuk melihat riwayat pesanan dan download invoice pembayaran.">
        <div className="space-y-4">
          {!ready ? (
            <p className="py-8 text-sm">Memuat...</p>
          ) : (
            <>
              <div className="border border-neutral-200 bg-soft p-5 text-sm text-ink">
                Anda belum login. Login atau daftar untuk mulai memesan dan tracking pembayaran.
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className="hp-btn-primary inline-block bg-ink px-8 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800">Login</Link>
                <Link href="/register" className="inline-block border border-neutral-300 bg-white px-8 py-4 text-xs font-bold uppercase text-ink hover:bg-neutral-50">Daftar akun</Link>
              </div>
            </>
          )}

          <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
            <li><Link href="/keranjang"   className="block py-4 text-ink hover:underline">Tas belanja</Link></li>
            <li><Link href="/wishlist"   className="block py-4 text-ink hover:underline">Wishlist</Link></li>
            <li><Link href="/informasi/pengiriman" className="block py-4 text-ink hover:underline">Info pengiriman</Link></li>
          </ul>
        </div>
      </PageShell>
    );
  }

  /* ── Logged in ────────────────────────────────────────────────────── */
  const sectionTitle = isAdmin ? "Semua Pesanan" : "Riwayat Pesanan";

  return (
    <PageShell title="Akun" narrow intro={`Halo, ${user.name}`}>
      <div className="space-y-8">

        {/* User info + logout */}
        <div className="flex items-center justify-between border-b border-neutral-200 pb-6">
          <div>
            <p className="text-sm text-muted">{user.email}</p>
            <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-medium capitalize ${isAdmin ? "bg-violet-50 text-violet-800" : "bg-neutral-100"}`}>
              {isAdmin ? "Admin" : "Pelanggan"}
            </span>
          </div>
          <button onClick={async () => { await logout(); window.location.href = "/login"; }} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
            Keluar
          </button>
        </div>

        {/* Orders */}
        <section aria-label={isAdmin ? "Semua pesanan" : "Riwayat pesanan"}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">{sectionTitle}</h2>
            {orders !== null && (
              <button onClick={fetchOrders} className="text-xs text-muted underline underline-offset-4 hover:text-ink">Segarkan</button>
            )}
          </div>

          {/* Order count badge for admin */}
          {isAdmin && orders && (
            <p className="mt-1 text-xs text-muted">{orders.length} pesanan total</p>
          )}

          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          {!orders && !loading && !error ? (
            <p className="py-10 text-center text-sm text-muted">Memuat...</p>
          ) : loading ? (
            <p className="py-10 text-center text-sm text-muted">Memuat...</p>
          ) : orders && orders.length === 0 ? (
            <div className="py-10 text-center">
              {isAdmin ? (
                <p className="text-sm text-muted">Belum ada pesanan masuk.</p>
              ) : (
                <>
                  <p className="text-sm text-muted">Belum ada pesanan. Mulai belanja sekarang!</p>
                  <Link href="/kategori/semua" className="hp-btn-primary mt-4 inline-block bg-ink px-8 py-3 text-xs font-bold uppercase text-white hover:bg-neutral-800">Mulai belanja</Link>
                </>
              )}
            </div>
          ) : orders ? (
            <ul className="mt-4 divide-y divide-neutral-200 border-t border-neutral-200">
              {orders.map((o) => {
                const totalQty = o.items.reduce((s, i) => s + i.qty, 0);
                return (
                  <li key={o.id} className="py-5">
                    {/* Top row: code + date on left, status badge + total on right */}
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-bold tracking-wide text-ink">{o.code}</p>
                        <p className="mt-1 text-xs text-muted">{formatDateTime(o.createdAt)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`inline-block rounded-full border px-3 py-1 text-xs font-bold ${STATUS_STYLES[o.status] ?? "bg-neutral-50 text-neutral-800 border-neutral-200"}`}>
                          {o.statusLabel}
                        </span>
                        <p className="text-sm font-bold text-ink">{formatRupiah(o.total)}</p>
                        {o.ongkir !== null && o.ongkir > 0 && (
                          <p className="text-xs text-muted">Ongkir {formatRupiah(o.ongkir)} termasuk</p>
                        )}
                      </div>
                    </div>

                    {/* RINCIAN PESANAN block */}
                    <div className="mt-4 border border-neutral-200">
                      <p className="bg-soft px-4 py-2 text-xs font-bold uppercase text-ink">Rincian Pesanan</p>
                      {o.items.length > 0 ? (
                        <>
                          <ul className="divide-y divide-neutral-100 text-sm">
                            {o.items.map((it, idx) => (
                              <li key={idx} className="px-4 py-3">
                                <p className="font-medium text-ink">{idx + 1}. {it.name}</p>
                                <p className="mt-0.5 text-xs text-muted">
                                  {it.color} · Ukuran {it.size} ×{it.qty}{" "}
                                  <span className="ml-2 font-bold text-ink">
                                    Rp {(it.unitPrice * it.qty).toLocaleString("id-ID")}
                                  </span>
                                </p>
                              </li>
                            ))}
                          </ul>
                          <div className="flex justify-between border-t border-neutral-200 bg-soft px-4 py-2.5 text-sm">
                            <span className="font-bold text-ink">Total ({totalQty} pcs)</span>
                            <span className="font-bold text-ink">{formatRupiah(o.total)}</span>
                          </div>
                        </>
                      ) : (
                        <p className="px-4 py-3 text-sm text-muted">—</p>
                      )}
                    </div>

                    {/* Customer info */}
                    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                      <dt className="font-bold text-muted">Nama</dt>
                      <dd className="text-ink">{o.nama}</dd>
                      <dt className="font-bold text-muted">No. HP</dt>
                      <dd className="text-ink">{o.telepon || "—"}</dd>
                      {o.sekolah && (
                        <>
                          <dt className="font-bold text-muted">Sekolah</dt>
                          <dd className="text-ink">{o.sekolah}</dd>
                        </>
                      )}
                      <dt className="font-bold text-muted">Alamat</dt>
                      <dd className="max-w-full text-ink">{o.alamat || "—"}</dd>
                    </dl>

                    {/* Invoice download + paid date */}
                    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-3">
                      <a
                        href={invoiceUrl(o.code)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-ink hover:bg-neutral-50"
                      >
                        Unduh faktur PDF
                      </a>

                      {/* WA direct chat — customer only */}
                      {!isAdmin && (
                        <a
                          href={(() => {
                            const totalQty = o.items.reduce((s, i) => s + i.qty, 0);
                            const itemsBlock = o.items.map(
                              (it, idx) =>
                                `${idx + 1}. ${it.name}\n` +
                                `   Warna: ${it.color} | Ukuran: ${it.size} | Jumlah: ${it.qty}\n` +
                                `   Rp ${it.unitPrice.toLocaleString("id-ID")} x ${it.qty} = Rp ${(it.unitPrice * it.qty).toLocaleString("id-ID")}`
                            ).join("\n\n");
                            const waMsg = [
                              `Halo Seragam Buah Hati, saya ${o.nama}.`,
                              `Kode pesanan: ${o.code}`,
                              ``,
                              itemsBlock,
                              ``,
                              `Total ${totalQty} pcs: Rp ${o.total.toLocaleString("id-ID")}`,
                              ``,
                              `Nama : ${o.nama}`,
                              `No. HP : ${o.telepon || "(belum diisi)"}`,
                              `Alamat : ${o.alamat || "(belum diisi)"}`,
                              ``,
                              `Mohon info rekening / cara pembayaran. Terima kasih.`,
                            ].join("\n");
                            return waLink(waMsg);
                          })()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 bg-green-600 px-4 py-2 text-xs font-bold uppercase text-white hover:bg-green-700"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5" /> Chat WA
                        </a>
                      )}

                      {o.status === "PAID" && o.paidAt && (
                        <p className="text-xs text-green-700">Dibayar: {formatDateTime(o.paidAt)}</p>
                      )}
                    </div>

                    {/* Admin note */}
                    {o.noteAdmin && (
                      <p className="mt-2 border-l-2 border-neutral-300 pl-3 text-xs text-muted">Catatan admin: {o.noteAdmin}</p>
                    )}

                    {/* ── Admin action buttons ─────────────────────────── */}
                  {isAdmin && (
                    <div className="mt-4 space-y-2 border-t border-neutral-100 pt-3">
                      {busyId === o.id ? (
                        <span className="py-1.5 text-xs text-muted">Memproses...</span>
                      ) : (
                        <>
                          {/* PENDING: confirm OR mark paid directly */}
                          {o.status === "PENDING" && (
                            <div className="flex flex-wrap items-center gap-2">
                              <ActionBtn label="✓ Konfirmasi stok" tone="green" onClick={() => handleStatus(o, "CONFIRMED")} />
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-muted">Ongkir</span>
                                <input
                                  type="number" min={0} placeholder="0"
                                  value={ongkirInputs[o.id] ?? ""}
                                  onChange={(e) => setOngkirInputs((prev) => ({ ...prev, [o.id]: e.target.value }))}
                                  className="w-24 border border-neutral-300 bg-white px-2 py-1.5 text-xs text-ink"
                                />
                                <span className="text-xs text-muted">Rp</span>
                                <ActionBtn label="✓ Tandai Lunas" tone="green" onClick={() => handleStatus(o, "PAID")} />
                              </div>
                              <ActionBtn label="✕ Tolak" tone="red" onClick={() => handleStatus(o, "REJECTED", { note_admin: `Ditolak admin` })} />
                            </div>
                          )}

                          {/* CONFIRMED: mark paid or reject */}
                          {o.status === "CONFIRMED" && (
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-muted">Ongkir</span>
                                <input
                                  type="number" min={0} placeholder="0"
                                  value={ongkirInputs[o.id] ?? ""}
                                  onChange={(e) => setOngkirInputs((prev) => ({ ...prev, [o.id]: e.target.value }))}
                                  className="w-24 border border-neutral-300 bg-white px-2 py-1.5 text-xs text-ink"
                                />
                                <span className="text-xs text-muted">Rp</span>
                              </div>
                              <ActionBtn label="✓ Tandai Lunas" tone="green" onClick={() => handleStatus(o, "PAID")} />
                              <ActionBtn label="✕ Tolak" tone="red" onClick={() => handleStatus(o, "REJECTED", { note_admin: `Ditolak admin` })} />
                            </div>
                          )}

                          {/* Terminal states */}
                          {(o.status === "PAID" || o.status === "REJECTED") && (
                            <span className="py-1.5 text-xs text-muted">—</span>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
            </ul>
          ) : null}
        </section>

        {/* Quick links */}
        <ul className="divide-y divide-neutral-200 border-t border-neutral-200">
          {!isAdmin && <li><Link href="/keranjang" className="block py-4 text-sm text-ink hover:underline">Tas belanja</Link></li>}
          <li><Link href="/wishlist"  className="block py-4 text-sm text-ink hover:underline">Wishlist</Link></li>
        </ul>

      </div>
    </PageShell>
  );
}
