"use client";

/**
 * /admin/produk — full catalog management workspace.
 *
 * Features:
 *  - list produk (grid kartu) dengan pencarian + filter kategori,
 *  - tambah / edit produk (modal form),
 *  - hapus produk (konfirmasi),
 *  - manajemen gambar per produk per warna: unggah, hapus, ubah urutan.
 *
 * Semua mutasi memanggil API admin (src/lib/api.ts) lalu memuat ulang daftar
 * dan me-refresh CatalogProvider supaya storefront langsung menampilkan
 * perubahan tanpa perlu clear cache server.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  adminCreateProduct,
  adminDeleteImage,
  adminDeleteProduct,
  adminListProducts,
  adminUpdateImage,
  adminUpdateProduct,
  adminUploadImage,
  ApiError,
  type AdminImageDTO,
  type AdminProductDTO,
  type ProductPayload,
} from "@/lib/api";
import {
  GENDER_LABEL,
  TYPE_LABEL,
  primaryImage,
  type Category,
  type ColorOption,
  type Gender,
  type GarmentType,
} from "@/data/catalog";
import { formatRupiah } from "@/lib/site";
import { useCatalog } from "@/context/CatalogContext";
import { usePreferences, type ShopLang } from "@/context/PreferencesContext";
import {
  ChevronDown,
  CloseIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TagIcon,
} from "@/components/Icons";

/* ── small style helpers ─────────────────────────────────────────────── */

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-indigo-900/40";
const btnPrimary =
  "inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost =
  "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700";
const btnDanger =
  "inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50";

const GENDER_LABEL_EN: Record<Gender, string> = {
  putra: "Boys",
  putri: "Girls",
  unisex: "Unisex",
};

const TYPE_LABEL_EN: Record<GarmentType, string> = {
  kemeja: "Shirt",
  blus: "Blouse",
  kaos: "T-Shirt",
  batik: "Batik",
  jaket: "Jacket",
  celana: "Trousers",
  rok: "Skirt",
  setelan: "Set",
  kerudung: "Hijab",
  dasi: "Tie",
  topi: "Cap",
  sabuk: "Belt",
};

const CATEGORY_LABEL_EN: Record<string, string> = {
  sd: "Elementary (SD)",
  smp: "Middle School (SMP)",
  sma: "High School (SMA)",
  pramuka: "Scout",
  atribut: "Attributes & Accessories",
};

function typeLabel(t: GarmentType, lang: ShopLang): string {
  return lang === "en" ? TYPE_LABEL_EN[t] : TYPE_LABEL[t];
}

function genderLabel(g: Gender, lang: ShopLang): string {
  return lang === "en" ? GENDER_LABEL_EN[g] : GENDER_LABEL[g];
}

function categoryLabel(c: Category, lang: ShopLang): string {
  return lang === "en" ? CATEGORY_LABEL_EN[c.id] ?? c.label : c.label;
}

function errMsg(e: unknown, fallback: string): string {
  return e instanceof ApiError ? e.message : e instanceof Error ? e.message : fallback;
}

function splitList(value: string): string[] {
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}

/**
 * Preset warna default per kategori — otomatis mengisi form saat admin
 * memilih kategori ketika TAMBAH produk (tidak berlaku saat edit, agar
 * warna produk lama tidak tertimpa). Hex mengikuti konstanta seed data.
 * Kategori "atribut" sengaja tidak ada preset → admin isi manual.
 */
const DEFAULT_COLORS_BY_CATEGORY: Record<string, ColorOption[]> = {
  sd: [
    { name: "Putih", hex: "#ffffff" },
    { name: "Merah", hex: "#c1121f" },
  ],
  smp: [
    { name: "Putih", hex: "#ffffff" },
    { name: "Biru", hex: "#1d4e89" },
  ],
  sma: [
    { name: "Putih", hex: "#ffffff" },
    { name: "Abu-abu", hex: "#6b7280" },
  ],
  pramuka: [
    { name: "Coklat Pramuka", hex: "#8b5a2b" },
  ],
};

/* ── modal shell ─────────────────────────────────────────────────────── */

function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-[2px] sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`my-auto w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-3">
        <h3 className="shrink-0 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {title}
        </h3>
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
      </div>
      {children}
    </section>
  );
}

/* ── product form (create / edit) ────────────────────────────────────── */

interface FormState {
  name: string;
  slug: string;
  categoryId: string;
  type: GarmentType;
  gender: Gender;
  price: string;
  material: string;
  details: string;
  order: string;
  sizes: string;
  soldOut: string;
  colors: ColorOption[];
}

function toFormState(p: AdminProductDTO | null): FormState {
  if (!p) {
    return {
      name: "", slug: "", categoryId: "", type: "kemeja", gender: "unisex",
      price: "", material: "", details: "",
      order: "0", sizes: "", soldOut: "",
      colors: [{ name: "", hex: "#ffffff" }],
    };
  }
  return {
    name: p.name,
    slug: p.slug,
    categoryId: p.categoryId,
    type: p.type,
    gender: p.gender,
    price: String(p.price),
    material: p.material,
    details: p.details.join("\n"),
    order: String(p.order),
    sizes: p.sizes.join(", "),
    soldOut: (p.soldOut ?? []).join(", "),
    colors: p.colors.length > 0 ? p.colors : [{ name: "", hex: "#ffffff" }],
  };
}

function ProductForm({
  initial,
  categories,
  onClose,
  onSaved,
}: {
  initial: AdminProductDTO | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (msg: string) => Promise<void>;
}) {
  const { lang, tr } = usePreferences();
  const [form, setForm] = useState<FormState>(() => toFormState(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Validasi sisi klien (backend memvalidasi ulang).
    const namedColors = form.colors.filter((c) => c.name.trim());
    if (!form.name.trim()) return setError(tr("Nama produk wajib diisi.", "Product name is required."));
    if (!form.categoryId) return setError(tr("Kategori wajib dipilih.", "Category is required."));
    if (namedColors.length === 0)
      return setError(tr("Minimal satu warna harus diisi.", "At least one color is required."));
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0)
      return setError(tr("Harga harus berupa angka positif.", "Price must be a valid non-negative number."));

    const payload: ProductPayload = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      type: form.type,
      gender: form.gender,
      price,
      material: form.material.trim(),
      details: form.details.split("\n").map((s) => s.trim()).filter(Boolean),
      order: Number(form.order) || 0,
      sizes: splitList(form.sizes),
      soldOut: splitList(form.soldOut),
      colors: namedColors.map((c) => ({ name: c.name.trim(), hex: c.hex || "#000000" })),
    };
    if (form.slug.trim()) payload.slug = form.slug.trim();

    setSaving(true);
    try {
      if (initial) {
        await adminUpdateProduct(initial.id, payload);
        await onSaved(
          tr(`Produk "${payload.name}" diperbarui.`, `Product "${payload.name}" updated.`),
        );
      } else {
        await adminCreateProduct(payload);
        await onSaved(
          tr(`Produk "${payload.name}" ditambahkan.`, `Product "${payload.name}" added.`),
        );
      }
      onClose();
    } catch (err) {
      setError(errMsg(err, tr("Terjadi kesalahan.", "An error occurred.")));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={
        initial
          ? tr(`Edit Produk — ${initial.name}`, `Edit Product — ${initial.name}`)
          : tr("Tambah Produk", "Add Product")
      }
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-5">
        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </p>
        )}

        <Section title={tr("Informasi Dasar", "Basic Information")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tr("Nama produk", "Product name")}>
              <input
                className={inputCls}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder={tr("Kemeja SD Putih Lengan Pendek", "White Short-Sleeve SD Shirt")}
                required
              />
            </Field>
            <Field
              label="Slug"
              hint={tr("Kosongkan untuk membuat otomatis dari nama.", "Leave blank to auto-generate from name.")}
            >
              <input className={inputCls} value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="kemeja-sd-putih-lengan-pendek" />
            </Field>
            <Field label={tr("Kategori", "Category")}>
              <select
                className={inputCls}
                value={form.categoryId}
                onChange={(e) => {
                  const catId = e.target.value;
                  set("categoryId", catId);
                  if (!initial) {
                    const preset = DEFAULT_COLORS_BY_CATEGORY[catId];
                    if (preset) set("colors", preset.map((c) => ({ ...c })));
                  }
                }}
                required
              >
                <option value="">{tr("— pilih kategori —", "— select category —")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{categoryLabel(c, lang)}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr("Tipe", "Type")}>
                <select className={inputCls} value={form.type} onChange={(e) => set("type", e.target.value as GarmentType)}>
                  {(Object.keys(TYPE_LABEL) as GarmentType[]).map((t) => (
                    <option key={t} value={t}>{typeLabel(t, lang)}</option>
                  ))}
                </select>
              </Field>
              <Field label="Gender">
                <select className={inputCls} value={form.gender} onChange={(e) => set("gender", e.target.value as Gender)}>
                  {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => (
                    <option key={g} value={g}>{genderLabel(g, lang)}</option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        </Section>

        <Section title={tr("Harga & Tampilan", "Pricing & Ordering")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tr("Harga (Rp)", "Price (Rp)")}>
              <input className={inputCls} type="number" min={0} step={500} value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="75000" required />
            </Field>
            <Field
              label={tr("Urutan tampil", "Display order")}
              hint={tr("Angka kecil tampil lebih dulu.", "Lower numbers appear first.")}
            >
              <input className={inputCls} type="number" min={0} value={form.order} onChange={(e) => set("order", e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section title={tr("Deskripsi", "Description")}>
          <div className="space-y-4">
            <Field label={tr("Bahan", "Material")}>
              <input className={inputCls} value={form.material} onChange={(e) => set("material", e.target.value)} placeholder="Katun Oxford TC" />
            </Field>
            <Field
              label={tr("Detail produk", "Product details")}
              hint={tr("Satu baris = satu poin.", "One line per bullet point.")}
            >
              <textarea
                className={`${inputCls} min-h-24`}
                value={form.details}
                onChange={(e) => set("details", e.target.value)}
                placeholder={tr(
                  "Kemeja polos dengan saku dada\nKancing awet, jahitan ganda di bahu",
                  "Plain shirt with chest pocket\nDurable buttons, double-stitched shoulders",
                )}
              />
            </Field>
          </div>
        </Section>

        <Section title={tr("Ukuran & Stok", "Sizes & Stock")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={tr("Ukuran tersedia", "Available sizes")}
              hint={tr("Pisahkan dengan koma. Contoh: 24, 26, 28", "Comma-separated. Example: 24, 26, 28")}
            >
              <input className={inputCls} value={form.sizes} onChange={(e) => set("sizes", e.target.value)} placeholder="24, 26, 28, 30" />
            </Field>
            <Field
              label={tr("Ukuran habis", "Out-of-stock sizes")}
              hint={tr("Pisahkan dengan koma. Contoh: 24, 36", "Comma-separated. Example: 24, 36")}
            >
              <input className={inputCls} value={form.soldOut} onChange={(e) => set("soldOut", e.target.value)} placeholder="24" />
            </Field>
          </div>
        </Section>

        <Section title={tr("Warna", "Colors")}>
          <div className="space-y-2">
            {form.colors.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={inputCls}
                  value={c.name}
                  onChange={(e) => set("colors", form.colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                  placeholder={tr("Nama warna (Putih, Merah, ...)", "Color name (White, Red, ...)")}
                />
                <input
                  type="color"
                  aria-label={`${tr("Warna", "Color")} ${c.name || i + 1}`}
                  className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-800"
                  value={c.hex || "#ffffff"}
                  onChange={(e) => set("colors", form.colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))}
                />
                <button
                  type="button"
                  aria-label={tr("Hapus warna", "Remove color")}
                  onClick={() => set("colors", form.colors.filter((_, j) => j !== i))}
                  className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => set("colors", [...form.colors, { name: "", hex: "#ffffff" }])}
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            <PlusIcon className="h-4 w-4" /> {tr("Tambah warna", "Add color")}
          </button>
        </Section>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className={btnGhost}>{tr("Batal", "Cancel")}</button>
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving
              ? tr("Menyimpan...", "Saving...")
              : initial
                ? tr("Simpan perubahan", "Save changes")
                : tr("Tambah produk", "Add product")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ── image manager (per produk, dikelompokkan per warna) ─────────────── */

function ImageManager({
  product,
  onClose,
  onChanged,
}: {
  product: AdminProductDTO;
  onClose: () => void;
  onChanged: (msg: string) => Promise<void>;
}) {
  const { lang, tr } = usePreferences();
  const [file, setFile] = useState<File | null>(null);
  const [colorName, setColorName] = useState(product.colors[0]?.name ?? "");
  const [order, setOrder] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const groups = useMemo(() => {
    const m = new Map<string, AdminImageDTO[]>();
    const sorted = [...product.imageList].sort((a, b) => a.order - b.order || a.id - b.id);
    for (const img of sorted) {
      const key = img.colorName || (lang === "en" ? "(no color)" : "(tanpa warna)");
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(img);
    }
    return m;
  }, [product.imageList, lang]);

  const colorChoices = useMemo(() => {
    const s = new Set<string>(product.colors.map((c) => c.name));
    for (const img of product.imageList) if (img.colorName) s.add(img.colorName);
    return [...s];
  }, [product.colors, product.imageList]);

  async function run(fn: () => Promise<unknown>, successMsg: string): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onChanged(successMsg);
      return true;
    } catch (e) {
      setError(errMsg(e, tr("Terjadi kesalahan.", "An error occurred.")));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError(tr("Pilih file gambar terlebih dahulu.", "Please choose an image file first."));
      return;
    }
    const parsedOrder = order.trim() === "" ? undefined : Number(order);
    const dotIdx = file.name.lastIndexOf(".");
    const ext = dotIdx > 0 ? file.name.slice(dotIdx) : ".webp";
    const stem = (dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name).slice(0, 18);
    const uniqueFile = new File([file], `${stem}-${Date.now().toString(36)}${ext}`, {
      type: file.type || "image/webp",
    });
    const ok = await run(
      () => adminUploadImage(product.id, uniqueFile, colorName.trim(), parsedOrder),
      tr("Gambar berhasil diunggah.", "Image uploaded successfully."),
    );
    if (ok) {
      setFile(null);
      setOrder("");
    }
  }

  async function move(img: AdminImageDTO, dir: -1 | 1, group: AdminImageDTO[]) {
    const i = group.findIndex((g) => g.id === img.id);
    const j = i + dir;
    if (j < 0 || j >= group.length) return;
    const a = group[i];
    const b = group[j];
    const aOrder = a.order === b.order ? j : a.order;
    const bOrder = a.order === b.order ? i : b.order;
    await run(async () => {
      await adminUpdateImage(a.id, { order: aOrder });
      await adminUpdateImage(b.id, { order: bOrder });
    }, tr("Urutan gambar diperbarui.", "Image order updated."));
  }

  return (
    <Modal title={`${tr("Gambar", "Images")} — ${product.name}`} onClose={onClose} wide>
      <div className="space-y-6">
        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </p>
        )}

        {/* Upload form */}
        <form onSubmit={submitUpload} className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700">
          <p className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {tr("Unggah gambar baru", "Upload new image")}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_160px_100px_auto]">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="min-w-0 w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300 dark:file:bg-indigo-950 dark:file:text-indigo-300 sm:col-span-2 lg:col-span-1"
            />
            <input
              className={inputCls}
              list="color-choices"
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              placeholder={tr("Nama warna", "Color name")}
            />
            <datalist id="color-choices">
              {colorChoices.map((c) => <option key={c} value={c} />)}
            </datalist>
            <input
              className={inputCls}
              type="number"
              min={0}
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              placeholder={tr("Urutan", "Order")}
            />
            <button type="submit" disabled={busy} className={btnPrimary}>
              <PlusIcon className="h-4 w-4" /> {tr("Unggah", "Upload")}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            {tr(
              "Maksimal 5 MB. Format: JPG, PNG, WebP. Urutan kosong = ditambahkan di akhir warna tersebut.",
              "Max 5 MB. Formats: JPG, PNG, WebP. Blank order = appended to the end of that color.",
            )}
          </p>
        </form>

        {/* Existing images grouped by color */}
        {groups.size === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            {tr(
              "Belum ada gambar. Produk ini tampil dengan ilustrasi di storefront.",
              "No images yet. This product displays an illustration on the storefront.",
            )}
          </p>
        ) : (
          [...groups.entries()].map(([color, imgs]) => (
            <div key={color}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {color}{" "}
                <span className="font-medium normal-case">
                  ({imgs.length} {tr("gambar", imgs.length === 1 ? "image" : "images")})
                </span>
              </p>
              <ul className="grid gap-3 sm:grid-cols-2">
                {imgs.map((img, i) => (
                  <li key={img.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5 dark:border-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={`${product.name} — ${color}`} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {lang === "en"
                          ? `Position ${i + 1} of ${imgs.length} · order ${img.order}`
                          : `Posisi ${i + 1} dari ${imgs.length} · order ${img.order}`}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={tr("Naikkan urutan", "Move up")}
                          disabled={busy || i === 0}
                          onClick={() => move(img, -1, imgs)}
                          className="rounded-md border border-slate-200 p-1 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <ChevronDown className="h-3.5 w-3.5 rotate-180" />
                        </button>
                        <button
                          type="button"
                          aria-label={tr("Turunkan urutan", "Move down")}
                          disabled={busy || i === imgs.length - 1}
                          onClick={() => move(img, 1, imgs)}
                          className="rounded-md border border-slate-200 p-1 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        {confirmId === img.id ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setConfirmId(null);
                              void run(
                                () => adminDeleteImage(img.id),
                                tr("Gambar dihapus.", "Image deleted."),
                              );
                            }}
                            className="ml-1 rounded-md bg-rose-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                          >
                            {tr("Yakin hapus?", "Confirm delete?")}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(img.id)}
                            className="ml-1 rounded-md px-2 py-1 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            {tr("Hapus", "Delete")}
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}

        <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className={btnGhost}>{tr("Tutup", "Close")}</button>
        </div>
      </div>
    </Modal>
  );
}

/* ── bulk image replacer (match filename stem -> product slug) ───────── */

type BulkItemStatus = "ready" | "uploading" | "done" | "error";

interface BulkEntry {
  file: File;
  slug: string;
  product: AdminProductDTO | null;
  status: BulkItemStatus;
  error?: string;
}

function fileStem(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return (dot > 0 ? filename.slice(0, dot) : filename).trim().toLowerCase();
}

function BulkImageReplacer({
  products,
  onClose,
  onDone,
}: {
  products: AdminProductDTO[];
  onClose: () => void;
  onDone: (msg: string) => Promise<void>;
}) {
  const { tr } = usePreferences();
  const [entries, setEntries] = useState<BulkEntry[]>([]);
  const [running, setRunning] = useState(false);

  const bySlug = useMemo(() => {
    const map = new Map<string, AdminProductDTO>();
    for (const p of products) map.set(p.slug.toLowerCase(), p);
    return map;
  }, [products]);

  const matched = useMemo(() => entries.filter((e) => e.product !== null), [entries]);
  const unmatched = useMemo(() => entries.filter((e) => e.product === null), [entries]);

  function onSelectFiles(fileList: FileList | null) {
    if (!fileList) return;
    const next: BulkEntry[] = Array.from(fileList).map((file) => {
      const slug = fileStem(file.name);
      return {
        file,
        slug,
        product: bySlug.get(slug) ?? null,
        status: "ready",
      };
    });
    setEntries(next);
  }

  async function runBulk() {
    if (matched.length === 0 || running) return;
    setRunning(true);
    let okCount = 0;

    for (let idx = 0; idx < entries.length; idx++) {
      const entry = entries[idx];
      if (!entry.product) continue;

      setEntries((prev) =>
        prev.map((item, i) => (i === idx ? { ...item, status: "uploading", error: undefined } : item)),
      );

      try {
        const product = entry.product;
        const oldIds = product.imageList.map((img) => img.id);
        const colors =
          product.colors.length > 0 ? product.colors.map((c) => c.name) : [""];

        // Upload new images first with a unique filename stem so Cloudinary never
        // collides with an existing public_id when overwrite=False.
        const batchTag = Date.now().toString(36);
        const dotIdx = entry.file.name.lastIndexOf(".");
        const ext = dotIdx > 0 ? entry.file.name.slice(dotIdx) : ".webp";
        for (let ci = 0; ci < colors.length; ci++) {
          const uniqueFile = new File(
            [entry.file],
            `${entry.slug.slice(0, 16)}-${batchTag}-${ci}${ext}`,
            { type: entry.file.type || "image/webp" },
          );
          await adminUploadImage(product.id, uniqueFile, colors[ci], 0);
        }
        for (const oldId of oldIds) {
          await adminDeleteImage(oldId);
        }

        okCount += 1;
        setEntries((prev) =>
          prev.map((item, i) => (i === idx ? { ...item, status: "done" } : item)),
        );
      } catch (e) {
        const msg = errMsg(e, tr("Gagal mengunggah.", "Upload failed."));
        setEntries((prev) =>
          prev.map((item, i) => (i === idx ? { ...item, status: "error", error: msg } : item)),
        );
      }
    }

    setRunning(false);
    if (okCount > 0) {
      await onDone(
        tr(
          `${okCount} produk berhasil diperbarui gambarnya.`,
          `Updated images for ${okCount} product(s).`,
        ),
      );
      if (okCount === matched.length) {
        onClose();
      }
    }
  }

  return (
    <Modal
      title={tr("Ganti Gambar Massal", "Bulk Replace Images")}
      onClose={running ? () => {} : onClose}
      wide
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {tr(
            "Pilih banyak file gambar sekaligus. Nama file yang cocok dengan slug produk (mis. batik-sekolah-lengan-panjang.webp) akan otomatis mengganti foto lama di semua warna produk tersebut.",
            "Select multiple image files at once. Files matching a product slug (e.g. batik-sekolah-lengan-panjang.webp) automatically replace old photos across all colors of that product.",
          )}
        </p>

        <div className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700">
          <input
            type="file"
            multiple
            accept="image/*"
            disabled={running}
            onChange={(e) => onSelectFiles(e.target.files)}
            className="w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300 dark:file:bg-indigo-950 dark:file:text-indigo-300"
          />
        </div>

        {matched.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {tr(`Cocok (${matched.length} produk)`, `Matched (${matched.length} products)`)}
            </p>
            <ul className="max-h-72 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {entries.map((entry, idx) =>
                entry.product ? (
                  <li key={`${entry.slug}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {entry.product.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {entry.file.name} · {Math.max(1, entry.product.colors.length)}{" "}
                        {tr("warna", "color(s)")}
                      </p>
                      {entry.error && <p className="mt-0.5 text-xs text-rose-600">{entry.error}</p>}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        entry.status === "done"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : entry.status === "uploading"
                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                            : entry.status === "error"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {entry.status === "done"
                        ? tr("Selesai", "Done")
                        : entry.status === "uploading"
                          ? tr("Mengunggah...", "Uploading...")
                          : entry.status === "error"
                            ? tr("Gagal", "Failed")
                            : tr("Siap", "Ready")}
                    </span>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        )}

        {unmatched.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            <p className="font-semibold">
              {tr("Tidak cocok dengan slug produk manapun (dilewati):", "No matching product slug (skipped):")}
            </p>
            <p className="mt-1">{unmatched.map((u) => u.file.name).join(", ")}</p>
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button type="button" disabled={running} onClick={onClose} className={btnGhost}>
            {tr("Tutup", "Close")}
          </button>
          <button
            type="button"
            disabled={running || matched.length === 0}
            onClick={() => void runBulk()}
            className={btnPrimary}
          >
            {running
              ? tr("Sedang mengganti...", "Replacing...")
              : tr(`Ganti ${matched.length} Produk`, `Replace ${matched.length} Product(s)`)}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ── main workspace ──────────────────────────────────────────────────── */

export default function ProductsWorkspace() {
  const { categories, refresh } = useCatalog();
  const { lang, tr } = usePreferences();
  const trRef = useRef(tr);
  useEffect(() => {
    trRef.current = tr;
  }, [tr]);
  const [products, setProducts] = useState<AdminProductDTO[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [bulkImagesOpen, setBulkImagesOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProductDTO | null>(null);
  const [imageTargetId, setImageTargetId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<AdminProductDTO | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProducts(await adminListProducts());
    } catch (e) {
      setError(errMsg(e, trRef.current("Terjadi kesalahan.", "An error occurred.")));
      setProducts(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  /** Setelah mutasi: muat ulang daftar admin + segarkan context katalog toko. */
  const afterMutation = useCallback(
    async (msg: string) => {
      await load();
      await refresh();
      setNotice(msg);
    },
    [load, refresh],
  );

  const filtered = useMemo(() => {
    let list = products ?? [];
    if (catFilter !== "ALL") list = list.filter((p) => p.categoryId === catFilter);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
      );
    }
    return list;
  }, [products, catFilter, query]);

  const imageTarget = products?.find((p) => p.id === imageTargetId) ?? null;

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await adminDeleteProduct(deleting.id);
      setDeleting(null);
      await afterMutation(
        tr(`Produk "${deleting.name}" dihapus.`, `Product "${deleting.name}" deleted.`),
      );
    } catch (e) {
      setError(errMsg(e, tr("Terjadi kesalahan.", "An error occurred.")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 w-full sm:min-w-52 sm:w-auto sm:flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className={`${inputCls} pl-9`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr("Cari nama atau slug produk...", "Search product name or slug...")}
            aria-label={tr("Cari produk", "Search products")}
          />
        </div>
        <select
          className={`${inputCls} w-full sm:w-auto`}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          aria-label={tr("Filter kategori", "Filter category")}
        >
          <option value="ALL">{tr("Semua kategori", "All categories")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{categoryLabel(c, lang)}</option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} className={btnGhost} aria-label={tr("Muat ulang", "Reload")}>
          <RefreshIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btnGhost}
          disabled={!products || products.length === 0}
          onClick={() => setBulkImagesOpen(true)}
        >
          {tr("Ganti Gambar Massal", "Bulk Replace Images")}
        </button>
        <button
          type="button"
          className={btnPrimary}
          onClick={() => { setEditing(null); setFormOpen(true); }}
        >
          <PlusIcon className="h-4 w-4" /> {tr("Tambah Produk", "Add Product")}
        </button>
      </div>

      {/* Notices */}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          <span>{notice}</span>
          <button type="button" aria-label={tr("Tutup notifikasi", "Dismiss notice")} onClick={() => setNotice(null)}>
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          <span>{error}</span>
          <button type="button" aria-label={tr("Tutup error", "Dismiss error")} onClick={() => setError(null)}>
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500">{tr("Memuat produk...", "Loading products...")}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-20 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            {tr("Belum ada produk", "No products found")}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {query || catFilter !== "ALL"
              ? tr("Tidak ada produk yang cocok dengan filter.", "No products match the current filter.")
              : tr(
                  "Klik \u201CTambah Produk\u201D untuk membuat produk pertama.",
                  "Click \u201CAdd Product\u201D to create your first product.",
                )}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const thumb = primaryImage(p);
            const cat = categories.find((c) => c.id === p.categoryId);
            return (
              <li key={p.id}>
                <article className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-slate-400">
                        <TagIcon className="h-10 w-10" />
                      </span>
                    )}
                    {p.badge && (
                      <span className="absolute left-2 top-2 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        {p.badge}
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-900/90 dark:text-slate-300">
                      {p.imageList.length} {tr("gambar", p.imageList.length === 1 ? "image" : "images")}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-4">
                    <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">{p.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cat ? categoryLabel(cat, lang) : p.categoryId} · {typeLabel(p.type, lang)} · {genderLabel(p.gender, lang)}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatRupiah(p.price)}
                      {p.compareAt != null && (
                        <span className="ml-2 text-xs font-normal text-slate-400 line-through">
                          {formatRupiah(p.compareAt)}
                        </span>
                      )}
                    </p>
                    <div className="mt-auto flex gap-2 pt-3">
                      <button
                        type="button"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        onClick={() => setImageTargetId(p.id)}
                      >
                        {tr("Gambar", "Images")}
                      </button>
                      <button
                        type="button"
                        className="flex-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300"
                        onClick={() => { setEditing(p); setFormOpen(true); }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                        onClick={() => setDeleting(p)}
                      >
                        {tr("Hapus", "Delete")}
                      </button>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {/* Modals */}
      {formOpen && (
        <ProductForm
          initial={editing}
          categories={categories}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSaved={afterMutation}
        />
      )}
      {imageTarget && (
        <ImageManager
          product={imageTarget}
          onClose={() => setImageTargetId(null)}
          onChanged={afterMutation}
        />
      )}
      {bulkImagesOpen && products && (
        <BulkImageReplacer
          products={products}
          onClose={() => setBulkImagesOpen(false)}
          onDone={afterMutation}
        />
      )}
      {deleting && (
        <Modal title={tr("Hapus produk", "Delete product")} onClose={() => setDeleting(null)}>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {lang === "en" ? (
              <>
                Are you sure you want to delete{" "}
                <strong className="text-slate-900 dark:text-slate-100">{deleting.name}</strong>?
                All images for this product will also be deleted and it will no longer appear in the
                storefront. Existing orders are unaffected (product snapshots are preserved).
              </>
            ) : (
              <>
                Yakin ingin menghapus{" "}
                <strong className="text-slate-900 dark:text-slate-100">{deleting.name}</strong>?
                Semua gambar produk ini ikut terhapus dan produk tidak lagi tampil di toko.
                Pesanan yang sudah masuk tidak terpengaruh (detail produk tersimpan sebagai salinan).
              </>
            )}
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => setDeleting(null)} className={btnGhost}>
              {tr("Batal", "Cancel")}
            </button>
            <button type="button" disabled={busy} onClick={() => void confirmDelete()} className={btnDanger}>
              {busy ? tr("Menghapus...", "Deleting...") : tr("Hapus produk", "Delete product")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}