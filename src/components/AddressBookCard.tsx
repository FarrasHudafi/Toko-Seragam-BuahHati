"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckIcon, PinIcon, PlusIcon } from "@/components/Icons";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import {
  ApiError,
  createShippingAddress,
  deleteShippingAddress,
  listShippingAddresses,
  updateShippingAddress,
  type FallbackShippingDTO,
  type ShippingAddressDTO,
} from "@/lib/api";

const LABEL_PRESETS = ["Rumah", "Sekolah", "Kantor"] as const;

interface AddressDraft {
  label: string;
  nama: string;
  telepon: string;
  sekolah: string;
  alamat: string;
  isDefault: boolean;
}

const EMPTY_DRAFT: AddressDraft = {
  label: "Rumah",
  nama: "",
  telepon: "",
  sekolah: "",
  alamat: "",
  isDefault: true,
};

export default function AddressBookCard() {
  const { user } = useAuth();
  const { tr } = usePreferences();

  const [addresses, setAddresses] = useState<ShippingAddressDTO[]>([]);
  const [fallbackFromOrder, setFallbackFromOrder] = useState<FallbackShippingDTO | null>(null);
  const [loadedForUserId, setLoadedForUserId] = useState<number | null>(null);
  const [mode, setMode] = useState<"list" | "new" | "edit">("list");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<AddressDraft>(EMPTY_DRAFT);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loading = Boolean(user) && loadedForUserId !== user?.id;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const userId = user.id;

    async function load() {
      try {
        const res = await listShippingAddresses();
        if (cancelled) return;
        setAddresses(res.addresses);
        setFallbackFromOrder(res.fallbackFromOrder);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : tr("Gagal memuat buku alamat.", "Failed to load address book."),
        );
      } finally {
        if (!cancelled) {
          setLoadedForUserId(userId);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [user, tr]);

  const setField =
    (k: "label" | "nama" | "telepon" | "sekolah" | "alamat") =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft((prev) => ({ ...prev, [k]: e.target.value }));

  const draftValid = Boolean(draft.nama.trim() && draft.telepon.trim() && draft.alamat.trim());

  function startNew(prefill?: Partial<AddressDraft>) {
    setError(null);
    setNotice(null);
    setConfirmDeleteId(null);
    setEditingId(null);
    setDraft({
      label: prefill?.label ?? "Rumah",
      nama: prefill?.nama ?? user?.name ?? "",
      telepon: prefill?.telepon ?? "",
      sekolah: prefill?.sekolah ?? "",
      alamat: prefill?.alamat ?? "",
      isDefault: prefill?.isDefault ?? addresses.length === 0,
    });
    setMode("new");
  }

  function startEdit(addr: ShippingAddressDTO) {
    setError(null);
    setNotice(null);
    setConfirmDeleteId(null);
    setEditingId(addr.id);
    setDraft({
      label: addr.label || "Rumah",
      nama: addr.nama,
      telepon: addr.telepon,
      sekolah: addr.sekolah,
      alamat: addr.alamat,
      isDefault: addr.isDefault,
    });
    setMode("edit");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!draftValid) {
      setError(
        tr(
          "Nama penerima, nomor HP, dan alamat pengiriman wajib diisi.",
          "Recipient name, phone number, and shipping address are required.",
        ),
      );
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        label: draft.label.trim() || "Rumah",
        nama: draft.nama.trim(),
        telepon: draft.telepon.trim(),
        sekolah: draft.sekolah.trim(),
        alamat: draft.alamat.trim(),
        isDefault: draft.isDefault,
      };
      const res =
        mode === "edit" && editingId !== null
          ? await updateShippingAddress(editingId, payload)
          : await createShippingAddress(payload);
      setAddresses(res.addresses);
      setFallbackFromOrder(null);
      setMode("list");
      setEditingId(null);
      setNotice(
        mode === "edit"
          ? tr("Alamat berhasil diperbarui.", "Address updated.")
          : tr("Alamat baru berhasil disimpan.", "New address saved."),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal menyimpan alamat.", "Failed to save address."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleImportFallback() {
    if (!fallbackFromOrder) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await createShippingAddress({
        label: "Rumah",
        nama: fallbackFromOrder.nama,
        telepon: fallbackFromOrder.telepon,
        sekolah: fallbackFromOrder.sekolah,
        alamat: fallbackFromOrder.alamat,
        isDefault: true,
      });
      setAddresses(res.addresses);
      setFallbackFromOrder(null);
      setNotice(tr("Alamat dari pesanan terakhir tersimpan sebagai alamat utama.", "Latest order address saved as default."));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal menyimpan alamat.", "Failed to save address."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSetDefault(addr: ShippingAddressDTO) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await updateShippingAddress(addr.id, { isDefault: true });
      setAddresses(res.addresses);
      setNotice(tr(`"${addr.label}" dijadikan alamat utama.`, `"${addr.label}" set as default.`));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal mengubah alamat utama.", "Failed to update default address."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await deleteShippingAddress(id);
      setAddresses(res.addresses);
      setConfirmDeleteId(null);
      setNotice(tr("Alamat berhasil dihapus.", "Address deleted."));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal menghapus alamat.", "Failed to delete address."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-ink">
            {tr("Buku Alamat", "Address Book")}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {tr(
              "Dipakai otomatis saat checkout agar tidak perlu mengisi ulang setiap kali belanja.",
              "Auto-filled during checkout so you never have to retype your address.",
            )}
          </p>
        </div>
        {mode === "list" && !loading && (
          <button
            type="button"
            onClick={() => startNew()}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-85"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>{tr("Tambah alamat", "Add address")}</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <p className="mt-5 text-sm text-muted">
          {tr("Memuat daftar alamat...", "Loading saved addresses...")}
        </p>
      ) : mode !== "list" ? (
        <form onSubmit={handleSave} className="mt-5 space-y-4 rounded-2xl bg-[#f7f6f2] p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink">
            {mode === "edit"
              ? tr("Edit alamat tersimpan", "Edit saved address")
              : tr("Alamat baru", "New address")}
          </p>

          <div>
            <span className="block text-xs font-semibold text-ink">{tr("Label alamat", "Address label")}</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {LABEL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, label: preset }))}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    draft.label === preset
                      ? "border-ink bg-ink text-white"
                      : "border-neutral-300 bg-white text-ink hover:border-ink"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              value={draft.label}
              onChange={setField("label")}
              placeholder={tr("Mis. Rumah, Sekolah Anak 1", "e.g. Home, School")}
              maxLength={40}
              className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-ink">
              {tr("Nama penerima", "Recipient name")}
              <input
                value={draft.nama}
                onChange={setField("nama")}
                placeholder={tr("Nama lengkap", "Full name")}
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-normal text-ink"
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              {tr("Nomor HP", "Phone number")}
              <input
                value={draft.telepon}
                onChange={setField("telepon")}
                inputMode="tel"
                placeholder="08xx-xxxx-xxxx"
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-normal text-ink"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-ink">
            {tr("Nama sekolah (opsional)", "School name (optional)")}
            <input
              value={draft.sekolah}
              onChange={setField("sekolah")}
              placeholder={tr("Nama sekolah", "School name")}
              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-normal text-ink"
            />
          </label>

          <label className="block text-xs font-semibold text-ink">
            {tr("Alamat pengiriman", "Shipping address")}
            <textarea
              rows={3}
              value={draft.alamat}
              onChange={setField("alamat")}
              placeholder={tr("Jalan, kecamatan, kota, kode pos", "Street, district, city, postal code")}
              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-normal text-ink"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={draft.isDefault}
              onChange={(e) => setDraft((prev) => ({ ...prev, isDefault: e.target.checked }))}
              className="h-4 w-4 accent-black"
            />
            <span>{tr("Jadikan alamat utama", "Set as default address")}</span>
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={busy || !draftValid}
              className="min-h-11 flex-1 cursor-pointer rounded-full bg-ink px-5 py-2.5 text-xs font-bold uppercase text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy ? tr("Menyimpan...", "Saving...") : tr("Simpan alamat", "Save address")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setMode("list");
                setEditingId(null);
                setError(null);
              }}
              className="min-h-11 cursor-pointer rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink hover:border-ink"
            >
              {tr("Batal", "Cancel")}
            </button>
          </div>
        </form>
      ) : addresses.length > 0 ? (
        <ul className="mt-5 space-y-3">
          {addresses.map((addr) => (
            <li
              key={addr.id}
              className={`rounded-2xl border p-4 transition-colors ${
                addr.isDefault
                  ? "border-ink bg-[#f7f6f2]"
                  : "border-neutral-200 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <PinIcon className="h-4 w-4 shrink-0 text-ink" />
                  <span className="text-xs font-bold uppercase tracking-wide text-ink">
                    {addr.label}
                  </span>
                  {addr.isDefault && (
                    <span className="rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold uppercase text-ink">
                      {tr("Alamat Utama", "Default")}
                    </span>
                  )}
                </div>
              </div>

              <p className="mt-2 text-sm font-semibold text-ink">
                {addr.nama}{" "}
                <span className="font-normal text-muted">· {addr.telepon}</span>
              </p>
              {addr.sekolah && (
                <p className="mt-0.5 text-xs text-muted">{addr.sekolah}</p>
              )}
              <p className="mt-1.5 text-xs leading-relaxed text-body">{addr.alamat}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-neutral-200/70 pt-2.5 text-xs">
                {!addr.isDefault && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSetDefault(addr)}
                    className="cursor-pointer font-semibold text-ink underline underline-offset-4 hover:opacity-70"
                  >
                    {tr("Jadikan utama", "Set as default")}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => startEdit(addr)}
                  className="cursor-pointer text-muted underline underline-offset-4 hover:text-ink"
                >
                  {tr("Edit", "Edit")}
                </button>
                {confirmDeleteId === addr.id ? (
                  <span className="inline-flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(addr.id)}
                      className="cursor-pointer font-bold text-promo underline underline-offset-4"
                    >
                      {tr("Ya, hapus", "Yes, delete")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="cursor-pointer text-muted underline underline-offset-4"
                    >
                      {tr("Batal", "Cancel")}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmDeleteId(addr.id)}
                    className="cursor-pointer text-muted underline underline-offset-4 hover:text-promo"
                  >
                    {tr("Hapus", "Delete")}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : fallbackFromOrder ? (
        <div className="mt-5 rounded-2xl bg-[#f7f6f2] p-5 text-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">
            {tr("Dari pesanan terakhir Anda", "From your latest order")}
          </p>
          <p className="mt-2 font-semibold text-ink">
            {fallbackFromOrder.nama}
            {fallbackFromOrder.telepon ? ` · ${fallbackFromOrder.telepon}` : ""}
          </p>
          {fallbackFromOrder.sekolah && (
            <p className="mt-0.5 text-xs text-muted">{fallbackFromOrder.sekolah}</p>
          )}
          <p className="mt-1.5 text-xs leading-relaxed text-body">
            {fallbackFromOrder.alamat}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleImportFallback()}
              className="min-h-10 cursor-pointer rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-85 disabled:opacity-50"
            >
              {busy
                ? tr("Menyimpan...", "Saving...")
                : tr("Simpan sebagai alamat utama", "Save as default address")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                startNew({
                  nama: fallbackFromOrder.nama,
                  telepon: fallbackFromOrder.telepon,
                  sekolah: fallbackFromOrder.sekolah,
                  alamat: fallbackFromOrder.alamat,
                  isDefault: true,
                })
              }
              className="min-h-10 cursor-pointer rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-ink hover:border-ink"
            >
              {tr("Edit dulu", "Edit first")}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl bg-[#f7f6f2] p-5 text-sm leading-relaxed text-body">
          <p>
            {tr(
              "Belum ada alamat tersimpan. Simpan alamat pengiriman di sini atau langsung saat checkout di ",
              "No saved addresses yet. Add your shipping address here or save it automatically during checkout in ",
            )}
            <Link
              href="/keranjang"
              className="font-semibold text-ink underline underline-offset-4"
            >
              {tr("Keranjang & Checkout", "Cart & Checkout")}
            </Link>
            .
          </p>
          <button
            type="button"
            onClick={() => startNew()}
            className="mt-4 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-85"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>{tr("Tambah alamat pertama", "Add first address")}</span>
          </button>
        </div>
      )}
    </div>
  );
}
