"use client";

import Link from "next/link";
import { useState } from "react";
import PageShell from "@/components/PageShell";
import ProductImage from "@/components/ProductImage";
import { MinusIcon, PlusIcon, TruckIcon, WhatsAppIcon, CheckCircleIcon } from "@/components/Icons";
import { useStore } from "@/context/StoreContext";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import { formatRupiah, SITE } from "@/lib/site";
import { createOrder, invoiceUrl, ApiError, type OrderDTO } from "@/lib/api";

export default function CartPage() {
  const { ready: storeReady, lines, totalQty, subtotal, setQty, removeLine, clearCart } = useStore();
  const { user, ready: authReady } = useAuth();
  const { tr } = usePreferences();

  const [form, setForm] = useState({ nama: "", telepon: "", sekolah: "", alamat: "", catatan: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<OrderDTO | null>(null);

  const free = totalQty >= SITE.freeShippingMinQty;
  const canSubmit = form.nama.trim() && form.telepon.trim() && form.alamat.trim();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const order = await createOrder({
        nama: form.nama.trim(),
        telepon: form.telepon.trim(),
        sekolah: form.sekolah.trim() || undefined,
        alamat: form.alamat.trim(),
        catatan: form.catatan.trim() || undefined,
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
      <PageShell title={tr("Tas Belanja", "Shopping Bag")} intro={tr("Memuat...", "Loading...")}>
        <p className="py-12 text-sm">{tr("Memuat tas belanja...", "Loading shopping bag...")}</p>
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
                  {/* Left: item info */}
                  <div>
                    <p className="font-medium text-ink">{idx + 1}. {it.name}</p>
                    <p className="text-xs text-muted">{it.color} | Ukuran {it.size} | Qty {it.qty}</p>
                  </div>
                  {/* Right: price breakdown */}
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
            const totalQty = placedOrder.items.reduce((s, i) => s + i.qty, 0);
            const itemsBlock = placedOrder.items.map(
              (it, idx) =>
                `${idx + 1}. ${it.name}\n` +
                `   Warna: ${it.color} | Ukuran: ${it.size} | Jumlah: ${it.qty}\n` +
                `   Rp ${it.unitPrice.toLocaleString("id-ID")} x ${it.qty} = Rp ${(it.unitPrice * it.qty).toLocaleString("id-ID")}`
            ).join("\n\n");

            const waMsg = [
              `Halo Seragam Buah Hati, saya ${placedOrder.nama}.`,
              `Kode pesanan: ${placedOrder.code}`,
              ``,
              itemsBlock,
              ``,
              `Total ${totalQty} pcs: Rp ${placedOrder.total.toLocaleString("id-ID")}`,
              ``,
              `Nama : ${placedOrder.nama}`,
              `No. HP : ${placedOrder.telepon || "(belum diisi)"}`,
              `Alamat : ${placedOrder.alamat || "(belum diisi)"}`,
              ``,
              `Mohon info rekening / cara pembayaran. Terima kasih.`,
            ].join("\n");

            return (
              <div className="rounded border border-green-200 bg-green-50 p-4">
                <p className="text-xs font-bold text-green-800 mb-3">Langkah selanjutnya</p>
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
        title={tr("Tas Belanja", "Shopping Bag")}
        intro={tr(
          "Periksa pesanan, isi data pengiriman, lalu kirim. Admin mengonfirmasi stok, ongkir dan cara pembayaran.",
          "Review your items, enter shipping details, and submit. Admin confirms stock, shipping fee, and payment.",
        )}
      >
        <div className="py-16 text-center">
          <p className="font-display text-2xl font-extrabold text-ink">
            {tr("Tas Anda masih kosong", "Your shopping bag is empty")}
          </p>
          <p className="mt-2 text-sm">
            {tr(
              "Pilih seragam, tentukan warna dan ukuran, lalu tambahkan ke tas.",
              "Pick a uniform, choose color and size, then add it to your bag.",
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
      <PageShell title="Tas Belanja" intro="Periksa pesanan, isi data pengiriman, lalu kirim. Login diperlukan untuk membuat pesanan.">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          {/* Cart items summary */}
          <section aria-label="Isi tas">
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
                        <button aria-label="Kurangi" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty - 1)}><MinusIcon className="h-4 w-4" /></button>
                        <span className="min-w-10 text-center text-ink">{l.qty}</span>
                        <button aria-label="Tambah" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty + 1)}><PlusIcon className="h-4 w-4" /></button>
                      </div>
                      <button className="text-xs text-muted underline hover:text-ink" onClick={() => removeLine(l.slug, l.color, l.size)}>Hapus</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between text-sm">
              <Link href="/kategori/semua" className="underline underline-offset-4 hover:text-ink">Lanjut belanja</Link>
              <button onClick={clearCart} className="text-muted underline underline-offset-4 hover:text-ink">Kosongkan tas</button>
            </div>
          </section>

          {/* Login prompt */}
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

  // ── Logged in – full form ────────────────────────────────────────
  return (
    <PageShell
      title={tr("Tas Belanja", "Shopping Bag")}
      intro={tr(
        "Periksa pesanan, isi data pengiriman, lalu kirim. Admin mengonfirmasi stok, ongkir dan cara pembayaran.",
        "Review your order, enter shipping details, and submit. Admin confirms stock, shipping fee, and payment.",
      )}
    >
      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        {/* Cart items */}
        <section aria-label="Isi tas">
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
                      <button aria-label="Kurangi" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty - 1)}><MinusIcon className="h-4 w-4" /></button>
                      <span className="min-w-10 text-center text-ink">{l.qty}</span>
                      <button aria-label="Tambah" className="p-2.5" onClick={() => setQty(l.slug, l.color, l.size, l.qty + 1)}><PlusIcon className="h-4 w-4" /></button>
                    </div>
                    <button className="text-xs text-muted underline hover:text-ink" onClick={() => removeLine(l.slug, l.color, l.size)}>Hapus</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <Link href="/kategori/semua" className="underline underline-offset-4 hover:text-ink">Lanjut belanja</Link>
            <button onClick={clearCart} className="text-muted underline underline-offset-4 hover:text-ink">Kosongkan tas</button>
          </div>
        </section>

        {/* Summary + form */}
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
            <h3 className="font-display text-xl font-extrabold">{tr("Data pemesan", "Shipping details")}</h3>
            {([
              ["nama", tr("Nama lengkap", "Full name"), tr("Nama penerima", "Recipient name")],
              ["telepon", tr("Nomor HP", "Phone number"), "08xx-xxxx-xxxx"],
              ["sekolah", tr("Nama sekolah (opsional)", "School name (optional)"), tr("Nama sekolah", "School name")],
            ] as const).map(([k, label, ph]) => (
              <label key={k} className="block text-xs font-bold text-ink">{label}
                <input value={form[k]} onChange={set(k)} placeholder={ph} inputMode={k === "telepon" ? "tel" : undefined} className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink" />
              </label>
            ))}
            <label className="block text-xs font-bold text-ink">{tr("Alamat pengiriman", "Shipping address")}
              <textarea rows={3} value={form.alamat} onChange={set("alamat")} placeholder={tr("Jalan, kecamatan, kota, kode pos", "Street, district, city, postal code")} className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink" />
            </label>
            <label className="block text-xs font-bold text-ink">{tr("Catatan (opsional)", "Notes (optional)")}
              <textarea rows={2} value={form.catatan} onChange={set("catatan")} placeholder={tr("Contoh: tambah bordir nama", "Example: add name embroidery")} className="mt-1 w-full border border-neutral-300 bg-white px-3 py-3 text-sm font-normal text-ink" />
            </label>

            {error && (
              <div className="bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            {canSubmit ? (
              <button type="submit" disabled={submitting} className="hp-btn-primary flex w-full items-center justify-center gap-2 bg-ink py-4 text-sm font-bold uppercase text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600">
                {submitting ? tr("Memproses...", "Submitting...") : tr("Pesan sekarang", "Place order")}
              </button>
            ) : (
              <button type="button" disabled className="flex w-full cursor-not-allowed items-center justify-center gap-2 bg-neutral-300 py-4 text-sm font-bold uppercase text-neutral-600">
                {tr("Isi nama, HP dan alamat dulu", "Fill in name, phone, and address first")}
              </button>
            )}

            {/* Secondary: WA fallback */}
            <p className="text-xs text-muted">
              Butuh bantuan? Kirim juga via{" "}
              <a href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Halo, saya ${form.nama || "(nama)"} ingin konfirmasi pesanan (${totalQty} pcs).`)}`} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-4">WhatsApp</a>.
            </p>
          </form>
        </aside>
      </div>
    </PageShell>
  );
}
