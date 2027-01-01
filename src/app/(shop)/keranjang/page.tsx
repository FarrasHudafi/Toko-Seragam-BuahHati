"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import ProductImage from "@/components/ProductImage";
import {
  CheckCircleIcon,
  CheckIcon,
  MinusIcon,
  PinIcon,
  PlusIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/Icons";
import { useStore } from "@/context/StoreContext";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import { formatRupiah, SITE } from "@/lib/site";
import {
  ApiError,
  createOrder,
  createShippingAddress,
  deleteShippingAddress,
  invoiceUrl,
  listShippingAddresses,
  updateShippingAddress,
  type OrderDTO,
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

function pickDefaultAddressId(list: ShippingAddressDTO[]): number | null {
  return (list.find((a) => a.isDefault) ?? list[0])?.id ?? null;
}

export default function CartPage() {
  const { ready: storeReady, lines, totalQty, subtotal, setQty, removeLine, clearCart } = useStore();
  const { user, ready: authReady } = useAuth();
  const { tr } = usePreferences();

  // Saved addresses state
  const [addresses, setAddresses] = useState<ShippingAddressDTO[]>([]);
  const [loadedForUserId, setLoadedForUserId] = useState<number | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [fromPreviousOrder, setFromPreviousOrder] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addressFormMode, setAddressFormMode] = useState<"none" | "new" | "edit">("none");
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  // Address form draft (used for first-time checkout AND inline add/edit)
  const [draft, setDraft] = useState<AddressDraft>(EMPTY_DRAFT);
  const [saveForNext, setSaveForNext] = useState(true);
  const [catatan, setCatatan] = useState("");

  // Order submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<OrderDTO | null>(null);

  const addressesLoading = Boolean(user) && loadedForUserId !== user?.id;

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    const userId = user.id;
    const userName = user.name;

    async function loadAddresses() {
      try {
        const res = await listShippingAddresses();
        if (cancelled) return;
        setAddresses(res.addresses);
        setSelectedAddressId(pickDefaultAddressId(res.addresses));
        setPickerOpen(false);
        setAddressFormMode("none");
        setEditingAddressId(null);
        setAddressError(null);

        if (res.addresses.length === 0) {
          if (res.fallbackFromOrder) {
            setDraft({
              label: "Rumah",
              nama: res.fallbackFromOrder.nama || userName || "",
              telepon: res.fallbackFromOrder.telepon || "",
              sekolah: res.fallbackFromOrder.sekolah || "",
              alamat: res.fallbackFromOrder.alamat || "",
              isDefault: true,
            });
            setFromPreviousOrder(true);
          } else {
            setDraft({ ...EMPTY_DRAFT, nama: userName || "" });
            setFromPreviousOrder(false);
          }
          setSaveForNext(true);
        } else {
          setFromPreviousOrder(false);
        }
      } catch {
        if (cancelled) return;
        // Graceful fallback: keep manual form usable even if address fetch fails.
        setAddresses([]);
        setSelectedAddressId(null);
        setDraft((prev) => ({
          ...prev,
          nama: prev.nama || userName || "",
        }));
      } finally {
        if (!cancelled) {
          setLoadedForUserId(userId);
        }
      }
    }

    void loadAddresses();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ??
    addresses.find((a) => a.isDefault) ??
    addresses[0] ??
    null;

  const free = totalQty >= SITE.freeShippingMinQty;
  const usingFirstTimeForm = !addressesLoading && addresses.length === 0;
  const isEditingInlineAddress = addresses.length > 0 && addressFormMode !== "none";

  const draftValid = Boolean(draft.nama.trim() && draft.telepon.trim() && draft.alamat.trim());
  const canSubmit = !addressesLoading && !isEditingInlineAddress && (usingFirstTimeForm ? draftValid : Boolean(selectedAddress));

  const setDraftField =
    (k: "label" | "nama" | "telepon" | "sekolah" | "alamat") =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft((prev) => ({ ...prev, [k]: e.target.value }));

  function openNewAddressForm() {
    setAddressError(null);
    setConfirmDeleteId(null);
    setEditingAddressId(null);
    setDraft({
      label: "Rumah",
      nama: user?.name || "",
      telepon: selectedAddress?.telepon || "",
      sekolah: "",
      alamat: "",
      isDefault: addresses.length === 0,
    });
    setAddressFormMode("new");
  }

  function openEditAddressForm(addr: ShippingAddressDTO) {
    setAddressError(null);
    setConfirmDeleteId(null);
    setEditingAddressId(addr.id);
    setDraft({
      label: addr.label || "Rumah",
      nama: addr.nama,
      telepon: addr.telepon,
      sekolah: addr.sekolah,
      alamat: addr.alamat,
      isDefault: addr.isDefault,
    });
    setAddressFormMode("edit");
  }

  async function handleSaveInlineAddress() {
    if (!draftValid) {
      setAddressError(tr("Nama penerima, nomor HP, dan alamat wajib diisi.", "Recipient name, phone, and address are required."));
      return;
    }
    setAddressError(null);
    setSavingAddress(true);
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
        addressFormMode === "edit" && editingAddressId !== null
          ? await updateShippingAddress(editingAddressId, payload)
          : await createShippingAddress(payload);
      setAddresses(res.addresses);
      setSelectedAddressId(res.address.id);
      setAddressFormMode("none");
      setEditingAddressId(null);
      setPickerOpen(false);
    } catch (err) {
      setAddressError(err instanceof ApiError ? err.message : tr("Gagal menyimpan alamat.", "Failed to save address."));
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleSetDefaultAddress(addr: ShippingAddressDTO) {
    setAddressError(null);
    setSavingAddress(true);
    try {
      const res = await updateShippingAddress(addr.id, { isDefault: true });
      setAddresses(res.addresses);
      setSelectedAddressId(res.address.id);
    } catch (err) {
      setAddressError(err instanceof ApiError ? err.message : tr("Gagal mengubah alamat utama.", "Failed to update default address."));
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleDeleteAddress(id: number) {
    setAddressError(null);
    setSavingAddress(true);
    try {
      const res = await deleteShippingAddress(id);
      setAddresses(res.addresses);
      setConfirmDeleteId(null);
      if (selectedAddressId === id) {
        setSelectedAddressId(pickDefaultAddressId(res.addresses));
      }
      if (res.addresses.length === 0) {
        setPickerOpen(false);
        setAddressFormMode("none");
        setDraft({ ...EMPTY_DRAFT, nama: user?.name || "" });
        setSaveForNext(true);
      }
    } catch (err) {
      setAddressError(err instanceof ApiError ? err.message : tr("Gagal menghapus alamat.", "Failed to delete address."));
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setSubmitting(true);

    const shipping = usingFirstTimeForm
      ? {
          nama: draft.nama.trim(),
          telepon: draft.telepon.trim(),
          sekolah: draft.sekolah.trim() || undefined,
          alamat: draft.alamat.trim(),
          saveAddress: saveForNext,
          addressLabel: draft.label.trim() || "Rumah",
          setDefaultAddress: true,
        }
      : {
          nama: selectedAddress!.nama,
          telepon: selectedAddress!.telepon,
          sekolah: selectedAddress!.sekolah || undefined,
          alamat: selectedAddress!.alamat,
        };

    try {
      const order = await createOrder({
        ...shipping,
        catatan: catatan.trim() || undefined,
        items: lines.map((l) => ({
          slug: l.slug,
          name: l.product.name,
          color: l.color,
          size: l.size,
          qty: l.qty,
          unit_price: l.product.price,
        })),
      });
      setPlacedOrder(order);
      clearCart();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal membuat pesanan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  // ── Loading ────────────────────────────────────────────────────────
  if (!storeReady || !authReady) {
    return (
      <PageShell title={tr("Keranjang & Checkout", "Cart & Checkout")} intro={tr("Memuat...", "Loading...")}>
        <p className="py-12 text-sm">{tr("Memuat keranjang belanja...", "Loading shopping cart...")}</p>
      </PageShell>
    );
  }

  // ── Success state ─────────────────────────────────────────────────
  if (placedOrder) {
    return (
      <PageShell title="Pesanan Berhasil Dibuat" intro={`Kode pesanan Anda: ${placedOrder.code}`}>
        <div className="max-w-lg space-y-6 border-t border-neutral-200 pt-8">
          <div className="flex items-center gap-3 text-green-700">
            <CheckCircleIcon className="h-6 w-6" />
            <span className="font-medium">Terima kasih, {placedOrder.nama}!</span>
          </div>

          <dl className="divide-y divide-neutral-200 border-y border-neutral-200 text-sm">
            <div className="flex justify-between py-3"><dt>Kode pesanan</dt><dd className="font-bold text-ink">{placedOrder.code}</dd></div>
            <div className="flex justify-between py-3"><dt>Status</dt><dd>{placedOrder.statusLabel}</dd></div>
          </dl>

          {/* Itemized order detail */}
          <div className="border border-neutral-200">
            <p className="bg-soft px-4 py-2 text-xs font-bold uppercase text-ink">Rincian Pesanan</p>
            <ul className="divide-y divide-neutral-100 text-sm">
              {placedOrder.items.map((it, idx) => (
                <li key={idx} className="flex flex-wrap justify-between gap-x-4 px-4 py-3">
                  <div>
                    <p className="font-medium text-ink">{idx + 1}. {it.name}</p>
                    <p className="text-xs text-muted">{it.color} | Ukuran {it.size} | Qty {it.qty}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted">Rp {it.unitPrice.toLocaleString("id-ID")} × {it.qty}</p>
                    <p className="font-bold text-ink">Rp {(it.unitPrice * it.qty).toLocaleString("id-ID")}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-t border-neutral-200 bg-soft px-4 py-3 text-sm">
              <span className="font-bold text-ink">Total ({placedOrder.items.reduce((s, i) => s + i.qty, 0)} pcs)</span>
              <span className="font-bold text-ink">{formatRupiah(placedOrder.total)}</span>
            </div>
          </div>

          {/* Customer shipping info */}
          <dl className="divide-y divide-neutral-200 border-y border-neutral-200 text-sm">
            <div className="flex justify-between py-2"><dt className="text-muted">Nama</dt><dd className="text-ink">{placedOrder.nama}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted">No. HP</dt><dd className="text-ink">{placedOrder.telepon}</dd></div>
            {placedOrder.sekolah && (
              <div className="flex justify-between py-2"><dt className="text-muted">Sekolah</dt><dd className="text-ink">{placedOrder.sekolah}</dd></div>
            )}
            <div className="flex justify-between gap-4 py-2"><dt className="shrink-0 text-muted">Alamat</dt><dd className="text-right text-ink">{placedOrder.alamat}</dd></div>
          </dl>

          <p className="text-sm text-muted">
            Admin akan mengonfirmasi stok dan ongkir. Anda dapat mengecek status dan download invoice di halaman{" "}
            <Link href="/akun" className="font-medium text-ink underline underline-offset-4 hover:text-neutral-700">Akun</Link>.
          </p>

          {/* WA payment flow — full order breakdown + payment request in one message */}
          {(() => {
            const qtySum = placedOrder.items.reduce((s, i) => s + i.qty, 0);
            const itemsBlock = placedOrder.items.map(
              (it, idx) =>
                `${idx + 1}. ${it.name}\n` +
                `   Warna: ${it.color} | Ukuran: ${it.size} | Jumlah: ${it.qty}\n` +
                `   Rp ${it.unitPrice.toLocaleString("id-ID")} x ${it.qty} = Rp ${(it.unitPrice * it.qty).toLocaleString("id-ID")}`,
            ).join("\n\n");

            const waMsg = [
              `Halo Seragam Buah Hati, saya ${placedOrder.nama}.`,
              `Kode pesanan: ${placedOrder.code}`,
              ``,
              itemsBlock,
              ``,
              `Total ${qtySum} pcs: Rp ${placedOrder.total.toLocaleString("id-ID")}`,
              ``,
              `Nama : ${placedOrder.nama}`,
              `No. HP : ${placedOrder.telepon || "(belum diisi)"}`,
              `Alamat : ${placedOrder.alamat || "(belum diisi)"}`,
              ``,
              `Mohon info rekening / cara pembayaran. Terima kasih.`,
            ].join("\n");

            return (
              <div className="rounded border border-green-200 bg-green-50 p-4">
                <p className="mb-3 text-xs font-bold text-green-800">Langkah selanjutnya</p>
                <ol className="mb-4 list-decimal space-y-1 pl-4 text-xs text-green-900">
                  <li>Klik tombol di bawah — pesan rincian order sudah terisi otomatis</li>
                  <li>Lakukan transfer sesuai nominal total, lalu screenshot bukti</li>
                  <li>Kirim screenshot ke admin di WA yang sama</li>
                  <li>Admin konfirmasi → cek status Lunas di halaman <strong>Akun</strong></li>
                </ol>
                <a
                  href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(waMsg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-green-600 px-5 py-3 text-xs font-bold uppercase text-white hover:bg-green-700"
                >
                  <WhatsAppIcon className="h-4 w-4" /> Kirim Rincian & Request Pembayaran ke WA
                </a>
              </div>
            );
          })()}

          <div className="flex flex-wrap gap-3">
            <a
              href={invoiceUrl(placedOrder.code)}
              target="_blank"
              rel="noopener noreferrer"
              className="hp-btn-primary inline-block bg-brand px-8 py-4 text-xs font-bold uppercase text-ink hover:bg-yellow-300"
            >
              Download Invoice PDF
            </a>
            <Link href="/akun" className="inline-block border border-neutral-300 px-8 py-4 text-xs font-bold uppercase text-ink hover:bg-neutral-50">
              Lihat riwayat pesanan
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  // ── Empty cart ────────────────────────────────────────────────────
  if (lines.length === 0) {
    return (
      <PageShell
        title={tr("Keranjang Belanja", "Shopping Cart")}
        intro={tr(
          "Periksa pesanan, isi data pengiriman, lalu kirim. Admin mengonfirmasi stok, ongkir dan cara pembayaran.",
          "Review your items, enter shipping details, and submit. Admin confirms stock, shipping fee, and payment.",
        )}
      >
        <div className="py-16 text-center">
          <p className="font-display text-2xl font-extrabold text-ink">
            {tr("Keranjang Anda masih kosong", "Your shopping cart is empty")}
          </p>
          <p className="mt-2 text-sm">
            {tr(
              "Pilih seragam, tentukan warna dan ukuran, lalu tambahkan ke keranjang.",
              "Pick a uniform, choose color and size, then add it to your cart.",
            )}
          </p>
          <Link
            href="/kategori/semua"
            className="hp-btn-primary mt-6 inline-block bg-ink px-10 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800"
          >
            {tr("Mulai belanja", "Start shopping")}
          </Link>
        </div>
      </PageShell>
    );
  }

  // ── Not logged in ────────────────────────────────────────────────
  if (!user) {
    return (
      <PageShell
        title={tr("Keranjang & Checkout", "Cart & Checkout")}
        intro={tr(
          "Periksa pesanan, isi data pengiriman, lalu kirim. Login diperlukan untuk membuat pesanan.",
          "Review your order, enter shipping details, and submit. Sign in is required to place an order.",
        )}
      >
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <section aria-label={tr("Isi keranjang", "Cart items")}>
            <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
              {lines.map((l) => (
                <li key={`${l.slug}|${l.color}|${l.size}`} className="flex gap-3 py-5 sm:gap-4">
                  <Link href={`/produk/${l.slug}`} className="block h-20 w-20 shrink-0 overflow-hidden sm:h-28 sm:w-28">
                    <ProductImage product={l.product} color={l.color} />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                      <Link href={`/produk/${l.slug}`} className="font-medium text-ink hover:underline">{l.product.name}</Link>
                      <span className="shrink-0 font-bold text-ink">{formatRupiah(l.product.price * l.qty)}</span>
                    </div>
                    <p className="mt-1 text-muted">{l.color} / Ukuran {l.size}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center border border-neutral-300">
                        <button type="button" aria-label="Kurangi" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty - 1)}><MinusIcon className="h-4 w-4" /></button>
                        <span className="min-w-10 text-center text-ink">{l.qty}</span>
                        <button type="button" aria-label="Tambah" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty + 1)}><PlusIcon className="h-4 w-4" /></button>
                      </div>
                      <button type="button" className="text-xs text-muted underline hover:text-ink" onClick={() => removeLine(l.slug, l.color, l.size)}>Hapus</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between text-sm">
              <Link href="/kategori/semua" className="underline underline-offset-4 hover:text-ink">Lanjut belanja</Link>
              <button type="button" onClick={clearCart} className="text-muted underline underline-offset-4 hover:text-ink">{tr("Kosongkan keranjang", "Empty cart")}</button>
            </div>
          </section>

          <aside aria-label={tr("Login diperlukan", "Login required")} className="h-fit bg-soft p-6">
            <h2 className="font-display text-xl font-extrabold">
              {tr("Login Diperlukan", "Sign In Required")}
            </h2>
            <p className="mt-3 text-sm text-muted">
              {tr(
                "Silakan login atau daftar akun untuk melanjutkan pesanan Anda. Pesanan Anda tersimpan dan tidak akan hilang.",
                "Please sign in or create an account to complete your order. Your cart items are safely saved.",
              )}
            </p>
            <div className="mt-6 space-y-3">
              <Link href="/login?next=/keranjang" className="hp-btn-primary flex w-full items-center justify-center bg-ink py-4 text-sm font-bold uppercase text-white hover:bg-neutral-800">
                {tr("Login", "Sign In")}
              </Link>
              <Link href="/register?next=/keranjang" className="flex w-full items-center justify-center border border-neutral-300 bg-white py-4 text-sm font-bold uppercase text-ink hover:bg-neutral-50">
                {tr("Daftar akun baru", "Create account")}
              </Link>
            </div>
            <p className="mt-6 text-xs text-muted">
              {tr("Pesanan Anda:", "Your order:")} {totalQty} pcs · {formatRupiah(subtotal)}
            </p>
          </aside>
        </div>
      </PageShell>
    );
  }

  // ── Logged in – cart + saved address checkout ─────────────────────
  const waCustomerName = usingFirstTimeForm
    ? draft.nama || user.name
    : selectedAddress?.nama || user.name;

  return (
    <PageShell
      title={tr("Keranjang & Checkout", "Cart & Checkout")}
      intro={tr(
        "Periksa pesanan, pilih alamat pengiriman, lalu kirim. Admin mengonfirmasi stok, ongkir dan cara pembayaran.",
        "Review your order, choose a shipping address, and submit. Admin confirms stock, shipping fee, and payment.",
      )}
    >
      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        {/* Cart items */}
        <section aria-label={tr("Isi keranjang", "Cart items")}>
          <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
            {lines.map((l) => (
              <li key={`${l.slug}|${l.color}|${l.size}`} className="flex gap-3 py-5 sm:gap-4">
                <Link href={`/produk/${l.slug}`} className="block h-20 w-20 shrink-0 overflow-hidden sm:h-28 sm:w-28">
                  <ProductImage product={l.product} color={l.color} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <Link href={`/produk/${l.slug}`} className="font-medium text-ink hover:underline">{l.product.name}</Link>
                    <span className="shrink-0 font-bold text-ink">{formatRupiah(l.product.price * l.qty)}</span>
                  </div>
                  <p className="mt-1 text-muted">{l.color} / Ukuran {l.size}</p>
                  <p className="text-muted">{formatRupiah(l.product.price)} per pcs</p>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex items-center border border-neutral-300">
                      <button type="button" aria-label="Kurangi" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty - 1)}><MinusIcon className="h-4 w-4" /></button>
                      <span className="min-w-10 text-center text-ink">{l.qty}</span>
                      <button type="button" aria-label="Tambah" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty + 1)}><PlusIcon className="h-4 w-4" /></button>
                    </div>
                    <button type="button" className="text-xs text-muted underline hover:text-ink" onClick={() => removeLine(l.slug, l.color, l.size)}>Hapus</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <Link href="/kategori/semua" className="underline underline-offset-4 hover:text-ink">Lanjut belanja</Link>
            <button type="button" onClick={clearCart} className="text-muted underline underline-offset-4 hover:text-ink">{tr("Kosongkan keranjang", "Empty cart")}</button>
          </div>
        </section>

        {/* Summary + shipping address + form */}
        <aside aria-label={tr("Ringkasan dan data pengiriman", "Order summary and shipping")} className="h-fit bg-soft p-6">
          <h2 className="font-display text-2xl font-extrabold">{tr("Ringkasan", "Summary")}</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>{tr("Jumlah barang", "Quantity")}</dt><dd className="text-ink">{totalQty} pcs</dd></div>
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-bold text-ink">{formatRupiah(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>{tr("Ongkir", "Shipping")}</dt><dd className="text-ink">{free ? tr("Gratis", "Free") : tr("Dikonfirmasi admin", "Confirmed by admin")}</dd></div>
          </dl>
          {!free && (
            <p className="mt-3 flex items-start gap-2 bg-brand-soft p-3 text-xs text-ink">
              <TruckIcon className="mt-0.5 h-4 w-4 shrink-0" />{" "}
              {tr(
                `Tambah ${SITE.freeShippingMinQty - totalQty} pcs lagi untuk gratis ongkir pesanan sekolah.`,
                `Add ${SITE.freeShippingMinQty - totalQty} more pcs for free school bulk shipping.`,
              )}
            </p>
          )}

          <form className="mt-6 space-y-4 border-t border-neutral-300 pt-6" onSubmit={handleSubmit}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-extrabold">
                {tr("Alamat pengiriman", "Shipping address")}
              </h3>
              {!addressesLoading && addresses.length > 0 && addressFormMode === "none" && (
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen((v) => !v);
                    setConfirmDeleteId(null);
                    setAddressError(null);
                  }}
                  className="cursor-pointer text-xs font-bold text-ink underline underline-offset-4 hover:opacity-70"
                >
                  {pickerOpen
                    ? tr("Tutup daftar", "Close list")
                    : addresses.length > 1
                      ? tr(`Ganti (${addresses.length})`, `Change (${addresses.length})`)
                      : tr("Ubah / Tambah", "Edit / Add")}
                </button>
              )}
            </div>

            {addressesLoading ? (
              <div className="border border-neutral-200 bg-white p-4 text-xs text-muted">
                {tr("Memuat alamat tersimpan...", "Loading saved addresses...")}
              </div>
            ) : usingFirstTimeForm ? (
              /* ── First-time checkout: form open immediately, auto-saves on submit ── */
              <div className="space-y-4">
                {fromPreviousOrder ? (
                  <p className="border border-neutral-200 bg-white px-3 py-2.5 text-xs text-body">
                    {tr(
                      "Diisi otomatis dari pesanan terakhir Anda. Periksa sebentar lalu pesan untuk menyimpan sebagai alamat utama.",
                      "Pre-filled from your latest order. Review briefly and place your order to save as default.",
                    )}
                  </p>
                ) : (
                  <p className="text-xs text-muted">
                    {tr(
                      "Isi sekali saja — alamat otomatis tersimpan untuk pembelian berikutnya.",
                      "Fill once — your address will be saved for future purchases.",
                    )}
                  </p>
                )}

                <div>
                  <span className="block text-xs font-bold text-ink">{tr("Label alamat", "Address label")}</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {LABEL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, label: preset }))}
                        className={`cursor-pointer border px-3 py-1 text-xs font-semibold transition-colors ${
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
                    onChange={setDraftField("label")}
                    placeholder={tr("Atau ketik label lain (mis. Rumah Nenek)", "Or enter another label")}
                    maxLength={40}
                    className="mt-2 w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm font-normal text-ink"
                  />
                </div>

                {([
                  ["nama", tr("Nama lengkap", "Full name"), tr("Nama penerima", "Recipient name")],
                  ["telepon", tr("Nomor HP", "Phone number"), "08xx-xxxx-xxxx"],
                  ["sekolah", tr("Nama sekolah (opsional)", "School name (optional)"), tr("Nama sekolah", "School name")],
                ] as const).map(([k, label, ph]) => (
                  <label key={k} className="block text-xs font-bold text-ink">
                    {label}
                    <input
                      value={draft[k]}
                      onChange={setDraftField(k)}
                      placeholder={ph}
                      inputMode={k === "telepon" ? "tel" : undefined}
                      className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
                    />
                  </label>
                ))}
                <label className="block text-xs font-bold text-ink">
                  {tr("Alamat pengiriman", "Shipping address")}
                  <textarea
                    rows={3}
                    value={draft.alamat}
                    onChange={setDraftField("alamat")}
                    placeholder={tr("Jalan, kecamatan, kota, kode pos", "Street, district, city, postal code")}
                    className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
                  />
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={saveForNext}
                    onChange={(e) => setSaveForNext(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-black"
                  />
                  <span>
                    {tr(
                      "Simpan alamat ini sebagai alamat utama untuk pembelian berikutnya",
                      "Save this address as default for future orders",
                    )}
                  </span>
                </label>
              </div>
            ) : addressFormMode !== "none" ? (
              /* ── Inline Add / Edit saved address form ── */
              <div className="space-y-3 border border-neutral-300 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-ink">
                  {addressFormMode === "edit"
                    ? tr("Edit alamat tersimpan", "Edit saved address")
                    : tr("Tambah alamat baru", "Add new address")}
                </p>

                <div>
                  <span className="block text-xs font-bold text-ink">{tr("Label", "Label")}</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {LABEL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, label: preset }))}
                        className={`cursor-pointer border px-2.5 py-1 text-xs font-semibold transition-colors ${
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
                    onChange={setDraftField("label")}
                    placeholder={tr("Label alamat", "Address label")}
                    maxLength={40}
                    className="mt-2 w-full border border-neutral-300 bg-white px-3 py-2 text-sm text-ink"
                  />
                </div>

                {([
                  ["nama", tr("Nama penerima", "Recipient name"), tr("Nama lengkap penerima", "Full name")],
                  ["telepon", tr("Nomor HP", "Phone number"), "08xx-xxxx-xxxx"],
                  ["sekolah", tr("Nama sekolah (opsional)", "School name (optional)"), tr("Nama sekolah", "School name")],
                ] as const).map(([k, label, ph]) => (
                  <label key={k} className="block text-xs font-bold text-ink">
                    {label}
                    <input
                      value={draft[k]}
                      onChange={setDraftField(k)}
                      placeholder={ph}
                      inputMode={k === "telepon" ? "tel" : undefined}
                      className="mt-1 w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm font-normal text-ink"
                    />
                  </label>
                ))}

                <label className="block text-xs font-bold text-ink">
                  {tr("Alamat pengiriman", "Shipping address")}
                  <textarea
                    rows={3}
                    value={draft.alamat}
                    onChange={setDraftField("alamat")}
                    placeholder={tr("Jalan, kecamatan, kota, kode pos", "Street, district, city, postal code")}
                    className="mt-1 w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm font-normal text-ink"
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

                {addressError && (
                  <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{addressError}</div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingAddress || !draftValid}
                    onClick={() => void handleSaveInlineAddress()}
                    className="hp-btn-primary flex-1 cursor-pointer bg-ink px-4 py-3 text-xs font-bold uppercase text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
                  >
                    {savingAddress ? tr("Menyimpan...", "Saving...") : tr("Simpan & gunakan", "Save & use")}
                  </button>
                  <button
                    type="button"
                    disabled={savingAddress}
                    onClick={() => {
                      setAddressFormMode("none");
                      setEditingAddressId(null);
                      setAddressError(null);
                    }}
                    className="cursor-pointer border border-neutral-300 bg-white px-4 py-3 text-xs font-bold uppercase text-ink hover:bg-neutral-50"
                  >
                    {tr("Batal", "Cancel")}
                  </button>
                </div>
              </div>
            ) : (
              /* ── Repeat buyer: compact selected address card + optional address switcher ── */
              <div className="space-y-3">
                {selectedAddress && !pickerOpen && (
                  <div className="border border-ink bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PinIcon className="h-4 w-4 shrink-0 text-ink" />
                        <span className="text-xs font-bold uppercase tracking-wide text-ink">
                          {selectedAddress.label}
                        </span>
                        {selectedAddress.isDefault && (
                          <span className="bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink">
                            {tr("Utama", "Default")}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditAddressForm(selectedAddress)}
                        className="cursor-pointer text-xs text-muted underline underline-offset-4 hover:text-ink"
                      >
                        {tr("Edit", "Edit")}
                      </button>
                    </div>
                    <p className="mt-2 text-sm font-bold text-ink">
                      {selectedAddress.nama}{" "}
                      <span className="font-normal text-muted">· {selectedAddress.telepon}</span>
                    </p>
                    {selectedAddress.sekolah && (
                      <p className="mt-0.5 text-xs text-muted">{selectedAddress.sekolah}</p>
                    )}
                    <p className="mt-1.5 text-xs leading-relaxed text-body">
                      {selectedAddress.alamat}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-neutral-100 pt-2.5 text-xs">
                      <button
                        type="button"
                        onClick={openNewAddressForm}
                        className="cursor-pointer font-semibold text-ink underline underline-offset-4 hover:opacity-70"
                      >
                        + {tr("Tambah alamat lain", "Add another address")}
                      </button>
                      <Link
                        href="/akun?tab=profil"
                        className="text-muted underline underline-offset-4 hover:text-ink"
                      >
                        {tr("Kelola di Akun", "Manage in Account")}
                      </Link>
                    </div>
                  </div>
                )}

                {pickerOpen && (
                  <div className="space-y-2.5">
                    {addressError && (
                      <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{addressError}</div>
                    )}
                    {addresses.map((addr) => {
                      const active = selectedAddress?.id === addr.id;
                      return (
                        <div
                          key={addr.id}
                          className={`border bg-white p-3.5 transition-colors ${
                            active ? "border-ink" : "border-neutral-200 hover:border-neutral-400"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setPickerOpen(false);
                              setConfirmDeleteId(null);
                            }}
                            className="block w-full cursor-pointer text-left"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-bold uppercase tracking-wide text-ink">
                                  {addr.label}
                                </span>
                                {addr.isDefault && (
                                  <span className="bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink">
                                    {tr("Utama", "Default")}
                                  </span>
                                )}
                              </div>
                              {active && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ink">
                                  <CheckIcon className="h-3.5 w-3.5" /> {tr("Dipilih", "Selected")}
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-sm font-bold text-ink">
                              {addr.nama} <span className="font-normal text-muted">· {addr.telepon}</span>
                            </p>
                            {addr.sekolah && <p className="text-xs text-muted">{addr.sekolah}</p>}
                            <p className="mt-1 text-xs leading-relaxed text-body">{addr.alamat}</p>
                          </button>

                          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-neutral-100 pt-2 text-xs">
                            {!addr.isDefault && (
                              <button
                                type="button"
                                disabled={savingAddress}
                                onClick={() => void handleSetDefaultAddress(addr)}
                                className="cursor-pointer font-medium text-ink underline underline-offset-4 hover:opacity-70"
                              >
                                {tr("Jadikan utama", "Set default")}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={savingAddress}
                              onClick={() => openEditAddressForm(addr)}
                              className="cursor-pointer text-muted underline underline-offset-4 hover:text-ink"
                            >
                              {tr("Edit", "Edit")}
                            </button>
                            {confirmDeleteId === addr.id ? (
                              <span className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={savingAddress}
                                  onClick={() => void handleDeleteAddress(addr.id)}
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
                                disabled={savingAddress}
                                onClick={() => setConfirmDeleteId(addr.id)}
                                className="cursor-pointer text-muted underline underline-offset-4 hover:text-promo"
                              >
                                {tr("Hapus", "Delete")}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={openNewAddressForm}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-dashed border-neutral-400 bg-white py-3 text-xs font-bold uppercase text-ink hover:border-ink"
                    >
                      <PlusIcon className="h-4 w-4" /> {tr("Tambah alamat baru", "Add new address")}
                    </button>
                  </div>
                )}
              </div>
            )}

            <label className="block text-xs font-bold text-ink">
              {tr("Catatan (opsional)", "Notes (optional)")}
              <textarea
                rows={2}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder={tr("Contoh: tambah bordir nama", "Example: add name embroidery")}
                className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink"
              />
            </label>

            {error && (
              <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            {canSubmit ? (
              <button
                type="submit"
                disabled={submitting}
                className="hp-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 bg-ink py-4 text-sm font-bold uppercase text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
              >
                {submitting ? tr("Memproses...", "Submitting...") : tr("Pesan sekarang", "Place order")}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center justify-center gap-2 bg-neutral-300 py-4 text-sm font-bold uppercase text-neutral-600"
              >
                {addressesLoading
                  ? tr("Memuat alamat...", "Loading address...")
                  : isEditingInlineAddress
                    ? tr("Simpan atau batalkan alamat dulu", "Save or cancel address edit first")
                    : tr("Isi nama, HP dan alamat dulu", "Fill in name, phone, and address first")}
              </button>
            )}

            <p className="text-xs text-muted">
              Butuh bantuan? Kirim juga via{" "}
              <a
                href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Halo, saya ${waCustomerName || "(nama)"} ingin konfirmasi pesanan (${totalQty} pcs).`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline underline-offset-4"
              >
                WhatsApp
              </a>
              .
            </p>
          </form>
        </aside>
      </div>
    </PageShell>
  );
}
