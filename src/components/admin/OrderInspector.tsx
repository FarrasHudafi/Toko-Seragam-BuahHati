"use client";

import { useState } from "react";
import { invoiceUrl, type OrderDTO, type OrderStatus } from "@/lib/api";
import { SITE, formatRupiah } from "@/lib/site";
import { formatDateTime } from "@/lib/orderUi";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import { CheckCircleIcon, CloseIcon, ExternalIcon, WhatsAppIcon } from "@/components/Icons";
import type { SaveOrderPatch } from "@/lib/adminStats";

function customerWaUrl(order: OrderDTO): string | null {
  const digits = (order.telepon || "").replace(/\D/g, "");
  if (!digits) return null;
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;

  let text: string;
  if (order.status === "CONFIRMED" && order.ongkir !== null) {
    const ongkirLabel = order.ongkir === 0 ? "Gratis (Rp 0)" : formatRupiah(order.ongkir);
    const lines = [
      `Halo ${order.nama}, pesanan Anda di ${SITE.name} (${order.code}) sudah kami konfirmasi.`,
      ``,
      `Subtotal barang: ${formatRupiah(order.subtotal)}`,
      `Ongkos kirim: ${ongkirLabel}`,
      `Total pembayaran: ${formatRupiah(order.total)}`,
    ];
    if (order.noteAdmin.trim()) {
      lines.push(``, `Catatan admin: ${order.noteAdmin.trim()}`);
    }
    lines.push(
      ``,
      `Silakan cek detail pesanan & unduh invoice terbaru di halaman Akun Saya. Mohon konfirmasi setelah melakukan pembayaran. Terima kasih.`,
    );
    text = lines.join("\n");
  } else if (order.status === "PAID") {
    text = `Halo ${order.nama}, pembayaran untuk pesanan ${order.code} di ${SITE.name} (${formatRupiah(order.total)}) sudah kami terima (LUNAS). Terima kasih!`;
  } else {
    text = `Halo ${order.nama}, kami dari ${SITE.name} terkait pesanan ${order.code} (subtotal ${formatRupiah(order.subtotal)}).`;
  }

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
  const totalQty = order.items.reduce((sum, it) => sum + it.qty, 0);
  const qualifiesFreeShipping = totalQty >= SITE.freeShippingMinQty;

  const [ongkirInput, setOngkirInput] = useState(() => {
    if (order.ongkir !== null) return String(order.ongkir);
    if (order.status === "PENDING" && qualifiesFreeShipping) return "0";
    return "";
  });
  const [noteInput, setNoteInput] = useState(order.noteAdmin || "");
  const [confirmReject, setConfirmReject] = useState(false);

  const parsedPreviewOngkir = (() => {
    const raw = ongkirInput.trim();
    if (!raw) return order.ongkir;
    const n = Number.parseInt(raw, 10);
    return Number.isNaN(n) || n < 0 ? order.ongkir : n;
  })();
  const previewTotal = order.subtotal + (parsedPreviewOngkir ?? 0);
  const hasUnsavedOngkir =
    ongkirInput.trim() !== (order.ongkir !== null ? String(order.ongkir) : "");
  const waHref = customerWaUrl(order);
  const canSendBillingWa = order.status === "CONFIRMED" && order.ongkir !== null && Boolean(waHref);

  function parseOngkir(): number | null | "invalid" {
    const raw = ongkirInput.trim();
    if (raw === "") return null;
    const val = Number.parseInt(raw, 10);
    if (Number.isNaN(val) || val < 0) return "invalid";
    return val;
  }

  function submitUpdate(
    options: {
      status?: OrderStatus;
      includeOngkir?: boolean;
      requireOngkir?: boolean;
      note?: string;
    },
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
      if (options.requireOngkir && parsed === null) {
        onValidationError(
          `Isi nominal ongkir terlebih dahulu untuk ${order.code} (klik "Gratis" jika Rp 0).`,
        );
        return;
      }
      patch.ongkir = parsed ?? (options.status === "PAID" ? 0 : null);
    }

    patch.note_admin = options.note !== undefined ? options.note.trim() : noteInput.trim();
    void onSave(order, patch, successMsg);
  }

  const isTerminal = order.status === "PAID" || order.status === "REJECTED";

  return (
    <div className="overflow-hidden rounded-2xl border border-admin-line bg-white shadow-2xs transition-colors dark:border-slate-800 dark:bg-slate-900">
      {/* Inspector header */}
      <div className="flex items-start justify-between gap-4 border-b border-admin-line bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 px-5 py-4 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Detail Pesanan
          </p>
          <h2 className="mt-1 truncate font-mono text-lg font-extrabold text-slate-900 dark:text-white">
            {order.code}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <OrderStatusBadge status={order.status} label={order.statusLabel} />
          {onCloseMobile && (
            <button
              type="button"
              aria-label="Tutup detail"
              onClick={onCloseMobile}
              className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white lg:hidden"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Customer Info */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Data Pemesan
            </p>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white shadow-2xs transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />{" "}
                {canSendBillingWa ? "Kirim Tagihan WA" : "Hubungi WA"}
              </a>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-[84px_1fr] gap-x-3 gap-y-1.5 text-xs">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Nama</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">{order.nama}</dd>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">No. HP</dt>
            <dd className="font-mono text-slate-800 dark:text-slate-200">{order.telepon || "—"}</dd>
            {order.sekolah && (
              <>
                <dt className="font-semibold text-slate-500 dark:text-slate-400">Sekolah</dt>
                <dd className="text-slate-800 dark:text-slate-200">{order.sekolah}</dd>
              </>
            )}
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Alamat</dt>
            <dd className="leading-relaxed text-slate-800 dark:text-slate-200">
              {order.alamat || "—"}
            </dd>
            {order.catatan && (
              <>
                <dt className="font-semibold text-slate-500 dark:text-slate-400">Catatan</dt>
                <dd className="italic text-slate-700 dark:text-slate-300">{order.catatan}</dd>
              </>
            )}
          </dl>
        </div>

        {/* Items */}
        <div>
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Rincian Barang ({order.items.length} jenis · {totalQty} pcs)
            </p>
          </div>
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{it.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {it.color || "Standar"} · Ukuran {it.size || "—"} · {it.qty} ×{" "}
                    {formatRupiah(it.unitPrice)}
                  </p>
                </div>
                <p className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatRupiah(it.unitPrice * it.qty)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-2 space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Subtotal barang</span>
              <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                {formatRupiah(order.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Ongkos kirim</span>
              <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                {parsedPreviewOngkir === null
                  ? "Menunggu konfirmasi"
                  : parsedPreviewOngkir === 0
                    ? "Gratis (Rp 0)"
                    : formatRupiah(parsedPreviewOngkir)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-700 dark:text-white">
              <span>{parsedPreviewOngkir === null ? "Subtotal sementara" : "Total akhir"}</span>
              <span className="tabular-nums text-indigo-700 dark:text-indigo-400">
                {formatRupiah(previewTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Admin Controls */}
        <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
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
                  className="w-full rounded-l-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal tabular-nums text-slate-900 transition-colors focus:border-indigo-400 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-indigo-500 dark:disabled:bg-slate-800/40 dark:disabled:text-slate-500"
                />
                {!isTerminal && (
                  <button
                    type="button"
                    onClick={() => setOngkirInput("0")}
                    className="rounded-r-xl border border-l-0 border-slate-200 bg-slate-50 px-3 text-[11px] font-semibold uppercase text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300"
                    title="Set gratis ongkir"
                  >
                    Gratis
                  </button>
                )}
              </div>
              {qualifiesFreeShipping && order.status === "PENDING" && (
                <span className="mt-1 block text-[11px] font-normal text-emerald-700 dark:text-emerald-400">
                  Pesanan ≥ {SITE.freeShippingMinQty} pcs memenuhi gratis ongkir (otomatis Rp 0).
                </span>
              )}
            </label>

            <div className="flex flex-col justify-end text-xs">
              {order.status === "PAID" && order.paidAt ? (
                <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Lunas: {formatDateTime(order.paidAt)}</span>
                </div>
              ) : (
                <p className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  {order.status === "PENDING"
                    ? "Cek stok lalu konfirmasi atau langsung tandai lunas."
                    : order.status === "CONFIRMED"
                      ? "Stok terkonfirmasi. Atur ongkir lalu tandai lunas saat dibayar."
                      : "Pesanan berstatus ditolak."}
                </p>
              )}
            </div>
          </div>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Catatan Admin
            <textarea
              rows={2}
              value={noteInput}
              disabled={saving}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Contoh: Stok siap, resi JNE..., atau alasan penolakan"
              className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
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
                      { status: "CONFIRMED", includeOngkir: true, requireOngkir: true },
                      `Pesanan ${order.code} dikonfirmasi dengan ongkir.`,
                    )
                  }
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-xs shadow-indigo-600/20 transition-colors hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-600"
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
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-xs shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:opacity-40 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                >
                  Tandai Lunas
                </button>
              </div>
              {!confirmReject ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReject(true)}
                  className="w-full rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-40 dark:border-rose-500/35 dark:bg-transparent dark:text-rose-400 dark:hover:bg-rose-500/15"
                >
                  Tolak Pesanan
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/35 dark:bg-rose-500/15">
                  <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
                    Yakin tolak pesanan {order.code}?
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold uppercase text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold uppercase text-white hover:bg-rose-700 disabled:opacity-40"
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
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-xs shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:opacity-40 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                >
                  {saving ? "Menyimpan..." : "Tandai Lunas"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitUpdate(
                      { includeOngkir: true, requireOngkir: true },
                      `Ongkir & catatan ${order.code} disimpan.`,
                    )
                  }
                  className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                >
                  Simpan Ongkir / Catatan
                </button>
              </div>
              {canSendBillingWa && waHref && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-emerald-900 dark:text-emerald-200">
                      <p className="font-semibold">Ongkir & total siap dikirim ke pembeli</p>
                      <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                        {hasUnsavedOngkir
                          ? "Simpan perubahan ongkir terlebih dahulu sebelum mengirim WA."
                          : "Kirim rincian subtotal, ongkir, dan total akhir via WhatsApp."}
                      </p>
                    </div>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" /> Kirim Tagihan ke WA
                    </a>
                  </div>
                </div>
              )}
              {!confirmReject ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReject(true)}
                  className="w-full rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-40 dark:border-rose-500/35 dark:bg-transparent dark:text-rose-400 dark:hover:bg-rose-500/15"
                >
                  Tolak Pesanan
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/35 dark:bg-rose-500/15">
                  <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
                    Yakin tolak pesanan {order.code}?
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold uppercase text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold uppercase text-white hover:bg-rose-700 disabled:opacity-40"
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
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
            >
              {saving ? "Menyimpan..." : "Simpan Catatan Admin"}
            </button>
          )}
        </div>

        {/* Utility Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <a
            href={invoiceUrl(order.code)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            <ExternalIcon className="h-3.5 w-3.5" /> Unduh Faktur PDF
          </a>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            ID #{order.id}
          </span>
        </div>
      </div>
    </div>
  );
}
