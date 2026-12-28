"use client";

import { useState } from "react";
import { invoiceUrl, type OrderDTO, type OrderStatus, type StoreSettingsDTO } from "@/lib/api";
import { SITE, formatRupiah } from "@/lib/site";
import { formatDateTime, getOrderStatusLabel } from "@/lib/orderUi";
import { usePreferences } from "@/context/PreferencesContext";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import { CheckCircleIcon, CloseIcon, ExternalIcon, WhatsAppIcon } from "@/components/Icons";
import type { SaveOrderPatch } from "@/lib/adminStats";

function customerWaUrl(order: OrderDTO, storeSettings?: StoreSettingsDTO | null): string | null {
  const digits = (order.telepon || "").replace(/\D/g, "");
  if (!digits) return null;
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;

  const storeName = storeSettings?.name?.trim() || SITE.name;
  const bankInfo = storeSettings?.bankInfo?.trim() || "";

  let text: string;
  if (order.status === "CONFIRMED" && order.ongkir !== null) {
    const ongkirLabel = order.ongkir === 0 ? "Gratis (Rp 0)" : formatRupiah(order.ongkir);
    const lines = [
      `Halo ${order.nama}, pesanan Anda di ${storeName} (${order.code}) sudah kami konfirmasi.`,
      ``,
      `Subtotal barang: ${formatRupiah(order.subtotal)}`,
      `Ongkos kirim: ${ongkirLabel}`,
      `Total pembayaran: ${formatRupiah(order.total)}`,
    ];
    if (bankInfo) {
      lines.push(``, `Info pembayaran:`, bankInfo);
    }
    if (order.noteAdmin.trim()) {
      lines.push(``, `Catatan admin: ${order.noteAdmin.trim()}`);
    }
    lines.push(
      ``,
      `Silakan cek detail pesanan & unduh invoice terbaru di halaman Akun Saya. Mohon konfirmasi setelah melakukan pembayaran. Terima kasih.`,
    );
    text = lines.join("\n");
  } else if (order.status === "PAID") {
    text = `Halo ${order.nama}, pembayaran untuk pesanan ${order.code} di ${storeName} (${formatRupiah(order.total)}) sudah kami terima (LUNAS). Terima kasih!`;
  } else {
    text = `Halo ${order.nama}, kami dari ${storeName} terkait pesanan ${order.code} (subtotal ${formatRupiah(order.subtotal)}).`;
  }

  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

interface OrderInspectorProps {
  order: OrderDTO;
  storeSettings?: StoreSettingsDTO | null;
  saving: boolean;
  onCloseMobile?: () => void;
  onSave: (order: OrderDTO, patch: SaveOrderPatch, successMsg: string) => Promise<void>;
  onValidationError: (msg: string) => void;
}

export default function OrderInspector({
  order,
  storeSettings,
  saving,
  onCloseMobile,
  onSave,
  onValidationError,
}: OrderInspectorProps) {
  const { lang, tr } = usePreferences();
  const totalQty = order.items.reduce((sum, it) => sum + it.qty, 0);
  const freeShippingMinQty = storeSettings?.freeShippingMinQty ?? SITE.freeShippingMinQty;
  const qualifiesFreeShipping = totalQty >= freeShippingMinQty;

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
  const waHref = customerWaUrl(order, storeSettings);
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
        onValidationError(
          tr(
            `Nominal ongkir untuk ${order.code} tidak valid.`,
            `Invalid shipping fee amount for ${order.code}.`,
          ),
        );
        return;
      }
      if (options.requireOngkir && parsed === null) {
        onValidationError(
          tr(
            `Isi nominal ongkir terlebih dahulu untuk ${order.code} (klik "Gratis" jika Rp 0).`,
            `Please enter the shipping fee for ${order.code} first (click "Free" for Rp 0).`,
          ),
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
            {tr("Detail Pesanan", "Order Details")}
          </p>
          <h2 className="mt-1 truncate font-mono text-lg font-extrabold text-slate-900 dark:text-white">
            {order.code}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {formatDateTime(order.createdAt, lang)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <OrderStatusBadge
            status={order.status}
            label={getOrderStatusLabel(order.status, lang, "admin")}
          />
          {onCloseMobile && (
            <button
              type="button"
              aria-label={tr("Tutup detail", "Close details")}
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
              {tr("Data Pemesan", "Customer Info")}
            </p>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white shadow-2xs transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />{" "}
                {canSendBillingWa
                  ? tr("Kirim Tagihan WA", "Send WA Invoice")
                  : tr("Hubungi WA", "Message on WA")}
              </a>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-[84px_1fr] gap-x-3 gap-y-1.5 text-xs">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("Nama", "Name")}
            </dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">{order.nama}</dd>
            {order.userEmail && (
              <>
                <dt className="font-semibold text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="truncate text-slate-700 dark:text-slate-300">{order.userEmail}</dd>
              </>
            )}
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("No. HP", "Phone")}
            </dt>
            <dd className="font-mono text-slate-800 dark:text-slate-200">{order.telepon || "—"}</dd>
            {order.sekolah && (
              <>
                <dt className="font-semibold text-slate-500 dark:text-slate-400">
                  {tr("Sekolah", "School")}
                </dt>
                <dd className="text-slate-800 dark:text-slate-200">{order.sekolah}</dd>
              </>
            )}
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("Alamat", "Address")}
            </dt>
            <dd className="leading-relaxed text-slate-800 dark:text-slate-200">
              {order.alamat || "—"}
            </dd>
            {order.catatan && (
              <>
                <dt className="font-semibold text-slate-500 dark:text-slate-400">
                  {tr("Catatan", "Notes")}
                </dt>
                <dd className="italic text-slate-700 dark:text-slate-300">{order.catatan}</dd>
              </>
            )}
          </dl>
        </div>

        {/* Items */}
        <div>
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === "en"
                ? `Order Items (${order.items.length} items · ${totalQty} pcs)`
                : `Rincian Barang (${order.items.length} jenis · ${totalQty} pcs)`}
            </p>
          </div>
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{it.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {it.color || tr("Standar", "Standard")} · {tr("Ukuran", "Size")}{" "}
                    {it.size || "—"} · {it.qty} × {formatRupiah(it.unitPrice)}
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
              <span>{tr("Subtotal barang", "Items subtotal")}</span>
              <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                {formatRupiah(order.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>{tr("Ongkos kirim", "Shipping fee")}</span>
              <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
                {parsedPreviewOngkir === null
                  ? tr("Menunggu konfirmasi", "Awaiting confirmation")
                  : parsedPreviewOngkir === 0
                    ? tr("Gratis (Rp 0)", "Free (Rp 0)")
                    : formatRupiah(parsedPreviewOngkir)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-700 dark:text-white">
              <span>
                {parsedPreviewOngkir === null
                  ? tr("Subtotal sementara", "Provisional subtotal")
                  : tr("Total akhir", "Grand total")}
              </span>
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
              {tr("Ongkir (Rp)", "Shipping Fee (Rp)")}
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
                    title={tr("Set gratis ongkir", "Set free shipping")}
                  >
                    {tr("Gratis", "Free")}
                  </button>
                )}
              </div>
              {qualifiesFreeShipping && order.status === "PENDING" && (
                <span className="mt-1 block text-[11px] font-normal text-emerald-700 dark:text-emerald-400">
                  {lang === "en"
                    ? `Orders of ≥ ${freeShippingMinQty} pcs qualify for free shipping (auto Rp 0).`
                    : `Pesanan ≥ ${freeShippingMinQty} pcs memenuhi gratis ongkir (otomatis Rp 0).`}
                </span>
              )}
            </label>

            <div className="flex flex-col justify-end text-xs">
              {order.status === "PAID" && order.paidAt ? (
                <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {tr("Lunas", "Paid")}: {formatDateTime(order.paidAt, lang)}
                  </span>
                </div>
              ) : (
                <p className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  {order.status === "PENDING"
                    ? tr(
                        "Cek stok lalu konfirmasi atau langsung tandai lunas.",
                        "Verify stock then confirm or mark directly as paid.",
                      )
                    : order.status === "CONFIRMED"
                      ? tr(
                          "Stok terkonfirmasi. Atur ongkir lalu tandai lunas saat dibayar.",
                          "Stock confirmed. Adjust shipping if needed and mark paid once settled.",
                        )
                      : tr("Pesanan berstatus ditolak.", "This order has been rejected.")}
                </p>
              )}
            </div>
          </div>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {tr("Catatan Admin", "Admin Note")}
            <textarea
              rows={2}
              value={noteInput}
              disabled={saving}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={tr(
                "Contoh: Stok siap, resi JNE..., atau alasan penolakan",
                "Example: Stock ready, tracking number..., or rejection reason",
              )}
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
                      tr(
                        `Pesanan ${order.code} dikonfirmasi dengan ongkir.`,
                        `Order ${order.code} confirmed with shipping fee.`,
                      ),
                    )
                  }
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-xs shadow-indigo-600/20 transition-colors hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                >
                  {saving ? tr("Menyimpan...", "Saving...") : tr("Konfirmasi Stok", "Confirm Stock")}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitUpdate(
                      { status: "PAID", includeOngkir: true },
                      tr(
                        `Pesanan ${order.code} ditandai lunas.`,
                        `Order ${order.code} marked as paid.`,
                      ),
                    )
                  }
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-xs shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:opacity-40 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                >
                  {tr("Tandai Lunas", "Mark as Paid")}
                </button>
              </div>
              {!confirmReject ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReject(true)}
                  className="w-full rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-40 dark:border-rose-500/35 dark:bg-transparent dark:text-rose-400 dark:hover:bg-rose-500/15"
                >
                  {tr("Tolak Pesanan", "Reject Order")}
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/35 dark:bg-rose-500/15">
                  <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
                    {tr(
                      `Yakin tolak pesanan ${order.code}?`,
                      `Are you sure you want to reject ${order.code}?`,
                    )}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold uppercase text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {tr("Batal", "Cancel")}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        submitUpdate(
                          {
                            status: "REJECTED",
                            note: noteInput.trim() || tr("Ditolak admin", "Rejected by admin"),
                          },
                          tr(`Pesanan ${order.code} ditolak.`, `Order ${order.code} rejected.`),
                        )
                      }
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold uppercase text-white hover:bg-rose-700 disabled:opacity-40"
                    >
                      {tr("Ya, Tolak", "Yes, Reject")}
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
                      tr(
                        `Pesanan ${order.code} ditandai lunas.`,
                        `Order ${order.code} marked as paid.`,
                      ),
                    )
                  }
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-xs shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:opacity-40 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                >
                  {saving ? tr("Menyimpan...", "Saving...") : tr("Tandai Lunas", "Mark as Paid")}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitUpdate(
                      { includeOngkir: true, requireOngkir: true },
                      tr(
                        `Ongkir & catatan ${order.code} disimpan.`,
                        `Shipping & notes saved for ${order.code}.`,
                      ),
                    )
                  }
                  className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                >
                  {tr("Simpan Ongkir / Catatan", "Save Shipping / Note")}
                </button>
              </div>
              {canSendBillingWa && waHref && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-emerald-900 dark:text-emerald-200">
                      <p className="font-semibold">
                        {tr(
                          "Ongkir & total siap dikirim ke pembeli",
                          "Shipping & total ready to send to customer",
                        )}
                      </p>
                      <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                        {hasUnsavedOngkir
                          ? tr(
                              "Simpan perubahan ongkir terlebih dahulu sebelum mengirim WA.",
                              "Save shipping fee changes first before sending WhatsApp.",
                            )
                          : tr(
                              "Kirim rincian subtotal, ongkir, dan total akhir via WhatsApp.",
                              "Send subtotal, shipping fee, and grand total via WhatsApp.",
                            )}
                      </p>
                    </div>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />{" "}
                      {tr("Kirim Tagihan ke WA", "Send Invoice via WA")}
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
                  {tr("Tolak Pesanan", "Reject Order")}
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/35 dark:bg-rose-500/15">
                  <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
                    {tr(
                      `Yakin tolak pesanan ${order.code}?`,
                      `Are you sure you want to reject ${order.code}?`,
                    )}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmReject(false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold uppercase text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {tr("Batal", "Cancel")}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        submitUpdate(
                          {
                            status: "REJECTED",
                            note: noteInput.trim() || tr("Ditolak admin", "Rejected by admin"),
                          },
                          tr(`Pesanan ${order.code} ditolak.`, `Order ${order.code} rejected.`),
                        )
                      }
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold uppercase text-white hover:bg-rose-700 disabled:opacity-40"
                    >
                      {tr("Ya, Tolak", "Yes, Reject")}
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
              onClick={() =>
                submitUpdate(
                  {},
                  tr(
                    `Catatan admin untuk ${order.code} disimpan.`,
                    `Admin note saved for ${order.code}.`,
                  ),
                )
              }
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
            >
              {saving ? tr("Menyimpan...", "Saving...") : tr("Simpan Catatan Admin", "Save Admin Note")}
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
            <ExternalIcon className="h-3.5 w-3.5" /> {tr("Unduh Faktur PDF", "Download Invoice PDF")}
          </a>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            ID #{order.id}
          </span>
        </div>
      </div>
    </div>
  );
}
