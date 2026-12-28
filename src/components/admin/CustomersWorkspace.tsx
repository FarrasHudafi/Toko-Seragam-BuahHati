"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  adminListCustomers,
  adminUpdateCustomer,
  ApiError,
  invoiceUrl,
  type AdminCustomerDTO,
} from "@/lib/api";
import { formatRupiah, SITE } from "@/lib/site";
import { formatDateTime, formatShortDate, getOrderStatusLabel } from "@/lib/orderUi";
import { useAuth } from "@/context/AuthContext";
import { usePreferences, type ShopLang } from "@/context/PreferencesContext";
import OrderStatusBadge from "@/components/OrderStatusBadge";
import {
  BagIcon,
  CheckCircleIcon,
  CloseIcon,
  DocumentIcon,
  ExternalIcon,
  RefreshIcon,
  SearchIcon,
  UserIcon,
  WalletIcon,
  WhatsAppIcon,
} from "@/components/Icons";

type CustomerFilter = "ALL" | "ORDERED" | "NO_ORDERS" | "INACTIVE" | "ADMIN";
type CustomerSort = "NEWEST" | "SPENT" | "ORDERS" | "NAME";

const FILTER_TABS: Array<{ key: CustomerFilter; labelId: string; labelEn: string }> = [
  { key: "ALL", labelId: "Semua", labelEn: "All" },
  { key: "ORDERED", labelId: "Pernah Pesan", labelEn: "Ordered" },
  { key: "NO_ORDERS", labelId: "Belum Pesan", labelEn: "No Orders" },
  { key: "INACTIVE", labelId: "Nonaktif", labelEn: "Inactive" },
  { key: "ADMIN", labelId: "Admin", labelEn: "Admin" },
];

function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function waHrefForCustomer(c: AdminCustomerDTO): string | null {
  const digits = (c.latestPhone || "").replace(/\D/g, "");
  if (!digits) return null;
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  const msg = `Halo ${c.name}, kami dari ${SITE.name}.`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadCustomersCsv(customers: AdminCustomerDTO[], lang: ShopLang) {
  const header =
    lang === "en"
      ? [
          "ID",
          "Name",
          "Email",
          "Role",
          "Status",
          "Latest Phone",
          "Latest School",
          "Order Count",
          "Paid Orders",
          "Total Pcs",
          "Total Paid Spent (Rp)",
          "Joined Date",
        ]
      : [
          "ID",
          "Nama",
          "Email",
          "Peran",
          "Status",
          "No. HP Terakhir",
          "Sekolah Terakhir",
          "Jumlah Pesanan",
          "Pesanan Lunas",
          "Total Pcs",
          "Total Belanja Lunas (Rp)",
          "Tanggal Daftar",
        ];
  const rows = customers.map((c) => [
    c.id,
    c.name,
    c.email,
    c.isAdmin ? "Admin" : lang === "en" ? "Customer" : "Pelanggan",
    c.isActive ? (lang === "en" ? "Active" : "Aktif") : lang === "en" ? "Inactive" : "Nonaktif",
    c.latestPhone,
    c.latestSchool,
    c.orderCount,
    c.paidCount,
    c.totalPcs,
    c.totalSpent,
    c.dateJoined ? formatDateTime(c.dateJoined, lang) : "",
  ]);
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `${lang === "en" ? "customers" : "pelanggan"}-buah-hati-${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function CustomerInspector({
  customer,
  currentUserId,
  saving,
  onSave,
  onCloseMobile,
}: {
  customer: AdminCustomerDTO;
  currentUserId?: number;
  saving: boolean;
  onSave: (
    userId: number,
    patch: { name?: string; isActive?: boolean; role?: "customer" | "admin" },
    successMsg: string,
  ) => Promise<void>;
  onCloseMobile?: () => void;
}) {
  const { lang, tr } = usePreferences();
  const [nameInput, setNameInput] = useState(customer.name);
  const [confirmToggleActive, setConfirmToggleActive] = useState(false);
  const [confirmRoleChange, setConfirmRoleChange] = useState(false);

  const isSelf = currentUserId === customer.id;
  const nameChanged = nameInput.trim() !== "" && nameInput.trim() !== customer.name;
  const waHref = waHrefForCustomer(customer);

  return (
    <div className="overflow-hidden rounded-2xl border border-admin-line bg-white shadow-2xs transition-colors dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-admin-line bg-slate-50/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white dark:bg-indigo-500">
            {initials(customer.name || customer.email)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                {customer.name}
              </h2>
              {isSelf && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {tr("Anda", "You")}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{customer.email}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
              customer.isActive
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                customer.isActive ? "bg-emerald-600 dark:bg-emerald-400" : "bg-rose-600 dark:bg-rose-400"
              }`}
              aria-hidden="true"
            />
            {customer.isActive ? tr("Aktif", "Active") : tr("Nonaktif", "Inactive")}
          </span>
          {onCloseMobile && (
            <button
              type="button"
              aria-label={tr("Tutup detail pelanggan", "Close customer details")}
              onClick={onCloseMobile}
              className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 lg:hidden"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Metrics strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {tr("Pesanan", "Orders")}
            </p>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
              {customer.orderCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {tr("Lunas", "Paid")}
            </p>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
              {customer.paidCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Pcs</p>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
              {customer.totalPcs}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {tr("Belanja", "Spent")}
            </p>
            <p className="mt-1 truncate text-sm font-extrabold tabular-nums text-indigo-700 dark:text-indigo-400">
              {formatRupiah(customer.totalSpent)}
            </p>
          </div>
        </div>

        {/* Contact & Account Details */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr("Informasi & Pengiriman Terakhir", "Account & Latest Shipping")}
            </p>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" /> {tr("Hubungi WA", "Message WA")}
              </a>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-[104px_1fr] gap-x-3 gap-y-1.5 text-xs">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("Peran", "Role")}
            </dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {customer.isAdmin ? "Admin" : tr("Pelanggan", "Customer")}
            </dd>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("Bergabung", "Joined")}
            </dt>
            <dd className="text-slate-800 dark:text-slate-200">
              {customer.dateJoined ? formatDateTime(customer.dateJoined, lang) : "—"}
            </dd>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("Login terakhir", "Last login")}
            </dt>
            <dd className="text-slate-800 dark:text-slate-200">
              {customer.lastLogin
                ? formatDateTime(customer.lastLogin, lang)
                : tr("Belum pernah", "Never")}
            </dd>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("No. HP", "Phone")}
            </dt>
            <dd className="font-mono text-slate-800 dark:text-slate-200">
              {customer.latestPhone || "—"}
            </dd>
            {customer.latestSchool && (
              <>
                <dt className="font-semibold text-slate-500 dark:text-slate-400">
                  {tr("Sekolah", "School")}
                </dt>
                <dd className="text-slate-800 dark:text-slate-200">{customer.latestSchool}</dd>
              </>
            )}
            <dt className="font-semibold text-slate-500 dark:text-slate-400">
              {tr("Alamat", "Address")}
            </dt>
            <dd className="leading-relaxed text-slate-800 dark:text-slate-200">
              {customer.latestAddress || tr("Belum ada alamat tersimpan.", "No saved address yet.")}
            </dd>
          </dl>
        </div>

        {/* Admin Account Management Controls */}
        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {tr("Kelola Akun", "Manage Account")}
          </p>

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!nameChanged || saving) return;
              void onSave(
                customer.id,
                { name: nameInput.trim() },
                tr(
                  `Nama pelanggan diperbarui menjadi "${nameInput.trim()}".`,
                  `Customer name updated to "${nameInput.trim()}".`,
                ),
              );
            }}
          >
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              aria-label={tr("Nama pelanggan", "Customer name")}
              placeholder={tr("Nama lengkap", "Full name")}
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!nameChanged || saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              {saving ? tr("Menyimpan...", "Saving...") : tr("Simpan Nama", "Save Name")}
            </button>
          </form>

          {!isSelf && (
            <div className="flex flex-wrap gap-2 pt-1">
              {confirmToggleActive ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs dark:border-rose-500/30 dark:bg-rose-500/15">
                  <span className="font-semibold text-rose-900 dark:text-rose-200">
                    {customer.isActive
                      ? tr(
                          "Nonaktifkan akun ini? Pengguna tidak akan bisa login.",
                          "Deactivate this account? The user won't be able to sign in.",
                        )
                      : tr("Aktifkan kembali akun ini?", "Reactivate this account?")}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        await onSave(
                          customer.id,
                          { isActive: !customer.isActive },
                          customer.isActive
                            ? tr(
                                `Akun ${customer.name} dinonaktifkan.`,
                                `Account ${customer.name} deactivated.`,
                              )
                            : tr(
                                `Akun ${customer.name} diaktifkan kembali.`,
                                `Account ${customer.name} reactivated.`,
                              ),
                        );
                        setConfirmToggleActive(false);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {tr("Ya, Lanjutkan", "Yes, Continue")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmToggleActive(false)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {tr("Batal", "Cancel")}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setConfirmRoleChange(false);
                    setConfirmToggleActive(true);
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    customer.isActive
                      ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                  }`}
                >
                  {customer.isActive
                    ? tr("Nonaktifkan Akun", "Deactivate Account")
                    : tr("Aktifkan Akun", "Activate Account")}
                </button>
              )}

              {confirmRoleChange ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs dark:border-amber-500/30 dark:bg-amber-500/15">
                  <span className="font-semibold text-amber-900 dark:text-amber-200">
                    {tr(
                      `Ubah peran menjadi ${customer.isAdmin ? "Pelanggan" : "Admin"}?`,
                      `Change role to ${customer.isAdmin ? "Customer" : "Admin"}?`,
                    )}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        const nextRole = customer.isAdmin ? "customer" : "admin";
                        await onSave(
                          customer.id,
                          { role: nextRole },
                          tr(
                            `Peran ${customer.name} diubah menjadi ${nextRole === "admin" ? "Admin" : "Pelanggan"}.`,
                            `${customer.name}'s role changed to ${nextRole === "admin" ? "Admin" : "Customer"}.`,
                          ),
                        );
                        setConfirmRoleChange(false);
                      }}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      {tr("Konfirmasi", "Confirm")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRoleChange(false)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {tr("Batal", "Cancel")}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setConfirmToggleActive(false);
                    setConfirmRoleChange(true);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
                >
                  {customer.isAdmin
                    ? tr("Jadikan Pelanggan", "Demote to Customer")
                    : tr("Jadikan Admin", "Promote to Admin")}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Recent orders */}
        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr("Riwayat Pesanan", "Order History")} ({customer.orderCount})
            </p>
            {customer.orderCount > 0 && (
              <Link
                href={`/admin/pesanan?q=${encodeURIComponent(customer.name)}`}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {tr("Buka di Pesanan", "Open in Orders")}
              </Link>
            )}
          </div>

          {customer.recentOrders.length === 0 ? (
            <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
              {tr(
                "Pelanggan ini belum pernah membuat pesanan.",
                "This customer hasn't placed any orders yet.",
              )}
            </p>
          ) : (
            <ul className="space-y-2">
              {customer.recentOrders.map((o) => (
                <li
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/pesanan?order=${o.id}`}
                        className="font-mono font-bold text-slate-900 hover:text-indigo-600 hover:underline dark:text-white dark:hover:text-indigo-400"
                      >
                        {o.code}
                      </Link>
                      <OrderStatusBadge
                        status={o.status}
                        label={getOrderStatusLabel(o.status, lang, "admin")}
                      />
                    </div>
                    <p className="mt-1 text-slate-500 dark:text-slate-400">
                      {formatShortDate(o.createdAt, lang)} · {o.itemCount} pcs
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatRupiah(o.total)}
                    </span>
                    <a
                      href={invoiceUrl(o.code)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={tr("Unduh Faktur PDF", "Download Invoice PDF")}
                      aria-label={`${tr("Unduh Faktur PDF", "Download Invoice PDF")} ${o.code}`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <DocumentIcon className="h-3.5 w-3.5" />
                    </a>
                    <Link
                      href={`/admin/pesanan?order=${o.id}`}
                      title={tr("Lihat detail di Manajemen Pesanan", "View details in Order Management")}
                      aria-label={`${tr("Lihat detail pesanan", "View order details")} ${o.code}`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <ExternalIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CustomersWorkspace() {
  const { user: currentUser } = useAuth();
  const { lang, tr } = usePreferences();
  const trRef = useRef(tr);
  useEffect(() => {
    trRef.current = tr;
  }, [tr]);
  const [customers, setCustomers] = useState<AdminCustomerDTO[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [filter, setFilter] = useState<CustomerFilter>("ALL");
  const [sortBy, setSortBy] = useState<CustomerSort>("NEWEST");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      const list = await adminListCustomers();
      setCustomers(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : trRef.current("Gagal memuat daftar pelanggan.", "Failed to load customers."),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminListCustomers()
      .then((list) => {
        if (!cancelled) setCustomers(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : trRef.current("Gagal memuat daftar pelanggan.", "Failed to load customers."),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const list = customers ?? [];
    const total = list.length;
    const customerOnly = list.filter((c) => !c.isAdmin);
    const activeCount = list.filter((c) => c.isActive).length;
    const orderedCount = customerOnly.filter((c) => c.orderCount > 0).length;
    const totalRevenue = list.reduce((sum, c) => sum + c.totalSpent, 0);
    return {
      total,
      customerCount: customerOnly.length,
      adminCount: total - customerOnly.length,
      activeCount,
      orderedCount,
      totalRevenue,
    };
  }, [customers]);

  const counts = useMemo<Record<CustomerFilter, number>>(() => {
    const list = customers ?? [];
    return {
      ALL: list.length,
      ORDERED: list.filter((c) => c.orderCount > 0).length,
      NO_ORDERS: list.filter((c) => !c.isAdmin && c.orderCount === 0).length,
      INACTIVE: list.filter((c) => !c.isActive).length,
      ADMIN: list.filter((c) => c.isAdmin).length,
    };
  }, [customers]);

  const filtered = useMemo(() => {
    const list = (customers ?? []).filter((c) => {
      if (filter === "ORDERED" && c.orderCount === 0) return false;
      if (filter === "NO_ORDERS" && (c.isAdmin || c.orderCount > 0)) return false;
      if (filter === "INACTIVE" && c.isActive) return false;
      if (filter === "ADMIN" && !c.isAdmin) return false;

      const q = query.trim().toLowerCase();
      if (q) {
        const hay = [c.name, c.email, c.latestPhone, c.latestSchool, c.latestAddress]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "SPENT") return b.totalSpent - a.totalSpent;
      if (sortBy === "ORDERS") return b.orderCount - a.orderCount;
      if (sortBy === "NAME") return a.name.localeCompare(b.name, "id");
      const at = a.dateJoined ? new Date(a.dateJoined).getTime() : 0;
      const bt = b.dateJoined ? new Date(b.dateJoined).getTime() : 0;
      return bt - at;
    });
    return list;
  }, [customers, filter, query, sortBy]);

  const selected = filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const handleSaveCustomer = async (
    userId: number,
    patch: { name?: string; isActive?: boolean; role?: "customer" | "admin" },
    successMsg: string,
  ) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await adminUpdateCustomer(userId, patch);
      setCustomers((prev) =>
        prev ? prev.map((c) => (c.id === updated.id ? updated : c)) : [updated],
      );
      setNotice(successMsg);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal memperbarui data pelanggan.", "Failed to update customer data."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Intro + Actions */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            {tr("Direktori Pelanggan & Akun", "Customer & Account Directory")}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tr(
              "Lihat daftar akun terdaftar, total belanja, riwayat pesanan, dan kelola status aktif akun.",
              "Browse registered accounts, spending totals, order history, and manage account status.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!filtered.length}
            onClick={() => downloadCustomersCsv(filtered, lang)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            <DocumentIcon className="h-3.5 w-3.5" /> {tr("Ekspor CSV", "Export CSV")}
          </button>
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={() => void load(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing || loading ? tr("Memuat...", "Loading...") : tr("Segarkan", "Refresh")}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-admin-line bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/30">
              <UserIcon className="h-5 w-5" />
            </span>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">
              {stats.adminCount} Admin
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            {tr("Total Pelanggan", "Total Customers")}
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {stats.customerCount}
          </p>
        </div>

        <div className="rounded-2xl border border-admin-line bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30">
              <CheckCircleIcon className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {lang === "en" ? `of ${stats.total} accounts` : `dari ${stats.total} akun`}
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            {tr("Akun Aktif", "Active Accounts")}
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {stats.activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-admin-line bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/30">
              <BagIcon className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {stats.customerCount > 0
                ? `${Math.round((stats.orderedCount / stats.customerCount) * 100)}% ${tr("konversi", "conversion")}`
                : "0%"}
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            {tr("Pernah Memesan", "Have Ordered")}
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {stats.orderedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-admin-line bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/30">
              <WalletIcon className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            {tr("Total Belanja Lunas", "Total Paid Revenue")}
          </p>
          <p className="mt-1 truncate text-xl font-extrabold tabular-nums text-slate-900 dark:text-white sm:text-2xl">
            {formatRupiah(stats.totalRevenue)}
          </p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label={tr("Tutup error", "Dismiss error")}
            className="ml-4 rounded-lg p-1"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label={tr("Tutup notifikasi", "Dismiss notice")}
            className="ml-4 rounded-lg p-1"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <section className="rounded-2xl border border-admin-line bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800/90">
            {FILTER_TABS.map((t) => {
              const active = filter === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setFilter(t.key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs dark:bg-indigo-500"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/70 dark:hover:text-white"
                  }`}
                >
                  <span>{tr(t.labelId, t.labelEn)}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {counts[t.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1 sm:min-w-[230px]">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(
                  "Cari nama, email, HP, sekolah...",
                  "Search name, email, phone, school...",
                )}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
              />
              {query && (
                <button
                  type="button"
                  aria-label={tr("Hapus pencarian", "Clear search")}
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label={tr("Urutkan pelanggan", "Sort customers")}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CustomerSort)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="NEWEST">{tr("Terbaru mendaftar", "Newest joined")}</option>
              <option value="SPENT">{tr("Belanja tertinggi", "Highest spending")}</option>
              <option value="ORDERS">{tr("Pesanan terbanyak", "Most orders")}</option>
              <option value="NAME">{tr("Nama (A–Z)", "Name (A–Z)")}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.05fr_1fr]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-admin-line bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-admin-line px-5 py-3.5 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              {tr("Daftar Akun", "Accounts")}{" "}
              <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {filtered.length}
              </span>
            </p>
            <span className="hidden text-[11px] text-slate-400 sm:inline">
              {tr("Klik akun untuk lihat rincian & riwayat", "Click an account for details & history")}
            </span>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400">
              {tr("Memuat pelanggan...", "Loading customers...")}
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              {tr(
                "Tidak ada pengguna yang cocok dengan filter.",
                "No accounts match the current filter.",
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((c) => {
                const isSelected = selected?.id === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(c.id);
                        setMobileOpen(true);
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
                        isSelected
                          ? "bg-indigo-50/70 dark:bg-indigo-500/15"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {initials(c.name || c.email)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {c.name}
                            </p>
                            {c.isAdmin && (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                                Admin
                              </span>
                            )}
                            {!c.isActive && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                {tr("Nonaktif", "Inactive")}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {c.email}
                            {c.latestSchool ? ` · ${c.latestSchool}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupiah(c.totalSpent)}
                        </p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                          {lang === "en"
                            ? `${c.orderCount} ${c.orderCount === 1 ? "order" : "orders"}`
                            : `${c.orderCount} pesanan`}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Desktop Sticky Inspector */}
        <aside className="hidden min-w-0 lg:sticky lg:top-20 lg:block">
          {selected ? (
            <CustomerInspector
              key={selected.id}
              customer={selected}
              currentUserId={currentUser?.id}
              saving={saving}
              onSave={handleSaveCustomer}
            />
          ) : (
            <div className="rounded-2xl border border-admin-line bg-white p-10 text-center text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              {tr(
                "Pilih pelanggan di sebelah kiri untuk melihat detail akun dan riwayat pesanan.",
                "Select a customer on the left to view account details and order history.",
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && selected && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`${tr("Detail pelanggan", "Customer details")} ${selected.name}`}
        >
          <button
            type="button"
            aria-label={tr("Tutup detail pelanggan", "Close customer details")}
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-admin-bg p-4 dark:bg-slate-950">
            <CustomerInspector
              key={selected.id}
              customer={selected}
              currentUserId={currentUser?.id}
              saving={saving}
              onSave={handleSaveCustomer}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
