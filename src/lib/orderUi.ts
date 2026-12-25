import type { OrderStatus } from "@/lib/api";

export type OrderStatusFilter = "ALL" | OrderStatus;

export interface StatusMeta {
  label: string;
  badgeClass: string;
  dotClass: string;
}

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

export const ORDER_FILTER_TABS: Array<{ key: OrderStatusFilter; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "PENDING", label: "Menunggu" },
  { key: "CONFIRMED", label: "Dikonfirmasi" },
  { key: "PAID", label: "Lunas" },
  { key: "REJECTED", label: "Ditolak" },
];

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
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

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return iso;
  }
}
