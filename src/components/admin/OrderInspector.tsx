"use client";

import { useState } from "react";
import { invoiceUrl, type OrderDTO, type OrderStatus } from "@/lib/api";
import { formatRupiah } from "@/lib/site";
import { formatDateTime } from "@/lib/orderUi";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import { CheckCircleIcon, CloseIcon, WhatsAppIcon } from "@/components/Icons";
import type { SaveOrderPatch } from "@/lib/adminStats";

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
  onSave: (order: OrderDTO, patch: SaveOrderPatch, successMsg: string) => Promise<void>;
  onValidationError: (msg: string) => void;
}

export default function OrderInspector({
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
    const patch: SaveOrderPatch = {};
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
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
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
              className="rounded-full border border-neutral-600 p-1 text-white hover:bg-neutral-800 lg:hidden"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Customer Info */}
        <div className="rounded-lg border border-neutral-200 bg-soft p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Data Pemesan</p>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold uppercase text-white transition-colors hover:bg-emerald-700"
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

          <div className="mt-2 space-y-1.5 rounded-lg border border-neutral-200 bg-soft px-3.5 py-3 text-xs">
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
                  className="w-full rounded-l-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-normal tabular-nums text-ink disabled:bg-soft disabled:text-muted"
                />
                {!isTerminal && (
                  <button
                    type="button"
                    onClick={() => setOngkirInput("0")}
                    className="rounded-r-lg border border-l-0 border-neutral-300 bg-soft px-2.5 text-[11px] font-bold uppercase text-ink hover:bg-neutral-200"
                    title="Set gratis ongkir"
                  >
                    Gratis
                  </button>
                )}
              </div>
            </label>

            <div className="flex flex-col justify-end text-xs">
              {order.status === "PAID" && order.paidAt ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
                  <CheckCircleIcon className="h-4 w-4 shrink-0" />
                  <span>Lunas: {formatDateTime(order.paidAt)}</span>
                </div>
              ) : (
                <p className="rounded-lg border border-neutral-200 bg-soft px-3 py-2 text-muted">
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
              className="mt-1 w-full resize-none rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-normal text-ink"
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
                  className="rounded-lg bg-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-neutral-800 disabled:opacity-40"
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
                  className="rounded-lg border border-emerald-700 bg-emerald-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-emerald-800 disabled:opacity-40"
                >
                  Tandai Lunas
                </button>
              </div>
              {!confirmReject ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReject(true)}
                  className="w-full rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-promo transition-colors hover:bg-rose-50 disabled:opacity-40"
                >
                  Tolak Pesanan
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3">
                  <span className="text-xs font-medium text-rose-900">Yakin tolak pesanan {order.code}?</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold uppercase text-ink hover:bg-neutral-100"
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
                      className="rounded-lg bg-promo px-3 py-1.5 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-40"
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
                  className="rounded-lg border border-emerald-700 bg-emerald-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-emerald-800 disabled:opacity-40"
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
                  className="rounded-lg border border-ink bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-soft disabled:opacity-40"
                >
                  Simpan Ongkir / Catatan
                </button>
              </div>
              {!confirmReject ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReject(true)}
                  className="w-full rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-promo transition-colors hover:bg-rose-50 disabled:opacity-40"
                >
                  Tolak Pesanan
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3">
                  <span className="text-xs font-medium text-rose-900">Yakin tolak pesanan {order.code}?</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold uppercase text-ink hover:bg-neutral-100"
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
                      className="rounded-lg bg-promo px-3 py-1.5 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-40"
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
              className="w-full rounded-lg border border-ink bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-soft disabled:opacity-40"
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
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-bold uppercase text-ink transition-colors hover:border-ink hover:bg-soft"
          >
            Unduh Faktur PDF
          </a>
          <span className="text-[11px] text-muted">ID #{order.id}</span>
        </div>
      </div>
    </div>
  );
}