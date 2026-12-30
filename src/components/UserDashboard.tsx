"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { useStore } from "@/context/StoreContext";
import { usePreferences, type ShopLang } from "@/context/PreferencesContext";
import type { CategoryId, Product } from "@/data/catalog";
import { myOrders, invoiceUrl, ApiError, type OrderDTO, type OrderStatus } from "@/lib/api";
import { formatRupiah, SITE, waLink } from "@/lib/site";
import {
  STOREFRONT_FILTER_TABS,
  STOREFRONT_STATUS_META,
  formatDateTime,
  formatShortDate,
  type OrderStatusFilter,
} from "@/lib/orderUi";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import ProductImage from "@/components/ProductImage";
import {
  BagIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  CopyIcon,
  DocumentIcon,
  HeartIcon,
  ListIcon,
  LogOutIcon,
  MailIcon,
  PinIcon,
  RefreshIcon,
  RulerIcon,
  SearchIcon,
  TruckIcon,
  UserIcon,
  WalletIcon,
  WhatsAppIcon,
} from "@/components/Icons";

type AccountTab = "pesanan" | "profil" | "bantuan";

const smoothEase = [0.22, 1, 0.36, 1] as const;

const CATEGORY_CARDS: Array<{
  id: CategoryId;
  title: { id: string; en: string };
  subtitle: { id: string; en: string };
  image: string;
  href: string;
}> = [
  {
    id: "sd",
    title: { id: "Seragam SD", en: "Elementary (SD)" },
    subtitle: { id: "Merah putih harian", en: "Daily red & white" },
    image: "/images/Frame.png",
    href: "/kategori/sd",
  },
  {
    id: "smp",
    title: { id: "Seragam SMP", en: "Junior High (SMP)" },
    subtitle: { id: "Putih biru lengkap", en: "Complete white & navy" },
    image: "/images/Frame2.png",
    href: "/kategori/smp",
  },
  {
    id: "sma",
    title: { id: "Seragam SMA / SMK", en: "High School (SMA / SMK)" },
    subtitle: { id: "Putih abu-abu rapi", en: "Crisp white & grey" },
    image: "/images/Frame3.png",
    href: "/kategori/sma",
  },
  {
    id: "pramuka",
    title: { id: "Pramuka & Batik", en: "Scouts & Batik" },
    subtitle: { id: "Siaga, penggalang, olahraga", en: "Scout sets & sportswear" },
    image: "/images/Frame4.png",
    href: "/kategori/pramuka",
  },
];

const STATUS_LABEL_EN: Record<OrderStatus, string> = {
  PENDING: "Awaiting shipping",
  CONFIRMED: "Ready to pay",
  PAID: "Paid",
  REJECTED: "Rejected",
};

const FILTER_LABEL_EN: Record<OrderStatusFilter, string> = {
  ALL: "All",
  PENDING: "Awaiting shipping",
  CONFIRMED: "Ready to pay",
  PAID: "Paid",
  REJECTED: "Rejected",
};

function getStatusLabel(status: OrderStatus, lang: ShopLang): string {
  return lang === "en" ? STATUS_LABEL_EN[status] : STOREFRONT_STATUS_META[status].label;
}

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
      ? [
          `Subtotal ${totalQty} pcs: Rp ${order.subtotal.toLocaleString("id-ID")} (belum termasuk ongkir)`,
        ]
      : [
          `Subtotal (${totalQty} pcs): Rp ${order.subtotal.toLocaleString("id-ID")}`,
          `Ongkos kirim: ${order.ongkir === 0 ? "Gratis" : `Rp ${order.ongkir.toLocaleString("id-ID")}`}`,
          `Total: Rp ${order.total.toLocaleString("id-ID")}`,
        ];

  let closingLine: string;
  if (order.status === "REJECTED") {
    closingLine =
      "Pesanan ini berstatus ditolak. Mohon info ketersediaan stok atau alternatif ukuran yang tersedia. Terima kasih.";
  } else if (order.status === "PAID") {
    closingLine =
      "Pesanan ini sudah lunas. Mohon info status pengemasan atau nomor resi pengiriman. Terima kasih.";
  } else if (order.status === "CONFIRMED") {
    closingLine =
      order.ongkir === null
        ? "Pesanan sudah dikonfirmasi. Mohon info ongkir, nomor rekening, dan cara pembayaran. Terima kasih."
        : "Ongkir sudah dikonfirmasi. Mohon info nomor rekening untuk transfer dan konfirmasi pembayaran. Terima kasih.";
  } else {
    closingLine =
      "Mohon konfirmasi ketersediaan stok, ongkos kirim, dan cara pembayaran. Terima kasih.";
  }

  const msg = [
    `Halo Seragam Buah Hati, saya ${order.nama}.`,
    `Kode pesanan: ${order.code}`,
    "",
    itemsBlock,
    "",
    ...costLines,
    "",
    `Nama : ${order.nama}`,
    `No. HP : ${order.telepon || "(belum diisi)"}`,
    `Alamat : ${order.alamat || "(belum diisi)"}`,
    "",
    closingLine,
  ].join("\n");

  return waLink(msg);
}

function getOrderTotalLabel(order: OrderDTO, lang: ShopLang): string {
  if (order.status === "PAID") return lang === "en" ? "Total paid" : "Total dibayar";
  if (order.status === "REJECTED") return lang === "en" ? "Order value" : "Nilai pesanan";
  if (order.ongkir === null) return lang === "en" ? "Provisional subtotal" : "Subtotal sementara";
  return lang === "en" ? "Total due" : "Total tagihan";
}

function getWaActionLabel(order: OrderDTO, lang: ShopLang): string {
  if (order.status === "CONFIRMED") return lang === "en" ? "Pay via WhatsApp" : "Bayar via WhatsApp";
  if (order.status === "REJECTED") return lang === "en" ? "Ask Stock on WhatsApp" : "Tanya Stok via WhatsApp";
  if (order.status === "PAID") return lang === "en" ? "Ask Shipping (WA)" : "Tanya Pengiriman (WA)";
  return "Chat WhatsApp";
}

function getInvoiceLabel(order: OrderDTO, lang: ShopLang): string {
  if (order.status === "PENDING") {
    return lang === "en" ? "Provisional Invoice (PDF)" : "Faktur Sementara (PDF)";
  }
  return lang === "en" ? "Download PDF Invoice" : "Unduh Faktur PDF";
}

function initialsOf(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase() || "?";
}

function firstNameOf(name?: string | null, lang: ShopLang = "id"): string {
  if (!name) return lang === "en" ? "Customer" : "Pelanggan";
  return name.trim().split(/\s+/)[0] || name;
}

function DiagonalArrowDisc({ dark = false }: { dark?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-transform duration-300 ease-out group-hover:rotate-45 ${
        dark ? "bg-ink text-brand" : "bg-brand text-ink"
      }`}
    >
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 12L12 4M12 4H5M12 4V11" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function CopyCodeButton({
  code,
  onCopied,
}: {
  code: string;
  onCopied: (msg: string) => void;
}) {
  const { tr } = usePreferences();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onCopied(tr(`Kode pesanan ${code} tersalin.`, `Order code ${code} copied.`));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopied(tr("Gagal menyalin kode pesanan.", "Failed to copy order code."));
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={tr(`Salin kode pesanan ${code}`, `Copy order code ${code}`)}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-body transition-colors hover:border-ink hover:text-ink"
    >
      {copied ? (
        <>
          <CheckIcon className="h-3.5 w-3.5 text-emerald-700" />
          <span className="text-ink">{tr("Tersalin", "Copied")}</span>
        </>
      ) : (
        <>
          <CopyIcon className="h-3.5 w-3.5" />
          <span>{tr("Salin", "Copy")}</span>
        </>
      )}
    </button>
  );
}

function OrderProgress({ order }: { order: OrderDTO }) {
  const { lang, tr } = usePreferences();

  if (order.status === "REJECTED") {
    return (
      <div className="rounded-2xl border border-promo/30 bg-promo/5 p-5 text-sm text-ink">
        <p className="font-bold text-promo">{tr("Pesanan ditolak", "Order rejected")}</p>
        <p className="mt-1 text-xs leading-relaxed text-body">
          {tr(
            "Pesanan ini tidak dapat diproses. Hubungi admin lewat WhatsApp untuk menanyakan stok terbaru atau alternatif ukuran, atau buat pesanan baru.",
            "This order could not be processed. Contact our admin on WhatsApp for stock availability or alternative sizes, or place a new order.",
          )}
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <a
            href={buildCustomerWaHref(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="hp-btn-primary inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
          >
            <WhatsAppIcon className="h-4 w-4" />
            <span>{tr("Tanya Stok via WhatsApp", "Ask Stock on WhatsApp")}</span>
            <span className="sr-only">{tr(" (buka di tab baru)", " (opens in a new tab)")}</span>
          </a>
          <Link
            href="/kategori/semua"
            className="inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-soft"
          >
            {tr("Belanja Ulang", "Shop Again")}
          </Link>
        </div>
      </div>
    );
  }

  const steps: Array<{ key: OrderStatus; label: string }> = [
    { key: "PENDING", label: getStatusLabel("PENDING", lang) },
    { key: "CONFIRMED", label: getStatusLabel("CONFIRMED", lang) },
    { key: "PAID", label: getStatusLabel("PAID", lang) },
  ];
  const activeIdx = order.status === "PAID" ? 2 : order.status === "CONFIRMED" ? 1 : 0;

  return (
    <div className="rounded-2xl bg-[#f7f6f2] p-5">
      <p className="text-xs font-semibold text-ink">
        {tr(`Tahap ${activeIdx + 1} dari 3`, `Step ${activeIdx + 1} of 3`)} —{" "}
        {steps[activeIdx].label}
      </p>
      <ol className="mt-3.5 grid grid-cols-3 gap-2.5">
        {steps.map((step, idx) => {
          const isPast = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <li key={step.key} className="space-y-2">
              <div
                aria-hidden="true"
                className={`h-2 w-full rounded-full ${
                  isPast ? "bg-ink" : isCurrent ? "bg-brand" : "bg-neutral-300"
                }`}
              />
              <p
                className={`text-xs leading-snug ${
                  isCurrent
                    ? "font-bold text-ink"
                    : isPast
                      ? "font-medium text-body"
                      : "text-muted"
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

function UserOrderDetailDrawer({
  order,
  productBySlug,
  onClose,
  onCopied,
}: {
  order: OrderDTO;
  productBySlug: Map<string, Product>;
  onClose: () => void;
  onCopied: (msg: string) => void;
}) {
  const { lang, tr } = usePreferences();
  const totalQty = order.items.reduce((sum, it) => sum + it.qty, 0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const statusLabel = getStatusLabel(order.status, lang);
  const waLabel = getWaActionLabel(order, lang);
  const hoursDisplay = tr(SITE.hours, "Monday to Saturday, 08:00 - 17:00 WIB");

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-order-title"
    >
      <button
        type="button"
        aria-label={tr("Tutup panel rincian pesanan", "Close order details panel")}
        onClick={onClose}
        className="fade-in absolute inset-0 bg-black/50"
      />
      <div
        ref={dialogRef}
        className="drawer-in relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl sm:rounded-l-3xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-neutral-200 px-6 py-5">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="drawer-order-title"
                className="font-mono text-lg font-bold tracking-tight text-ink"
              >
                {order.code}
              </h2>
              <OrderStatusBadge status={order.status} label={statusLabel} variant="storefront" />
            </div>
            <p className="text-xs text-muted">
              {tr("Dibuat", "Created")} {formatDateTime(order.createdAt)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <CopyCodeButton code={order.code} onCopied={onCopied} />
            <button
              ref={closeBtnRef}
              type="button"
              aria-label={tr("Tutup rincian pesanan", "Close order details")}
              onClick={onClose}
              className="grid h-11 w-11 place-items-center rounded-full border border-neutral-200 bg-white text-ink transition-colors hover:border-ink hover:bg-[#f7f6f2]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <OrderProgress order={order} />

          {order.status === "CONFIRMED" && order.ongkir !== null && (
            <div role="status" className="rounded-2xl bg-brand-soft p-4 text-xs text-ink">
              <p className="font-bold">
                {tr("Ongkos kirim sudah dikonfirmasi admin", "Shipping cost confirmed by admin")}
              </p>
              <p className="mt-1 leading-relaxed text-body">
                {lang === "en" ? (
                  <>
                    Shipping is set to{" "}
                    <strong className="text-ink">
                      {order.ongkir === 0 ? "Free (Rp 0)" : formatRupiah(order.ongkir)}
                    </strong>
                    . Your total due is{" "}
                    <strong className="text-ink">{formatRupiah(order.total)}</strong> and the PDF
                    invoice has been updated. Message our admin on WhatsApp to receive the bank
                    account details and send your transfer receipt.
                  </>
                ) : (
                  <>
                    Ongkir ditetapkan{" "}
                    <strong className="text-ink">
                      {order.ongkir === 0 ? "Gratis (Rp 0)" : formatRupiah(order.ongkir)}
                    </strong>
                    . Total tagihan Anda menjadi{" "}
                    <strong className="text-ink">{formatRupiah(order.total)}</strong> dan faktur PDF
                    sudah diperbarui. Hubungi admin lewat WhatsApp untuk menerima nomor rekening dan
                    mengirim bukti transfer.
                  </>
                )}
              </p>
            </div>
          )}

          {order.status === "CONFIRMED" && order.ongkir === null && (
            <div role="status" className="rounded-2xl bg-brand-soft p-4 text-xs text-ink">
              <p className="font-bold">
                {tr("Pesanan sudah dikonfirmasi admin", "Order confirmed by admin")}
              </p>
              <p className="mt-1 leading-relaxed text-body">
                {tr(
                  "Hubungi admin lewat WhatsApp untuk konfirmasi akhir ongkos kirim dan menerima nomor rekening pembayaran.",
                  "Message our admin on WhatsApp to finalize shipping cost and receive payment account details.",
                )}
              </p>
            </div>
          )}

          {order.status === "PENDING" && (
            <div className="rounded-2xl border border-neutral-200 bg-[#f7f6f2] p-4 text-xs text-body">
              <p className="font-bold text-ink">
                {tr("Menunggu pengecekan stok dan ongkos kirim", "Awaiting stock & shipping check")}
              </p>
              <p className="mt-1 leading-relaxed">
                {tr(
                  `Admin akan menghitung ongkir berdasarkan alamat pengiriman Anda pada jam operasional toko (${hoursDisplay}). Nominal di bawah masih berupa subtotal barang.`,
                  `Our admin will calculate shipping based on your address during store hours (${hoursDisplay}). The amount below is the item subtotal only.`,
                )}
              </p>
            </div>
          )}

          {order.noteAdmin && (
            <div className="rounded-2xl border border-neutral-200 bg-[#f7f6f2] p-4 text-xs">
              <p className="font-bold text-ink">
                {tr("Catatan dari Toko Buah Hati", "Note from Toko Buah Hati")}
              </p>
              <p className="mt-1 leading-relaxed text-body">{order.noteAdmin}</p>
            </div>
          )}

          <div>
            <div className="flex items-baseline justify-between pb-3">
              <h3 className="font-display text-lg font-bold text-ink">
                {tr("Rincian barang", "Order items")}
              </h3>
              <span className="text-xs text-muted">
                {order.items.length} {tr("jenis", "items")}, {totalQty} pcs
              </span>
            </div>
            {order.items.length > 0 ? (
              <ul className="divide-y divide-neutral-100 rounded-2xl border border-neutral-200 bg-white px-4 text-sm">
                {order.items.map((it) => {
                  const catalogProd = productBySlug.get(it.productSlug);
                  return (
                    <li key={it.id} className="flex items-center gap-3.5 py-3.5">
                      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f7f6f2]">
                        {catalogProd ? (
                          <ProductImage product={catalogProd} color={it.color} />
                        ) : (
                          <BagIcon className="h-5 w-5 text-muted" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink">{it.name}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {tr("Warna", "Color")} {it.color || tr("Standar", "Standard")},{" "}
                          {tr("ukuran", "size")} {it.size || "—"}, {it.qty} ×{" "}
                          {formatRupiah(it.unitPrice)}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold tabular-nums text-ink">
                        {formatRupiah(it.unitPrice * it.qty)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-3 text-xs text-muted">
                {tr("Tidak ada item tercatat.", "No items recorded.")}
              </p>
            )}

            <dl className="mt-3 space-y-2 rounded-2xl bg-[#f7f6f2] p-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted">{tr("Subtotal barang", "Items subtotal")}</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatRupiah(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{tr("Ongkos kirim", "Shipping fee")}</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {order.ongkir === null
                    ? tr("Menunggu konfirmasi", "Pending confirmation")
                    : order.ongkir === 0
                      ? tr("Gratis", "Free")
                      : formatRupiah(order.ongkir)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-sm font-bold text-ink">
                <dt>{getOrderTotalLabel(order, lang)}</dt>
                <dd className="tabular-nums">{formatRupiah(order.total)}</dd>
              </div>
              {order.ongkir === null && order.status === "PENDING" && (
                <p className="pt-1 text-xs text-muted">
                  {tr(
                    "Belum termasuk ongkos kirim (menunggu konfirmasi admin).",
                    "Shipping fee not yet included (awaiting admin confirmation).",
                  )}
                </p>
              )}
            </dl>
          </div>

          <div className="rounded-2xl border border-neutral-200 p-5">
            <h3 className="font-display text-lg font-bold text-ink">
              {tr("Data pengiriman", "Shipping details")}
            </h3>
            <dl className="mt-3 grid grid-cols-[92px_1fr] gap-x-3 gap-y-2 text-xs">
              <dt className="text-muted">{tr("Nama", "Name")}</dt>
              <dd className="font-medium text-ink">{order.nama}</dd>
              <dt className="text-muted">{tr("Nomor HP", "Phone")}</dt>
              <dd className="font-mono text-ink">{order.telepon || "—"}</dd>
              {order.sekolah && (
                <>
                  <dt className="text-muted">{tr("Sekolah", "School")}</dt>
                  <dd className="text-ink">{order.sekolah}</dd>
                </>
              )}
              <dt className="text-muted">{tr("Alamat", "Address")}</dt>
              <dd className="leading-relaxed text-ink">{order.alamat || "—"}</dd>
              {order.catatan && (
                <>
                  <dt className="text-muted">{tr("Catatan", "Notes")}</dt>
                  <dd className="text-body">{order.catatan}</dd>
                </>
              )}
            </dl>
          </div>

          {order.status === "PAID" && order.paidAt && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-700/25 bg-emerald-50 px-4 py-3 text-xs text-emerald-950">
              <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                {tr("Pembayaran diterima pada", "Payment received on")}{" "}
                {formatDateTime(order.paidAt)}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 border-t border-neutral-200 bg-white px-6 py-4 sm:grid-cols-2">
          <a
            href={buildCustomerWaHref(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="hp-btn-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold uppercase tracking-wide text-white"
          >
            <WhatsAppIcon className="h-4 w-4" />
            <span>{waLabel}</span>
            <span className="sr-only">{tr(" (buka di tab baru)", " (opens in a new tab)")}</span>
          </a>

          {order.status !== "REJECTED" ? (
            <a
              href={invoiceUrl(order.code)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink bg-white px-5 py-3 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-[#f7f6f2]"
            >
              <DocumentIcon className="h-4 w-4" />
              <span>{getInvoiceLabel(order, lang)}</span>
              <span className="sr-only">{tr(" (buka di tab baru)", " (opens in a new tab)")}</span>
            </a>
          ) : (
            <Link
              href="/kategori/semua"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-ink bg-white px-5 py-3 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-[#f7f6f2]"
            >
              {tr("Belanja Ulang", "Shop Again")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const { ready: catalogReady, products, productBySlug } = useCatalog();
  const { lines: cartLines, totalQty: bagQty, subtotal: cartSubtotal, wishlist } = useStore();
  const { lang, tr } = usePreferences();
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();

  const tabParam = searchParams.get("tab");
  const activeTab: AccountTab =
    tabParam === "profil" ? "profil" : tabParam === "bantuan" ? "bantuan" : "pesanan";
  const orderCodeParam = searchParams.get("order");

  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("ALL");
  const [query, setQuery] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [liveStatus, setLiveStatus] = useState("");

  const ordersSectionRef = useRef<HTMLElement>(null);
  const lastOpenerRef = useRef<HTMLElement | null>(null);
  const hoursDisplay = tr(SITE.hours, "Monday to Saturday, 08:00 - 17:00 WIB");

  const updateUrlParams = useCallback(
    (patch: { tab?: AccountTab; order?: string | null }) => {
      const next = new URLSearchParams(searchParams.toString());
      if (patch.tab !== undefined) {
        if (patch.tab === "pesanan") next.delete("tab");
        else next.set("tab", patch.tab);
      }
      if (patch.order !== undefined) {
        if (!patch.order) next.delete("order");
        else next.set("order", patch.order);
      }
      const qs = next.toString();
      router.replace(qs ? `/akun?${qs}` : "/akun", { scroll: false });
    },
    [router, searchParams],
  );

  const setActiveTab = useCallback(
    (tab: AccountTab) => {
      setConfirmLogout(false);
      updateUrlParams({ tab, order: null });
    },
    [updateUrlParams],
  );

  const openOrderDrawer = useCallback(
    (code: string, opener?: HTMLElement | null) => {
      lastOpenerRef.current = opener ?? (document.activeElement as HTMLElement | null);
      updateUrlParams({ tab: "pesanan", order: code });
    },
    [updateUrlParams],
  );

  const closeOrderDrawer = useCallback(() => {
    updateUrlParams({ order: null });
    window.setTimeout(() => {
      lastOpenerRef.current?.focus();
    }, 0);
  }, [updateUrlParams]);

  const reloadOrders = useCallback(
    async (mode: "manual" | "retry" | "silent") => {
      if (mode === "retry") setInitialLoading(true);
      if (mode === "manual") setRefreshing(true);
      if (mode !== "silent") setError(null);

      try {
        const list = await myOrders();
        setOrders(list);
        setSessionExpired(false);
        setError(null);
        if (mode === "manual") {
          setLiveStatus(
            tr(
              `Riwayat pesanan diperbarui. Total ${list.length} pesanan.`,
              `Order history refreshed. Total ${list.length} orders.`,
            ),
          );
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setSessionExpired(true);
          setError(
            tr(
              "Sesi masuk Anda telah berakhir. Silakan masuk kembali untuk memuat pesanan.",
              "Your session has expired. Please sign in again to load your orders.",
            ),
          );
        } else if (mode !== "silent") {
          setError(
            err instanceof ApiError
              ? err.message
              : tr("Gagal memuat daftar pesanan.", "Failed to load orders."),
          );
        }
      } finally {
        if (mode === "retry") setInitialLoading(false);
        if (mode === "manual") setRefreshing(false);
      }
    },
    [tr],
  );

  useEffect(() => {
    let cancelled = false;
    myOrders()
      .then((list) => {
        if (cancelled) return;
        setOrders(list);
        setSessionExpired(false);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          setSessionExpired(true);
          setError("Sesi masuk Anda telah berakhir. Silakan masuk kembali untuk memuat pesanan.");
        } else {
          setError(err instanceof ApiError ? err.message : "Gagal memuat daftar pesanan.");
        }
      })
      .finally(() => {
        if (!cancelled) setInitialLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void reloadOrders("silent");
      }
    }, 25_000);

    const onFocus = () => {
      if (document.visibilityState === "visible") {
        void reloadOrders("silent");
      }
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
    };
  }, [reloadOrders]);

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
      readyToPay: 0,
      paidTotal: 0,
      paidPcs: 0,
    };
    if (!orders) return base;
    for (const o of orders) {
      base.ALL += 1;
      base[o.status] += 1;
      if (o.status === "CONFIRMED" && o.ongkir !== null) {
        base.readyToPay += 1;
      }
      if (o.status === "PAID") {
        base.paidTotal += o.total;
        base.paidPcs += o.items.reduce((acc, it) => acc + it.qty, 0);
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
          o.telepon,
          o.sekolah,
          ...o.items.flatMap((it) => [it.name, it.color, it.size]),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, query]);

  const drawerOrder = useMemo(() => {
    if (!orderCodeParam || !orders) return null;
    return orders.find((o) => o.code === orderCodeParam) ?? null;
  }, [orders, orderCodeParam]);

  const resolvedWishlist = useMemo(
    () =>
      wishlist.flatMap((slug) => {
        const p = productBySlug.get(slug);
        return p ? [p] : [];
      }),
    [wishlist, productBySlug],
  );
  const resolvedWishlistCount = catalogReady ? resolvedWishlist.length : wishlist.length;

  const countForCategory = (id: CategoryId) =>
    products.filter((p) => p.categoryId === id).length;

  const latestOrder = orders && orders.length > 0 ? orders[0] : null;
  const hasOrders = orders !== null && orders.length > 0;
  const isInitialError = !initialLoading && orders === null && Boolean(error);
  const busy = refreshing || initialLoading;

  const handleConfirmLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#f7f6f2] pb-20">
      <div aria-live="polite" className="sr-only">
        {liveStatus}
      </div>

      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="pt-5 text-sm text-neutral-500">
          <Link href="/" className="transition-colors hover:text-ink">
            {tr("Beranda", "Home")}
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-ink">{tr("Akun Saya", "My Account")}</span>
        </nav>

        {/* Member Hero Banner */}
        <motion.section
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: smoothEase }}
          aria-label={tr("Ringkasan akun pelanggan", "Customer account overview")}
          className="relative mt-5 overflow-hidden rounded-3xl bg-[#141414] px-6 py-7 text-white sm:px-9 sm:py-9"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/20 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4 sm:items-center sm:gap-5">
              <div
                aria-hidden="true"
                className="grid h-15 w-15 shrink-0 place-items-center rounded-2xl bg-brand font-display text-2xl font-black text-ink sm:h-16 sm:w-16"
              >
                {initialsOf(user?.name)}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-3xl font-black leading-tight text-white sm:text-4xl">
                  {tr("Halo", "Hello")}, {user?.name}
                </h1>
                <p className="mt-1 text-sm text-neutral-300">{user?.email}</p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    href="/keranjang"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:border-brand hover:bg-white/15"
                  >
                    <BagIcon className="h-4 w-4 text-brand" />
                    <span>{tr("Tas Belanja", "Shopping Bag")}</span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 tabular-nums text-white">
                      {bagQty} pcs
                    </span>
                  </Link>
                  <Link
                    href="/wishlist"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:border-brand hover:bg-white/15"
                  >
                    <HeartIcon className="h-4 w-4 text-brand" />
                    <span>Wishlist</span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 tabular-nums text-white">
                      {resolvedWishlistCount} {tr("item", "items")}
                    </span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasOrders && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void reloadOrders("manual")}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/10 disabled:opacity-50"
                >
                  <RefreshIcon className={`h-4 w-4 ${busy ? "motion-safe:animate-spin" : ""}`} />
                  <span>{busy ? tr("Memuat...", "Loading...") : tr("Segarkan", "Refresh")}</span>
                </button>
              )}

              <Link
                href="/kategori/semua"
                className="group inline-flex min-h-11 items-center gap-3 rounded-full bg-white py-2 pl-6 pr-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors duration-300 hover:bg-brand"
              >
                <span>{tr("Belanja Seragam", "Shop Uniforms")}</span>
                <DiagonalArrowDisc dark />
              </Link>
            </div>
          </div>
        </motion.section>

        {/* Horizontal Segmented Nav */}
        <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <nav
            aria-label={tr("Navigasi halaman akun", "Account navigation")}
            className="no-scrollbar flex w-full items-center gap-1 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 sm:inline-flex sm:w-auto sm:rounded-full"
          >
            {(
              [
                {
                  key: "pesanan",
                  label: tr("Pesanan Saya", "My Orders"),
                  icon: ListIcon,
                  count: hasOrders ? counts.ALL : undefined,
                  dot: confirmedWithOngkir.length > 0,
                },
                {
                  key: "profil",
                  label: tr("Profil & Alamat", "Profile & Address"),
                  icon: UserIcon,
                },
                {
                  key: "bantuan",
                  label: tr("Bantuan Toko", "Store Support"),
                  icon: WhatsAppIcon,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:rounded-full sm:px-5 ${
                    active
                      ? "bg-ink text-white"
                      : "text-body hover:bg-[#f7f6f2] hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {"dot" in item && item.dot && (
                    <span
                      className="h-2 w-2 rounded-full bg-brand"
                      title={tr("Ada pesanan siap dibayar", "Orders ready to pay")}
                      aria-label={tr("Ada pesanan siap dibayar", "Orders ready to pay")}
                    />
                  )}
                  {"count" in item && item.count !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                        active ? "bg-white/20 text-white" : "bg-[#f7f6f2] text-muted"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop Logout */}
          <div className="hidden sm:block">
            {confirmLogout ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-xs">
                <span className="pl-2 font-medium text-ink">
                  {tr("Keluar akun?", "Sign out?")}
                </span>
                <button
                  type="button"
                  onClick={() => void handleConfirmLogout()}
                  className="min-h-9 rounded-full bg-ink px-3.5 py-1.5 font-bold text-white hover:bg-neutral-800"
                >
                  {tr("Ya", "Yes")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLogout(false)}
                  className="min-h-9 rounded-full px-3 py-1.5 font-medium text-muted hover:text-ink"
                >
                  {tr("Batal", "Cancel")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-muted transition-colors hover:bg-white hover:text-promo"
              >
                <LogOutIcon className="h-4 w-4" />
                <span>{tr("Keluar", "Sign Out")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Inline Error Alert */}
        {error && !isInitialError && (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-promo/35 bg-white px-5 py-4 text-sm text-ink"
          >
            <span className="text-body">{error}</span>
            <div className="flex items-center gap-2">
              {sessionExpired ? (
                <Link
                  href="/login?next=/akun"
                  className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 py-2 text-xs font-bold text-white hover:bg-neutral-800"
                >
                  {tr("Masuk Ulang", "Sign In Again")}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => void reloadOrders("manual")}
                  className="inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-5 py-2 text-xs font-bold text-ink hover:bg-[#f7f6f2]"
                >
                  {tr("Coba Lagi", "Try Again")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label={tr("Tutup pesan error", "Dismiss error")}
                className="grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-[#f7f6f2] hover:text-ink"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Priority Callout */}
        {confirmedWithOngkir.length > 0 && (
          <div
            role="status"
            className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-soft px-6 py-5"
          >
            <div className="flex items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-brand">
                <TruckIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-lg font-extrabold text-ink">
                  {confirmedWithOngkir.length === 1
                    ? tr(
                        `Ongkir pesanan ${confirmedWithOngkir[0].code} sudah dikonfirmasi`,
                        `Shipping for order ${confirmedWithOngkir[0].code} is confirmed`,
                      )
                    : tr(
                        `${confirmedWithOngkir.length} pesanan siap dibayar`,
                        `${confirmedWithOngkir.length} orders ready to pay`,
                      )}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-body">
                  {tr(
                    "Total tagihan dan faktur PDF telah diperbarui. Hubungi admin lewat WhatsApp untuk menerima nomor rekening dan menyelesaikan pembayaran.",
                    "Total due and PDF invoice have been updated. Contact our admin via WhatsApp to get payment account details.",
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                setStatusFilter("CONFIRMED");
                if (confirmedWithOngkir.length === 1) {
                  openOrderDrawer(confirmedWithOngkir[0].code, e.currentTarget);
                } else {
                  setActiveTab("pesanan");
                  ordersSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                }
              }}
              className="hp-btn-primary inline-flex min-h-11 items-center rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-white"
            >
              {confirmedWithOngkir.length === 1
                ? tr("Lihat Tagihan", "View Invoice")
                : tr("Tampilkan Siap Dibayar", "Show Ready to Pay")}
            </button>
          </div>
        )}

        {/* TAB 1: PESANAN SAYA */}
        {activeTab === "pesanan" && (
          <section ref={ordersSectionRef} aria-label={tr("Pesanan saya", "My orders")} className="mt-7 space-y-8">
            {initialLoading ? (
              <div className="space-y-4" aria-label={tr("Memuat riwayat pesanan", "Loading orders")}>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="h-28 animate-pulse rounded-2xl bg-white" />
                  <div className="h-28 animate-pulse rounded-2xl bg-white" />
                  <div className="h-28 animate-pulse rounded-2xl bg-white" />
                </div>
                <div className="h-44 animate-pulse rounded-2xl bg-white" />
              </div>
            ) : isInitialError ? (
              <div
                role="alert"
                className="rounded-3xl border border-promo/30 bg-white px-6 py-12 text-center"
              >
                <h2 className="font-display text-2xl font-black text-ink">
                  {tr("Riwayat pesanan gagal dimuat", "Could not load your orders")}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-body">{error}</p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {sessionExpired ? (
                    <Link
                      href="/login?next=/akun"
                      className="hp-btn-primary inline-flex min-h-11 items-center rounded-full px-7 py-3 text-xs font-bold uppercase tracking-wide text-white"
                    >
                      {tr("Masuk Ulang", "Sign In Again")}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void reloadOrders("retry")}
                      className="hp-btn-primary inline-flex min-h-11 items-center rounded-full px-7 py-3 text-xs font-bold uppercase tracking-wide text-white"
                    >
                      {tr("Coba Lagi", "Try Again")}
                    </button>
                  )}
                  <a
                    href={waLink(
                      `Halo Seragam Buah Hati, saya ${user?.name || "pelanggan"} mengalami kendala saat memuat riwayat pesanan.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink bg-white px-5 py-3 text-xs font-bold uppercase tracking-wide text-ink hover:bg-[#f7f6f2]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>{tr("Hubungi Admin WA", "Contact Admin WA")}</span>
                    <span className="sr-only">{tr(" (buka di tab baru)", " (opens in a new tab)")}</span>
                  </a>
                </div>
              </div>
            ) : !hasOrders ? (
              <div className="space-y-10">
                <div className="grid overflow-hidden rounded-3xl border border-neutral-200/80 bg-white lg:grid-cols-[1.25fr_1fr]">
                  <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
                    <h2 className="font-display text-3xl font-black leading-tight text-ink sm:text-4xl">
                      {tr("Siap melengkapi seragam sekolah?", "Ready for the new school term?")}
                    </h2>
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-body">
                      {tr(
                        "Anda belum memiliki riwayat pesanan. Pilih seragam sesuai jenjang, masukkan ke tas belanja, dan kirim pesanan — admin kami akan mengonfirmasi stok, ongkos kirim, dan faktur PDF resmi langsung untuk Anda.",
                        "You haven't placed an order yet. Pick uniforms by school level, add them to your bag, and submit — our admin confirms stock, shipping fee, and your official PDF invoice.",
                      )}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-3.5">
                      <Link
                        href="/kategori/semua"
                        className="group inline-flex min-h-11 items-center gap-3 rounded-full bg-ink py-2.5 pl-6 pr-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-neutral-800"
                      >
                        <span>{tr("Mulai Belanja Seragam", "Start Shopping")}</span>
                        <DiagonalArrowDisc />
                      </Link>
                      <Link
                        href="/#ukuran"
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-[#f7f6f2]"
                      >
                        <RulerIcon className="h-4 w-4" />
                        <span>{tr("Panduan Ukuran", "Size Guide")}</span>
                      </Link>
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-4 border-t border-neutral-100 pt-6 text-xs text-body sm:grid-cols-3">
                      <div>
                        <p className="font-bold text-ink">
                          {tr("Bahan katun lembut", "Soft breathable cotton")}
                        </p>
                        <p className="mt-0.5 text-muted">
                          {tr("Nyaman dipakai seharian di sekolah", "Comfortable all day at school")}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold text-ink">
                          {tr("Konfirmasi cepat", "Fast confirmation")}
                        </p>
                        <p className="mt-0.5 text-muted">
                          {tr("Stok & ongkir langsung via WA", "Stock & shipping direct on WA")}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold text-ink">
                          {tr("Gratis ongkir partai", "Free bulk shipping")}
                        </p>
                        <p className="mt-0.5 text-muted">
                          {tr(
                            `Minimal ${SITE.freeShippingMinQty} pcs pesanan sekolah`,
                            `Orders of ${SITE.freeShippingMinQty}+ pcs for schools`,
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="relative min-h-[260px] bg-[#ebe8e0] lg:min-h-full">
                    <Image
                      src="/images/Hero Image.png"
                      alt={tr(
                        "Siswa mengenakan seragam sekolah Seragam Buah Hati",
                        "Students wearing Seragam Buah Hati school uniforms",
                      )}
                      fill
                      sizes="(max-width: 1024px) 100vw, 480px"
                      className="object-cover"
                    />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl bg-white/95 px-4 py-3 text-xs">
                      <span className="font-semibold text-ink">
                        {tr("Butuh konsultasi ukuran anak?", "Need help choosing a size?")}
                      </span>
                      <a
                        href={waLink(
                          `Halo Seragam Buah Hati, saya ${user?.name || "pelanggan"} ingin konsultasi ukuran seragam.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-ink underline underline-offset-4 hover:opacity-70"
                      >
                        Chat WA
                        <span className="sr-only">
                          {tr(" (buka di tab baru)", " (opens in a new tab)")}
                        </span>
                      </a>
                    </div>
                  </div>
                </div>

                {(cartLines.length > 0 || resolvedWishlist.length > 0) && (
                  <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-2xl font-black text-ink">
                          {cartLines.length > 0
                            ? tr("Lanjutkan dari tas belanja Anda", "Continue from your bag")
                            : tr("Produk yang Anda simpan", "Your saved items")}
                        </h3>
                        <p className="mt-1 text-xs text-muted">
                          {cartLines.length > 0
                            ? tr(
                                `${bagQty} pcs siap dipesan dengan subtotal ${formatRupiah(cartSubtotal)}`,
                                `${bagQty} pcs ready to order, subtotal ${formatRupiah(cartSubtotal)}`,
                              )
                            : tr(
                                `${resolvedWishlist.length} produk tersimpan di wishlist`,
                                `${resolvedWishlist.length} items saved in wishlist`,
                              )}
                        </p>
                      </div>
                      <Link
                        href={cartLines.length > 0 ? "/keranjang" : "/wishlist"}
                        className="hp-btn-primary inline-flex min-h-11 items-center rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-white"
                      >
                        {cartLines.length > 0
                          ? tr("Lanjut Checkout", "Proceed to Checkout")
                          : tr("Buka Wishlist", "Open Wishlist")}
                      </Link>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {cartLines.length > 0
                        ? cartLines.slice(0, 4).map((l) => (
                            <Link
                              key={`${l.slug}|${l.color}|${l.size}`}
                              href="/keranjang"
                              className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-[#f7f6f2] p-3 transition-colors hover:border-ink"
                            >
                              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                                <ProductImage product={l.product} color={l.color} />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-ink">
                                  {l.product.name}
                                </p>
                                <p className="mt-0.5 text-xs text-muted">
                                  {l.color}, {tr("uk.", "sz.")} {l.size} ({l.qty} pcs)
                                </p>
                              </div>
                            </Link>
                          ))
                        : resolvedWishlist.slice(0, 4).map((p) => (
                            <Link
                              key={p.slug}
                              href={`/produk/${p.slug}`}
                              className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-[#f7f6f2] p-3 transition-colors hover:border-ink"
                            >
                              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                                <ProductImage product={p} />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-ink">{p.name}</p>
                                <p className="mt-0.5 text-xs font-semibold tabular-nums text-muted">
                                  {formatRupiah(p.price)}
                                </p>
                              </div>
                            </Link>
                          ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-5 flex items-baseline justify-between gap-4">
                    <div>
                      <h3 className="font-display text-2xl font-black text-ink sm:text-3xl">
                        {tr("Belanja Berdasarkan Jenjang", "Shop by School Level")}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {tr(
                          "Pilih kategori seragam sekolah yang Anda butuhkan",
                          "Pick the school uniform collection you need",
                        )}
                      </p>
                    </div>
                    <Link
                      href="/kategori/semua"
                      className="shrink-0 text-xs font-semibold text-ink underline underline-offset-4 hover:opacity-70"
                    >
                      {tr("Lihat semua", "View all")}
                    </Link>
                  </div>

                  <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {CATEGORY_CARDS.map((cat) => {
                      const itemCount = countForCategory(cat.id);
                      return (
                        <li key={cat.id}>
                          <Link
                            href={cat.href}
                            className="group block overflow-hidden rounded-2xl border border-neutral-200/90 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_18px_38px_-14px_rgba(0,0,0,0.12)]"
                          >
                            <div className="relative aspect-[4/3] overflow-hidden bg-soft">
                              <Image
                                src={cat.image}
                                alt={cat.title[lang]}
                                fill
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                className="object-contain transition-transform duration-500 ease-out group-hover:scale-105"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand transition-transform duration-300 ease-out group-hover:scale-x-100"
                              />
                            </div>
                            <div className="p-4">
                              <p className="font-display text-lg font-extrabold text-ink underline-offset-4 group-hover:underline">
                                {cat.title[lang]}
                              </p>
                              <div className="mt-1 flex items-center justify-between text-xs text-muted">
                                <span>{cat.subtitle[lang]}</span>
                                {itemCount > 0 && (
                                  <span className="font-medium tabular-nums">
                                    {itemCount} {tr("item", "items")}
                                  </span>
                                )}
                              </div>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex items-center gap-4 rounded-2xl border border-neutral-200/80 bg-white p-5">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#f7f6f2] text-ink">
                      <ClockIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs text-muted">
                        {tr("Menunggu ongkir", "Awaiting shipping")}
                      </p>
                      <p className="mt-0.5 font-display text-3xl font-black tabular-nums text-ink">
                        {counts.PENDING}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`flex items-center gap-4 rounded-2xl border p-5 ${
                      counts.readyToPay > 0
                        ? "border-brand bg-brand-soft/45"
                        : "border-neutral-200/80 bg-white"
                    }`}
                  >
                    <span
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
                        counts.readyToPay > 0 ? "bg-brand text-ink" : "bg-[#f7f6f2] text-ink"
                      }`}
                    >
                      <TruckIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs text-muted">{tr("Siap dibayar", "Ready to pay")}</p>
                      <p className="mt-0.5 font-display text-3xl font-black tabular-nums text-ink">
                        {counts.readyToPay}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 rounded-2xl border border-neutral-200/80 bg-white p-5">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#f7f6f2] text-ink">
                      <WalletIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-muted">
                        {tr("Total belanja lunas", "Total paid")} ({counts.paidPcs} pcs)
                      </p>
                      <p className="mt-0.5 truncate font-display text-2xl font-black tabular-nums text-ink sm:text-3xl">
                        {formatRupiah(counts.paidTotal)}
                      </p>
                    </div>
                  </div>
                </div>

                {orders.length >= 2 && (
                  <div className="flex flex-col gap-3 rounded-2xl border border-neutral-200/80 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
                    <div
                      role="group"
                      aria-label={tr("Filter status pesanan", "Filter order status")}
                      className="flex flex-wrap gap-1.5"
                    >
                      {STOREFRONT_FILTER_TABS.map((tab) => {
                        const active = statusFilter === tab.key;
                        const tabCount = counts[tab.key];
                        const label = lang === "en" ? FILTER_LABEL_EN[tab.key] : tab.label;
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setStatusFilter(tab.key);
                              setLiveStatus(
                                tr(
                                  `Menampilkan filter ${label}: ${tabCount} pesanan.`,
                                  `Showing ${label}: ${tabCount} orders.`,
                                ),
                              );
                            }}
                            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                              active
                                ? "bg-ink text-white"
                                : "bg-[#f7f6f2] text-body hover:bg-neutral-200/70 hover:text-ink"
                            }`}
                          >
                            <span>{label}</span>
                            <span
                              className={`tabular-nums ${
                                active ? "text-white/80" : "text-muted"
                              }`}
                            >
                              {tabCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {orders.length >= 4 && (
                      <div className="relative w-full lg:w-72">
                        <label htmlFor="order-search" className="sr-only">
                          {tr(
                            "Cari kode pesanan, produk, ukuran, atau nomor HP",
                            "Search order code, product, size, or phone number",
                          )}
                        </label>
                        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                        <input
                          id="order-search"
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder={tr(
                            "Cari kode, produk, ukuran...",
                            "Search code, item, size...",
                          )}
                          className="min-h-11 w-full rounded-full border border-neutral-200 bg-[#f7f6f2] py-2.5 pl-10 pr-11 text-sm text-ink transition-colors placeholder:text-muted focus:border-ink focus:bg-white"
                        />
                        {query && (
                          <button
                            type="button"
                            aria-label={tr("Hapus pencarian", "Clear search")}
                            onClick={() => setQuery("")}
                            className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-muted hover:text-ink"
                          >
                            <CloseIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {filteredOrders.length === 0 ? (
                  <div className="rounded-3xl border border-neutral-200/80 bg-white px-6 py-14 text-center">
                    <p className="font-display text-2xl font-black text-ink">
                      {tr("Tidak ada pesanan yang cocok", "No matching orders")}
                    </p>
                    <p className="mt-1.5 text-sm text-muted">
                      {tr(
                        "Coba ubah kata kunci pencarian atau pilih tab status pesanan lainnya.",
                        "Try adjusting your search or selecting another status filter.",
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter("ALL");
                        setQuery("");
                        setLiveStatus(
                          tr(
                            `Filter direset. Menampilkan ${orders.length} pesanan.`,
                            `Filters reset. Showing ${orders.length} orders.`,
                          ),
                        );
                      }}
                      className="mt-5 inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-ink hover:text-white"
                    >
                      {tr("Tampilkan Semua Pesanan", "Show All Orders")}
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {filteredOrders.map((o) => {
                      const totalQty = o.items.reduce((sum, it) => sum + it.qty, 0);
                      const firstItem = o.items[0];
                      const extraItems = Math.max(0, o.items.length - 1);
                      const firstCatalogProd = firstItem
                        ? productBySlug.get(firstItem.productSlug)
                        : undefined;
                      const statusLabel = getStatusLabel(o.status, lang);
                      const isConfirmed = o.status === "CONFIRMED";
                      const isRejected = o.status === "REJECTED";
                      const stepIdx = o.status === "PAID" ? 3 : o.status === "CONFIRMED" ? 2 : 1;

                      return (
                        <li
                          key={o.id}
                          className="overflow-hidden rounded-3xl border border-neutral-200/80 bg-white transition-shadow hover:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.10)]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3.5 sm:px-6">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-sm font-bold text-ink">{o.code}</span>
                              <CopyCodeButton code={o.code} onCopied={setLiveStatus} />
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                                <ClockIcon className="h-3.5 w-3.5" />
                                {formatShortDate(o.createdAt)}
                              </span>
                            </div>
                            <OrderStatusBadge
                              status={o.status}
                              label={statusLabel}
                              variant="storefront"
                            />
                          </div>

                          <div className="flex flex-col justify-between gap-5 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
                            <div className="flex min-w-0 flex-1 items-start gap-4">
                              <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#f7f6f2]">
                                {firstCatalogProd ? (
                                  <ProductImage
                                    product={firstCatalogProd}
                                    color={firstItem?.color}
                                  />
                                ) : (
                                  <BagIcon className="h-6 w-6 text-muted" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-baseline gap-2">
                                  <h2 className="font-display text-lg font-extrabold text-ink sm:text-xl">
                                    {firstItem?.name ?? tr("Pesanan Seragam", "Uniform Order")}
                                  </h2>
                                  {extraItems > 0 && (
                                    <span className="rounded-full bg-[#f7f6f2] px-2.5 py-0.5 text-xs font-medium text-body">
                                      +{extraItems} {tr("produk lainnya", "more items")}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-muted">
                                  {totalQty} pcs, {tr("penerima", "recipient")}{" "}
                                  <span className="font-medium text-body">{o.nama}</span>
                                  {o.sekolah ? `, ${o.sekolah}` : ""}
                                </p>

                                {!isRejected && (
                                  <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <div aria-hidden="true" className="flex items-center gap-1.5">
                                      {[1, 2, 3].map((n) => (
                                        <span
                                          key={n}
                                          className={`h-1.5 w-6 rounded-full ${
                                            n < stepIdx
                                              ? "bg-ink"
                                              : n === stepIdx
                                                ? "bg-brand"
                                                : "bg-neutral-200"
                                          }`}
                                        />
                                      ))}
                                    </div>
                                    <span className="text-xs text-muted">
                                      {tr(`Tahap ${stepIdx}/3`, `Step ${stepIdx}/3`)}: {statusLabel}
                                      {o.status === "PENDING" ? ` (${hoursDisplay})` : ""}
                                    </span>
                                  </div>
                                )}

                                {isConfirmed && o.ongkir !== null && (
                                  <p className="mt-2 inline-block rounded-xl bg-brand-soft/80 px-3.5 py-2 text-xs text-ink">
                                    {lang === "en" ? (
                                      <>
                                        Shipping{" "}
                                        <strong>
                                          {o.ongkir === 0 ? "Free" : formatRupiah(o.ongkir)}
                                        </strong>{" "}
                                        confirmed. Request bank details on WhatsApp to pay.
                                      </>
                                    ) : (
                                      <>
                                        Ongkir{" "}
                                        <strong>
                                          {o.ongkir === 0 ? "Gratis" : formatRupiah(o.ongkir)}
                                        </strong>{" "}
                                        dikonfirmasi. Minta nomor rekening lewat WhatsApp untuk
                                        pembayaran.
                                      </>
                                    )}
                                  </p>
                                )}

                                {isConfirmed && o.ongkir === null && (
                                  <p className="mt-2 inline-block rounded-xl bg-brand-soft/80 px-3.5 py-2 text-xs text-ink">
                                    {tr(
                                      "Pesanan dikonfirmasi. Hubungi WhatsApp untuk konfirmasi ongkir dan nomor rekening.",
                                      "Order confirmed. Contact WhatsApp to finalize shipping fee and payment account.",
                                    )}
                                  </p>
                                )}

                                {isRejected && (
                                  <p className="mt-1.5 text-xs text-promo">
                                    {tr(
                                      "Pesanan tidak dapat diproses. Hubungi admin lewat WhatsApp untuk cek stok atau ganti ukuran.",
                                      "Order could not be processed. Contact admin via WhatsApp to check stock or change sizes.",
                                    )}
                                  </p>
                                )}

                                {o.noteAdmin && (
                                  <p className="mt-2 rounded-xl bg-[#f7f6f2] px-3.5 py-2 text-xs text-body">
                                    <strong className="text-ink">
                                      {tr("Catatan toko:", "Store note:")}
                                    </strong>{" "}
                                    {o.noteAdmin}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 sm:text-right">
                              <p className="text-xs text-muted">{getOrderTotalLabel(o, lang)}</p>
                              <p className="mt-0.5 font-display text-2xl font-black tabular-nums text-ink">
                                {formatRupiah(o.total)}
                              </p>
                              {o.ongkir === null && o.status === "PENDING" && (
                                <p className="text-xs text-muted">
                                  {tr("belum termasuk ongkir", "excluding shipping")}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-neutral-100 bg-[#faf9f6] px-5 py-3.5 sm:px-6">
                            <div className="flex flex-wrap items-center gap-2">
                              {isConfirmed || isRejected ? (
                                <a
                                  href={buildCustomerWaHref(o)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="hp-btn-primary inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white"
                                >
                                  <WhatsAppIcon className="h-4 w-4" />
                                  <span>{getWaActionLabel(o, lang)}</span>
                                  <span className="sr-only">
                                    {tr(" (buka di tab baru)", " (opens in a new tab)")}
                                  </span>
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => openOrderDrawer(o.code, e.currentTarget)}
                                  className="hp-btn-primary inline-flex min-h-11 items-center rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white"
                                >
                                  {tr("Rincian Pesanan", "Order Details")}
                                </button>
                              )}

                              {(isConfirmed || isRejected) && (
                                <button
                                  type="button"
                                  onClick={(e) => openOrderDrawer(o.code, e.currentTarget)}
                                  className="inline-flex min-h-11 items-center rounded-full border border-ink bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-[#f7f6f2]"
                                >
                                  {tr("Rincian Pesanan", "Order Details")}
                                </button>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {!isRejected ? (
                                <a
                                  href={invoiceUrl(o.code)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
                                >
                                  <DocumentIcon className="h-4 w-4" />
                                  <span>{getInvoiceLabel(o, lang)}</span>
                                  <span className="sr-only">
                                    {tr(" (buka di tab baru)", " (opens in a new tab)")}
                                  </span>
                                </a>
                              ) : (
                                <Link
                                  href="/kategori/semua"
                                  className="inline-flex min-h-11 items-center rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
                                >
                                  {tr("Belanja Ulang", "Shop Again")}
                                </Link>
                              )}

                              {!isConfirmed && !isRejected && (
                                <a
                                  href={buildCustomerWaHref(o)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
                                >
                                  <WhatsAppIcon className="h-4 w-4" />
                                  <span>{getWaActionLabel(o, lang)}</span>
                                  <span className="sr-only">
                                    {tr(" (buka di tab baru)", " (opens in a new tab)")}
                                  </span>
                                </a>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PROFIL & ALAMAT */}
        {activeTab === "profil" && (
          <section
            aria-label={tr("Profil dan alamat pengiriman", "Profile and shipping address")}
            className="mt-7 space-y-6"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 sm:p-8">
                <h2 className="font-display text-2xl font-black text-ink">
                  {tr("Informasi akun", "Account details")}
                </h2>
                <dl className="mt-5 divide-y divide-neutral-100 text-sm">
                  <div className="py-3.5">
                    <dt className="text-xs text-muted">{tr("Nama lengkap", "Full name")}</dt>
                    <dd className="mt-1 font-semibold text-ink">{user?.name || "—"}</dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="text-xs text-muted">{tr("Alamat email", "Email address")}</dt>
                    <dd className="mt-1 font-medium text-ink">{user?.email || "—"}</dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="text-xs text-muted">{tr("Status akun", "Account status")}</dt>
                    <dd className="mt-1 font-medium text-ink">
                      {tr("Pelanggan terdaftar", "Registered customer")}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs leading-relaxed text-muted">
                  {tr(
                    "Ingin mengubah nama atau alamat email akun? Hubungi admin kami di tab Bantuan Toko.",
                    "Need to update your name or email? Reach out to our admin in the Store Support tab.",
                  )}
                </p>

                <div className="mt-6 border-t border-neutral-100 pt-5 sm:hidden">
                  {confirmLogout ? (
                    <div className="space-y-3 rounded-2xl bg-[#f7f6f2] p-4 text-xs">
                      <p className="font-semibold text-ink">
                        {tr("Yakin ingin keluar dari akun?", "Are you sure you want to sign out?")}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleConfirmLogout()}
                          className="min-h-11 flex-1 rounded-full bg-ink px-4 py-2 font-bold text-white"
                        >
                          {tr("Ya, keluar", "Yes, sign out")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmLogout(false)}
                          className="min-h-11 flex-1 rounded-full border border-neutral-300 bg-white px-4 py-2 font-semibold text-ink"
                        >
                          {tr("Batal", "Cancel")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(true)}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink hover:border-promo hover:text-promo"
                    >
                      <LogOutIcon className="h-4 w-4" />
                      <span>{tr("Keluar dari akun", "Sign out")}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 sm:p-8">
                <h2 className="font-display text-2xl font-black text-ink">
                  {tr("Pengiriman terakhir", "Latest shipping info")}
                </h2>
                {latestOrder ? (
                  <>
                    <dl className="mt-5 divide-y divide-neutral-100 text-sm">
                      <div className="py-3.5">
                        <dt className="text-xs text-muted">
                          {tr("Penerima dan nomor HP", "Recipient & phone")}
                        </dt>
                        <dd className="mt-1 font-semibold text-ink">
                          {latestOrder.nama}
                          {latestOrder.telepon ? `, ${latestOrder.telepon}` : ""}
                        </dd>
                      </div>
                      {latestOrder.sekolah && (
                        <div className="py-3.5">
                          <dt className="text-xs text-muted">{tr("Sekolah", "School")}</dt>
                          <dd className="mt-1 text-ink">{latestOrder.sekolah}</dd>
                        </div>
                      )}
                      <div className="py-3.5">
                        <dt className="text-xs text-muted">
                          {tr("Alamat pengiriman", "Shipping address")}
                        </dt>
                        <dd className="mt-1 leading-relaxed text-ink">
                          {latestOrder.alamat || "—"}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-4 text-xs leading-relaxed text-muted">
                      {tr("Alamat baru dapat diisi langsung saat checkout di ", "You can enter a new address during checkout in ") }
                      <Link
                        href="/keranjang"
                        className="font-semibold text-ink underline underline-offset-4"
                      >
                        {tr("Tas Belanja", "Shopping Bag")}
                      </Link>
                      .
                    </p>
                  </>
                ) : (
                  <div className="mt-5 rounded-2xl bg-[#f7f6f2] p-5 text-sm leading-relaxed text-body">
                    {tr(
                      "Data alamat pengiriman Anda akan otomatis tersimpan di sini setelah pesanan pertama dibuat melalui ",
                      "Your shipping address will automatically appear here after placing your first order via ",
                    )}
                    <Link
                      href="/keranjang"
                      className="font-semibold text-ink underline underline-offset-4"
                    >
                      {tr("Tas Belanja", "Shopping Bag")}
                    </Link>
                    .
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: BANTUAN TOKO */}
        {activeTab === "bantuan" && (
          <section
            aria-label={tr("Bantuan dan informasi toko", "Store support and information")}
            className="mt-7 grid gap-6 lg:grid-cols-[1.2fr_1fr]"
          >
            <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 sm:p-8">
              <h2 className="font-display text-2xl font-black text-ink sm:text-3xl">
                {SITE.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-body">
                {tr(
                  "Kami melayani pembelian seragam satuan untuk keluarga maupun pesanan partai untuk sekolah, lengkap dengan konsultasi ukuran dan bordir nama.",
                  "We serve individual family purchases as well as bulk school orders, complete with sizing consultation and custom embroidery.",
                )}
              </p>

              <ul className="mt-6 space-y-3.5 text-sm text-body">
                <li className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f7f6f2] text-ink">
                    <PinIcon className="h-4 w-4" />
                  </span>
                  <div className="pt-1">
                    <p className="text-xs text-muted">{tr("Alamat toko", "Store address")}</p>
                    <p className="font-medium text-ink">{SITE.address}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f7f6f2] text-ink">
                    <ClockIcon className="h-4 w-4" />
                  </span>
                  <div className="pt-1">
                    <p className="text-xs text-muted">{tr("Jam operasional", "Store hours")}</p>
                    <p className="font-medium text-ink">{hoursDisplay}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f7f6f2] text-ink">
                    <MailIcon className="h-4 w-4" />
                  </span>
                  <div className="pt-1">
                    <p className="text-xs text-muted">Email</p>
                    <p className="font-medium text-ink">{SITE.email}</p>
                  </div>
                </li>
              </ul>

              <div className="mt-7 flex flex-wrap gap-2.5 border-t border-neutral-100 pt-6">
                <Link
                  href="/#ukuran"
                  className="inline-flex min-h-11 items-center rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-[#f7f6f2]"
                >
                  {tr("Panduan Ukuran", "Size Guide")}
                </Link>
                <Link
                  href="/informasi/pengiriman"
                  className="inline-flex min-h-11 items-center rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-[#f7f6f2]"
                >
                  {tr("Info Pengiriman", "Shipping Info")}
                </Link>
                <Link
                  href="/informasi/ambil-di-toko"
                  className="inline-flex min-h-11 items-center rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-[#f7f6f2]"
                >
                  {tr("Ambil di Toko", "In-Store Pickup")}
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl bg-brand-soft p-6 sm:p-8">
              <div>
                <h3 className="font-display text-2xl font-black text-ink sm:text-3xl">
                  {tr("Butuh bantuan cepat dari admin?", "Need quick help from our team?")}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-body">
                  {tr(
                    "Tanyakan ketersediaan stok, rekomendasi ukuran sesuai tinggi dan berat badan anak, atau penawaran khusus pesanan sekolah langsung lewat WhatsApp.",
                    "Ask about stock availability, size recommendations based on your child's height and weight, or bulk school pricing on WhatsApp.",
                  )}
                </p>
              </div>
              <div className="mt-8">
                <a
                  href={waLink(
                    `Halo Seragam Buah Hati, saya ${firstNameOf(user?.name, lang)} ingin bertanya mengenai seragam atau pesanan.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hp-btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-wide text-white"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  <span>Chat WhatsApp ({SITE.whatsappDisplay})</span>
                  <span className="sr-only">
                    {tr(" (buka di tab baru)", " (opens in a new tab)")}
                  </span>
                </a>
                <p className="mt-3 text-center text-xs text-body">
                  {tr("Dibalas pada jam operasional:", "Replies during store hours:")} {hoursDisplay}
                </p>
              </div>
            </div>
          </section>
        )}
      </div>

      {drawerOrder && (
        <UserOrderDetailDrawer
          order={drawerOrder}
          productBySlug={productBySlug}
          onClose={closeOrderDrawer}
          onCopied={setLiveStatus}
        />
      )}
    </div>
  );
}
