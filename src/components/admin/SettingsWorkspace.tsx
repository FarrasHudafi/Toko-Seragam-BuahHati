"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminGetStoreSettings,
  adminUpdateStoreSettings,
  ApiError,
  changePassword,
  checkBackendHealth,
  type StoreSettingsDTO,
} from "@/lib/api";
import { SITE } from "@/lib/site";
import { formatDateTime } from "@/lib/orderUi";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { usePreferences } from "@/context/PreferencesContext";
import {
  CheckCircleIcon,
  CloseIcon,
  CopyIcon,
  RefreshIcon,
} from "@/components/Icons";

const inputCls =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:ring-indigo-900/40";

const labelCls = "block text-xs font-semibold text-slate-700 dark:text-slate-300";

function emptySettings(): StoreSettingsDTO {
  return {
    name: SITE.name,
    tagline: SITE.tagline,
    whatsapp: SITE.whatsapp,
    whatsappDisplay: SITE.whatsappDisplay,
    email: SITE.email,
    address: SITE.address,
    hours: SITE.hours,
    freeShippingMinQty: SITE.freeShippingMinQty,
    bankInfo: "",
    socials: {
      instagram: SITE.socials.instagram || "",
      facebook: SITE.socials.facebook || "",
      tiktok: SITE.socials.tiktok || "",
    },
    updatedAt: null,
  };
}

export default function SettingsWorkspace() {
  const { user, updateProfile } = useAuth();
  const { products, categories, refresh: refreshCatalog } = useCatalog();
  const { lang, tr } = usePreferences();

  const [storeForm, setStoreForm] = useState<StoreSettingsDTO>(emptySettings);
  const [loadingStore, setLoadingStore] = useState(true);
  const [savingStore, setSavingStore] = useState(false);

  const [profileName, setProfileName] = useState(user?.name || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [health, setHealth] = useState<"checking" | "ok" | "error">("checking");
  const [refreshingCatalog, setRefreshingCatalog] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const pingHealth = useCallback(async () => {
    setHealth("checking");
    const ok = await checkBackendHealth();
    setHealth(ok ? "ok" : "error");
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminGetStoreSettings().catch(() => null),
      checkBackendHealth(),
    ]).then(([settings, ok]) => {
      if (cancelled) return;
      if (settings) setStoreForm(settings);
      setHealth(ok ? "ok" : "error");
      setLoadingStore(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSaveStore(e: React.FormEvent) {
    e.preventDefault();
    setSavingStore(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await adminUpdateStoreSettings({
        name: storeForm.name,
        tagline: storeForm.tagline,
        whatsapp: storeForm.whatsapp,
        whatsappDisplay: storeForm.whatsappDisplay,
        email: storeForm.email,
        address: storeForm.address,
        hours: storeForm.hours,
        freeShippingMinQty: storeForm.freeShippingMinQty,
        bankInfo: storeForm.bankInfo,
        socials: storeForm.socials,
      });
      setStoreForm(updated);
      setNotice(
        tr(
          "Pengaturan toko berhasil disimpan ke database.",
          "Store settings saved to database.",
        ),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal menyimpan pengaturan toko.", "Failed to save store settings."),
      );
    } finally {
      setSavingStore(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profileName.trim()) {
      setError(tr("Nama lengkap tidak boleh kosong.", "Full name cannot be empty."));
      return;
    }
    setSavingProfile(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateProfile(profileName.trim());
      setProfileName(updated.name);
      setNotice(tr("Nama profil admin berhasil diperbarui.", "Admin display name updated."));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal memperbarui profil.", "Failed to update profile."),
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (newPassword.length < 8) {
      setError(tr("Password baru minimal 8 karakter.", "New password must be at least 8 characters."));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(tr("Konfirmasi password baru tidak cocok.", "New password confirmation does not match."));
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice(
        lang === "en"
          ? "Password updated successfully."
          : res.message || "Password berhasil diperbarui.",
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : tr("Gagal mengganti password.", "Failed to change password."),
      );
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleCopyBank() {
    if (!storeForm.bankInfo.trim()) return;
    try {
      await navigator.clipboard.writeText(storeForm.bankInfo.trim());
      setCopiedBank(true);
      window.setTimeout(() => setCopiedBank(false), 2000);
    } catch {
      /* ignore */
    }
  }

  async function handleRefreshCatalog() {
    setRefreshingCatalog(true);
    try {
      await refreshCatalog();
      setNotice(tr("Cache katalog produk berhasil disegarkan.", "Product catalog cache refreshed."));
    } finally {
      setRefreshingCatalog(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Intro */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            {tr("Pengaturan Toko & Akun Admin", "Store & Admin Account Settings")}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tr(
              "Atur identitas toko, nomor WhatsApp, info rekening pembayaran, keamanan akun, dan status sistem.",
              "Configure store identity, WhatsApp contact, payment details, account security, and system status.",
            )}
          </p>
        </div>
        {storeForm.updatedAt && (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {tr("Terakhir disimpan", "Last saved")}: {formatDateTime(storeForm.updatedAt, lang)}
          </span>
        )}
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
          <span className="inline-flex items-center gap-2">
            <CheckCircleIcon className="h-4 w-4 shrink-0" />
            {notice}
          </span>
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

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.35fr_1fr]">
        {/* Left column: Store Profile & Payment Settings */}
        <form
          onSubmit={handleSaveStore}
          className="space-y-5 rounded-2xl border border-admin-line bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="border-b border-admin-line pb-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {tr("Informasi & Operasional Toko", "Store Information & Operations")}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {tr(
                "Data ini tersimpan di database dan digunakan untuk operasional toko & tagihan WhatsApp.",
                "Stored in the database and used for store operations and WhatsApp billing messages.",
              )}
            </p>
          </div>

          {loadingStore ? (
            <div className="space-y-3 py-6">
              <div className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              <div className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={labelCls}>
                  {tr("Nama Toko", "Store Name")}
                  <input
                    required
                    value={storeForm.name}
                    onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  Tagline
                  <input
                    value={storeForm.tagline}
                    onChange={(e) => setStoreForm({ ...storeForm, tagline: e.target.value })}
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  {tr("WhatsApp (Format 62...)", "WhatsApp (62... format)")}
                  <input
                    required
                    inputMode="tel"
                    value={storeForm.whatsapp}
                    onChange={(e) => setStoreForm({ ...storeForm, whatsapp: e.target.value })}
                    placeholder="6282258690288"
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  {tr("Tampilan Nomor WhatsApp", "Display WhatsApp Number")}
                  <input
                    value={storeForm.whatsappDisplay}
                    onChange={(e) =>
                      setStoreForm({ ...storeForm, whatsappDisplay: e.target.value })
                    }
                    placeholder="082258690288"
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  {tr("Email Toko", "Store Email")}
                  <input
                    type="email"
                    required
                    value={storeForm.email}
                    onChange={(e) => setStoreForm({ ...storeForm, email: e.target.value })}
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  {tr("Min. Qty Gratis Ongkir Sekolah", "Min. Qty for Free School Shipping")}
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={storeForm.freeShippingMinQty}
                    onChange={(e) =>
                      setStoreForm({
                        ...storeForm,
                        freeShippingMinQty: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className={inputCls}
                  />
                </label>
              </div>

              <label className={labelCls}>
                {tr("Jam Operasional", "Business Hours")}
                <input
                  value={storeForm.hours}
                  onChange={(e) => setStoreForm({ ...storeForm, hours: e.target.value })}
                  placeholder={tr(
                    "Senin sampai Sabtu, 08.00 - 17.00 WIB",
                    "Monday to Saturday, 08:00 - 17:00 WIB",
                  )}
                  className={inputCls}
                />
              </label>

              <label className={labelCls}>
                {tr("Alamat Toko", "Store Address")}
                <textarea
                  required
                  rows={2}
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  className={inputCls}
                />
              </label>

              {/* Bank / Payment info */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="store-bank-info" className={labelCls}>
                    {tr(
                      "Info Rekening / Pembayaran (otomatis ikut di pesan Tagihan WA)",
                      "Bank / Payment Info (auto-included in WhatsApp invoices)",
                    )}
                  </label>
                  {storeForm.bankInfo.trim() && (
                    <button
                      type="button"
                      onClick={() => void handleCopyBank()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <CopyIcon className="h-3.5 w-3.5" />
                      {copiedBank ? tr("Tersalin!", "Copied!") : tr("Salin", "Copy")}
                    </button>
                  )}
                </div>
                <textarea
                  id="store-bank-info"
                  rows={3}
                  value={storeForm.bankInfo}
                  onChange={(e) => setStoreForm({ ...storeForm, bankInfo: e.target.value })}
                  placeholder={tr(
                    "Contoh: BCA 1234567890 a.n. Toko Seragam Buah Hati",
                    "Example: BCA 1234567890 — Toko Seragam Buah Hati",
                  )}
                  className={inputCls}
                />
              </div>

              {/* Social links */}
              <div className="border-t border-admin-line pt-4 dark:border-slate-800">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {tr("Tautan Media Sosial (Opsional)", "Social Media Links (Optional)")}
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className={labelCls}>
                    Instagram
                    <input
                      type="url"
                      value={storeForm.socials.instagram}
                      onChange={(e) =>
                        setStoreForm({
                          ...storeForm,
                          socials: { ...storeForm.socials, instagram: e.target.value },
                        })
                      }
                      placeholder="https://instagram.com/..."
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    Facebook
                    <input
                      type="url"
                      value={storeForm.socials.facebook}
                      onChange={(e) =>
                        setStoreForm({
                          ...storeForm,
                          socials: { ...storeForm.socials, facebook: e.target.value },
                        })
                      }
                      placeholder="https://facebook.com/..."
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    TikTok
                    <input
                      type="url"
                      value={storeForm.socials.tiktok}
                      onChange={(e) =>
                        setStoreForm({
                          ...storeForm,
                          socials: { ...storeForm.socials, tiktok: e.target.value },
                        })
                      }
                      placeholder="https://tiktok.com/@..."
                      className={inputCls}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end border-t border-admin-line pt-4 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={savingStore}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                >
                  {savingStore
                    ? tr("Menyimpan...", "Saving...")
                    : tr("Simpan Pengaturan Toko", "Save Store Settings")}
                </button>
              </div>
            </>
          )}
        </form>

        {/* Right column: Admin Profile, Password & System Health */}
        <div className="space-y-6">
          {/* Admin Profile */}
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-admin-line bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {tr("Profil Admin Aktif", "Active Admin Profile")}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {tr("Login sebagai", "Signed in as")}{" "}
                <span className="font-mono">{user?.email}</span>
              </p>
            </div>
            <label className={labelCls}>
              {tr("Nama Tampilan Admin", "Admin Display Name")}
              <input
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className={inputCls}
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile || profileName.trim() === (user?.name || "")}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                {savingProfile
                  ? tr("Menyimpan...", "Saving...")
                  : tr("Perbarui Nama", "Update Name")}
              </button>
            </div>
          </form>

          {/* Change Password */}
          <form
            onSubmit={handleChangePassword}
            className="space-y-4 rounded-2xl border border-admin-line bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {tr("Ganti Password", "Change Password")}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  "Gunakan minimal 8 karakter. Sesi login Anda tetap aktif setelah password diubah.",
                  "Use at least 8 characters. Your login session stays active after updating.",
                )}
              </p>
            </div>
            <label className={labelCls}>
              {tr("Password Saat Ini", "Current Password")}
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              {tr("Password Baru", "New Password")}
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              {tr("Konfirmasi Password Baru", "Confirm New Password")}
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputCls}
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                {savingPassword
                  ? tr("Memproses...", "Updating...")
                  : tr("Ganti Password", "Change Password")}
              </button>
            </div>
          </form>

          {/* System Health */}
          <div className="space-y-4 rounded-2xl border border-admin-line bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {tr("Status Sistem", "System Status")}
            </h3>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {tr("Koneksi Backend Django", "Django Backend Connection")}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    health === "ok"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : health === "error"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300"
                        : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      health === "ok"
                        ? "bg-emerald-600"
                        : health === "error"
                          ? "bg-rose-600"
                          : "bg-slate-400"
                    }`}
                  />
                  {health === "ok"
                    ? "Online"
                    : health === "error"
                      ? tr("Terputus", "Offline")
                      : tr("Memeriksa...", "Checking...")}
                </span>
              </div>
              <p className="mt-2 text-slate-500 dark:text-slate-400">
                {lang === "en" ? (
                  <>
                    Active catalog:{" "}
                    <strong className="text-slate-800 dark:text-slate-200">{products.length}</strong>{" "}
                    products across{" "}
                    <strong className="text-slate-800 dark:text-slate-200">{categories.length}</strong>{" "}
                    categories.
                  </>
                ) : (
                  <>
                    Katalog aktif:{" "}
                    <strong className="text-slate-800 dark:text-slate-200">{products.length}</strong>{" "}
                    produk dalam{" "}
                    <strong className="text-slate-800 dark:text-slate-200">{categories.length}</strong>{" "}
                    kategori.
                  </>
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void pingHealth()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshIcon className="h-3.5 w-3.5" /> {tr("Cek Server", "Ping Server")}
                </button>
                <button
                  type="button"
                  disabled={refreshingCatalog}
                  onClick={() => void handleRefreshCatalog()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshIcon className={`h-3.5 w-3.5 ${refreshingCatalog ? "animate-spin" : ""}`} />
                  {tr("Segarkan Katalog", "Refresh Catalog")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
