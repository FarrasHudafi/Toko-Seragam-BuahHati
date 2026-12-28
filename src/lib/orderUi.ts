import type { OrderStatus } from "@/lib/api";
import type { ShopLang } from "@/context/PreferencesContext";

export type OrderStatusFilter = "ALL" | OrderStatus;

export interface StatusMeta {
  label: string;
  badgeClass: string;
  dotClass: string;
}

/* Admin dashboard status tokens (includes admin indigo and dark mode). */
export const STATUS_META: Record<OrderStatus, StatusMeta> = {
  PENDING: {
    label: "Menunggu",
    badgeClass:
      "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
    dotClass: "bg-amber-500 dark:bg-amber-400",
  },
  CONFIRMED: {
    label: "Dikonfirmasi",
    badgeClass:
      "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300",
    dotClass: "bg-indigo-600 dark:bg-indigo-400",
  },
  PAID: {
    label: "Lunas",
    badgeClass:
      "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
  },
  REJECTED: {
    label: "Ditolak",
    badgeClass:
      "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300",
    dotClass: "bg-rose-600 dark:bg-rose-400",
  },
};

/* Storefront customer status tokens — strictly aligned with DESIGN.md (no admin indigo, square corners). */
export const STOREFRONT_STATUS_META: Record<OrderStatus, StatusMeta> = {
  PENDING: {
    label: "Menunggu ongkir",
    badgeClass: "border-neutral-300 bg-soft text-ink",
    dotClass: "bg-amber-500",
  },
  CONFIRMED: {
    label: "Siap dibayar",
    badgeClass: "border-ink bg-brand text-ink",
    dotClass: "bg-ink",
  },
  PAID: {
    label: "Lunas",
    badgeClass: "border-emerald-700/30 bg-emerald-50 text-emerald-900",
    dotClass: "bg-emerald-700",
  },
  REJECTED: {
    label: "Ditolak",
    badgeClass: "border-promo/35 bg-promo/5 text-promo",
    dotClass: "bg-promo",
  },
};

export const ORDER_FILTER_TABS: Array<{ key: OrderStatusFilter; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "PENDING", label: "Menunggu" },
  { key: "CONFIRMED", label: "Dikonfirmasi" },
  { key: "PAID", label: "Lunas" },
  { key: "REJECTED", label: "Ditolak" },
];

export const STOREFRONT_FILTER_TABS: Array<{ key: OrderStatusFilter; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "PENDING", label: "Menunggu ongkir" },
  { key: "CONFIRMED", label: "Siap dibayar" },
  { key: "PAID", label: "Lunas" },
  { key: "REJECTED", label: "Ditolak" },
];

const ADMIN_STATUS_LABEL_EN: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PAID: "Paid",
  REJECTED: "Rejected",
};

const STOREFRONT_STATUS_LABEL_EN: Record<OrderStatus, string> = {
  PENDING: "Awaiting shipping",
  CONFIRMED: "Ready to pay",
  PAID: "Paid",
  REJECTED: "Rejected",
};

export function getOrderStatusLabel(
  status: OrderStatus,
  lang: ShopLang = "id",
  variant: "admin" | "storefront" = "admin",
): string {
  if (lang === "en") {
    return variant === "storefront"
      ? STOREFRONT_STATUS_LABEL_EN[status]
      : ADMIN_STATUS_LABEL_EN[status];
  }
  return variant === "storefront"
    ? STOREFRONT_STATUS_META[status].label
    : STATUS_META[status].label;
}

export function getOrderFilterTabs(
  lang: ShopLang = "id",
): Array<{ key: OrderStatusFilter; label: string }> {
  if (lang === "en") {
    return [
      { key: "ALL", label: "All" },
      { key: "PENDING", label: "Pending" },
      { key: "CONFIRMED", label: "Confirmed" },
      { key: "PAID", label: "Paid" },
      { key: "REJECTED", label: "Rejected" },
    ];
  }
  return ORDER_FILTER_TABS;
}

export function formatDateTime(iso: string, lang: ShopLang = "id"): string {
  try {
    return new Date(iso).toLocaleString(lang === "en" ? "en-US" : "id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function formatShortDate(iso: string, lang: ShopLang = "id"): string {
  try {
    return new Date(iso).toLocaleDateString(lang === "en" ? "en-US" : "id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
