"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  adminOrders,
  updateOrderAdmin,
  ApiError,
  type OrderDTO,
  type OrderStatus,
} from "@/lib/api";
import { getOrderStatusLabel } from "@/lib/orderUi";
import { usePreferences, type ShopLang } from "@/context/PreferencesContext";

/* ── Shared order data hook (Overview + Pesanan pages) ─────────────── */

export interface SaveOrderPatch {
  status?: OrderStatus;
  ongkir?: number | null;
  note_admin?: string;
}

export function useAdminOrders() {
  const { tr } = usePreferences();
  const trRef = useRef(tr);
  useEffect(() => {
    trRef.current = tr;
  }, [tr]);
  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminOrders()
      .then((list) => {
        if (cancelled) return;
        setOrders(list);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : trRef.current("Gagal memuat daftar pesanan.", "Failed to load orders."),
        );
        setOrders([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      setOrders(await adminOrders());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal memuat daftar pesanan.", "Failed to load orders."),
      );
    } finally {
      setRefreshing(false);
    }
  }, [tr]);

  const saveOrder = useCallback(
    async (order: OrderDTO, patch: SaveOrderPatch, successMsg: string) => {
      setError(null);
      setNotice(null);
      try {
        const updated = await updateOrderAdmin(order.id, patch);
        setOrders((prev) =>
          prev ? prev.map((o) => (o.id === updated.id ? updated : o)) : [updated],
        );
        setNotice(successMsg);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : tr("Gagal memperbarui pesanan.", "Failed to update order."),
        );
      }
    },
    [tr],
  );

  return {
    orders,
    loading: orders === null && !error,
    refreshing,
    error,
    notice,
    setError,
    setNotice,
    refresh,
    saveOrder,
  };
}

/* ── Aggregate stats ────────────────────────────────────────────────── */

export interface OrderCounts {
  ALL: number;
  PENDING: number;
  CONFIRMED: number;
  PAID: number;
  REJECTED: number;
  paidRevenue: number;
  confirmedValue: number;
  totalQty: number;
}

export function computeOrderCounts(orders: OrderDTO[] | null): OrderCounts {
  const base: OrderCounts = {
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
}

/* Chart colors (hex, for Recharts) — mirrors STATUS_META semantics. */
export const STATUS_CHART_COLORS: Record<OrderStatus, string> = {
  PENDING: "#f59e0b",
  CONFIRMED: "#4f46e5",
  PAID: "#10b981",
  REJECTED: "#f43f5e",
};

const STATUS_ORDER: OrderStatus[] = ["PENDING", "CONFIRMED", "PAID", "REJECTED"];

export interface StatusSlice {
  status: OrderStatus;
  label: string;
  count: number;
  color: string;
}

export function computeStatusSlices(
  orders: OrderDTO[] | null,
  lang: ShopLang = "id",
): StatusSlice[] {
  const counts = computeOrderCounts(orders);
  return STATUS_ORDER.map((status) => ({
    status,
    label: getOrderStatusLabel(status, lang, "admin"),
    count: counts[status],
    color: STATUS_CHART_COLORS[status],
  }));
}

export interface DailyOrderStat {
  key: string; // local YYYY-MM-DD
  label: string; // "5 Nov"
  orders: number;
  revenue: number;
}

/* Buckets the last `days` local calendar days (rejected orders excluded). */
export function computeDailyStats(
  orders: OrderDTO[] | null,
  days = 14,
  lang: ShopLang = "id",
): DailyOrderStat[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const locale = lang === "en" ? "en-US" : "id-ID";
  const buckets: DailyOrderStat[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(startOfToday - i * 24 * 60 * 60 * 1000);
    buckets.push({
      key: localDateKey(d),
      label: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(d),
      orders: 0,
      revenue: 0,
    });
  }
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  for (const o of orders ?? []) {
    if (o.status === "REJECTED") continue;
    const bucket = byKey.get(localDateKey(new Date(o.createdAt)));
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.revenue += o.total;
  }
  return buckets;
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}