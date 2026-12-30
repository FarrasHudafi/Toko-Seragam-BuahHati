"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, CloseIcon, HeartIcon } from "@/components/Icons";
import { primaryImage, type Product } from "@/data/catalog";
import { formatRupiah } from "@/lib/site";
import { useStore } from "@/context/StoreContext";
import { useCatalog } from "@/context/CatalogContext";
import { usePreferences } from "@/context/PreferencesContext";

/* Pramuka brown theme used across this category page. */
const BROWN = "#8b5a2b";

const SIZE_ORDER = ["24", "26", "28", "30", "32", "34", "36", "38", "S", "M", "L", "XL", "XXL"];

type SubGroup = "pramuka" | "olahraga" | "batik";
const subGroupOf = (p: Product): SubGroup => {
  if (p.type === "batik") return "batik";
  if (p.type === "kaos" || p.type === "jaket" || p.slug === "celana-training-sekolah") return "olahraga";
  return "pramuka";
};

type Avail = "ready" | "preorder";
const AVAILABILITY: Record<string, Avail> = {
  "setelan-pramuka-siaga": "ready",
  "setelan-pramuka-penggalang": "preorder",
  "kemeja-pramuka-penegak": "ready",
  "kaos-olahraga-sd": "ready",
  "kaos-olahraga-smp-sma": "ready",
  "celana-training-sekolah": "ready",
  "jaket-olahraga-sekolah": "preorder",
  "kemeja-batik-sekolah": "ready",
  "batik-sekolah-lengan-panjang": "ready",
};
const availOf = (p: Product): Avail => AVAILABILITY[p.slug] ?? "ready";

type GenderKey = "laki" | "perempuan";
type Sort = "baru" | "murah" | "mahal";

function toggle<T>(set: Set<T>, v: T) {
  const n = new Set(set);
  if (n.has(v)) n.delete(v);
  else n.add(v);
  return n;
}

function sizeRange(p: Product) {
  if (p.sizes.length <= 1) return p.sizes[0] ?? "-";
  return `${p.sizes[0]} - ${p.sizes[p.sizes.length - 1]}`;
}

function matchesGender(p: Product, g: Set<GenderKey>) {
  if (!g.size) return true;
  const laki = g.has("laki") && (p.gender === "putra" || p.gender === "unisex");
  const perempuan = g.has("perempuan") && (p.gender === "putri" || p.gender === "unisex");
  return laki || perempuan;
}

export default function PramukaCategoryClient() {
  const { products, ready } = useCatalog();
  const { tr } = usePreferences();
  const pramukaProducts = useMemo(
    () => products.filter((p) => p.categoryId === "pramuka"),
    [products],
  );
  const sizeOptions = useMemo(
    () =>
      Array.from(new Set(pramukaProducts.flatMap((p) => p.sizes))).sort(
        (a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b),
      ),
    [pramukaProducts],
  );

  const subGroupItems: Array<{ key: SubGroup; label: string }> = [
    { key: "pramuka", label: tr("Pramuka", "Scouts") },
    { key: "olahraga", label: tr("Olahraga", "Sports") },
    { key: "batik", label: "Batik" },
  ];

  const genderItems: Array<{ key: GenderKey; label: string }> = [
    { key: "laki", label: tr("Laki-laki", "Boys") },
    { key: "perempuan", label: tr("Perempuan", "Girls") },
  ];

  const [subGroups, setSubGroups] = useState<Set<SubGroup>>(new Set());
  const [genders, setGenders] = useState<Set<GenderKey>>(new Set());
  const [sizes, setSizes] = useState<Set<string>>(new Set());
  const [avail, setAvail] = useState<Set<Avail>>(new Set());
  const [sort, setSort] = useState<Sort>("baru");
  const [showFilter, setShowFilter] = useState(false);

  const result = useMemo(() => {
    const out = pramukaProducts.filter(
      (p) =>
        (!subGroups.size || subGroups.has(subGroupOf(p))) &&
        matchesGender(p, genders) &&
        (!sizes.size || p.sizes.some((s) => sizes.has(s))) &&
        (!avail.size || avail.has(availOf(p))),
    );
    if (sort === "murah") out.sort((a, b) => a.price - b.price);
    else if (sort === "mahal") out.sort((a, b) => b.price - a.price);
    else out.sort((a, b) => b.order - a.order);
    return out;
  }, [pramukaProducts, subGroups, genders, sizes, avail, sort]);

  const activeCount = subGroups.size + genders.size + sizes.size + avail.size;

  const reset = () => {
    setSubGroups(new Set());
    setGenders(new Set());
    setSizes(new Set());
    setAvail(new Set());
  };

  const availLabel = (a: Avail) => (a === "ready" ? "Ready stock" : "Pre-order");

  if (products.length === 0 && !ready) {
    return (
      <div className="px-8 py-24 text-center text-sm">
        {tr("Memuat katalog...", "Loading catalog...")}
      </div>
    );
  }

  return (
    <div className="bg-[#f7f6f2]" style={{ ["--pramuka" as string]: BROWN }}>
      <div className="mx-auto max-w-[1280px] px-4 pb-16 md:px-8">
        <nav aria-label="Breadcrumb" className="pt-5 text-sm text-neutral-500">
          <Link href="/" className="transition-colors hover:text-ink">
            {tr("Beranda", "Home")}
          </Link>
          <span className="mx-1.5">/</span>
          <Link href="/kategori/semua" className="transition-colors hover:text-ink">
            {tr("Kategori", "Categories")}
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-ink">
            {tr("Pramuka, Olahraga & Batik", "Scouts, Sports & Batik")}
          </span>
        </nav>

        <div className="mt-5 flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <h1 className="font-display text-2xl font-bold leading-tight text-ink sm:text-3xl md:text-[2.75rem]">
            {tr("Pramuka, Olahraga & Batik", "Scouts, Sports & Batik")}
          </h1>
          <span className="shrink-0 whitespace-nowrap text-sm text-neutral-500">
            {result.length} {tr("produk", "products")}
          </span>
        </div>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-neutral-600">
          {tr(
            "Setelan Pramuka siaga, penggalang, dan penegak, lengkap dengan kaos olahraga, training, jaket, serta seragam batik sekolah. Bahan nyaman dipakai dan ukuran lengkap untuk semua jenjang.",
            "Complete Scout sets (Siaga, Penggalang, Penegak), plus sports tees, track pants, jackets, and school batik shirts in comfortable fabrics across all sizes.",
          )}
        </p>

        <button
          type="button"
          onClick={() => setShowFilter((v) => !v)}
          aria-expanded={showFilter}
          className="mt-6 flex w-full items-center justify-between rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm font-medium text-ink md:hidden"
        >
          {tr("Filter produk", "Filter products")}
          {activeCount ? ` (${activeCount})` : ""}
          <ChevronDown className={`h-4 w-4 transition-transform ${showFilter ? "rotate-180" : ""}`} />
        </button>

        <div className="mt-6 grid gap-6 md:grid-cols-[224px_1fr] lg:grid-cols-[256px_1fr] lg:gap-8">
          <aside
            aria-label={tr("Filter produk", "Filter products")}
            className={`${showFilter ? "block" : "hidden"} h-fit rounded-xl border border-neutral-200 bg-white p-6 md:block`}
          >
            <h2 className="font-display text-lg font-bold text-ink">
              {tr("Filter produk", "Filter products")}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
              {tr(
                "Sesuaikan hasil pencarian dengan kategori, ukuran, dan ketersediaan stok.",
                "Refine products by type, gender, size, and stock availability.",
              )}
            </p>

            <FilterGroup title={tr("Jenis kelamin", "Gender")}>
              <div className="flex flex-wrap gap-2">
                {genderItems.map((g) => {
                  const on = genders.has(g.key);
                  return (
                    <button
                      key={g.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setGenders(toggle(genders, g.key))}
                      className={pillCls(on)}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </FilterGroup>

            <FilterGroup title={tr("Jenis produk", "Product type")}>
              <div className="flex flex-wrap gap-2">
                {subGroupItems.map((sg) => {
                  const on = subGroups.has(sg.key);
                  return (
                    <button
                      key={sg.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSubGroups(toggle(subGroups, sg.key))}
                      className={pillCls(on)}
                    >
                      {sg.label}
                    </button>
                  );
                })}
              </div>
            </FilterGroup>

            <FilterGroup title={tr("Ukuran", "Size")}>
              <div className="flex flex-wrap gap-2">
                {sizeOptions.map((s) => {
                  const on = sizes.has(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSizes(toggle(sizes, s))}
                      className={sizeCls(on)}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </FilterGroup>

            <FilterGroup title={tr("Ketersediaan", "Availability")} last>
              <div className="flex flex-wrap gap-2">
                {(["ready", "preorder"] as Avail[]).map((a) => {
                  const on = avail.has(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setAvail(toggle(avail, a))}
                      className={pillCls(on)}
                    >
                      {availLabel(a)}
                    </button>
                  );
                })}
              </div>
            </FilterGroup>
          </aside>

          <section className="min-w-0" aria-label={tr("Daftar produk", "Product list")}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {[...subGroups].map((sg) => (
                  <Chip
                    key={sg}
                    label={subGroupItems.find((x) => x.key === sg)!.label}
                    removeAriaPrefix={tr("Hapus filter", "Remove filter")}
                    onRemove={() => setSubGroups(toggle(subGroups, sg))}
                  />
                ))}
                {[...genders].map((g) => (
                  <Chip
                    key={g}
                    label={genderItems.find((x) => x.key === g)!.label}
                    removeAriaPrefix={tr("Hapus filter", "Remove filter")}
                    onRemove={() => setGenders(toggle(genders, g))}
                  />
                ))}
                {[...sizes].map((s) => (
                  <Chip
                    key={s}
                    label={`${tr("Ukuran", "Size")} ${s}`}
                    removeAriaPrefix={tr("Hapus filter", "Remove filter")}
                    onRemove={() => setSizes(toggle(sizes, s))}
                  />
                ))}
                {[...avail].map((a) => (
                  <Chip
                    key={a}
                    label={availLabel(a)}
                    removeAriaPrefix={tr("Hapus filter", "Remove filter")}
                    onRemove={() => setAvail(toggle(avail, a))}
                  />
                ))}
                {activeCount === 0 && (
                  <span className="text-sm text-neutral-400">
                    {tr("Belum ada filter yang dipilih.", "No filters selected yet.")}
                  </span>
                )}
              </div>

              <label className="flex shrink-0 items-center gap-2 text-sm text-neutral-600">
                <span className="hidden sm:inline">{tr("Urutkan", "Sort by")}</span>
                <span className="relative">
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as Sort)}
                    className="appearance-none rounded-lg border border-neutral-300 bg-white py-2.5 pl-4 pr-10 text-sm text-ink focus:border-[var(--pramuka)] focus:outline-none"
                  >
                    <option value="baru">{tr("Urutkan: Terbaru", "Sort: Newest")}</option>
                    <option value="murah">{tr("Harga terendah", "Price: Low to High")}</option>
                    <option value="mahal">{tr("Harga tertinggi", "Price: High to Low")}</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                </span>
              </label>
            </div>

            {activeCount > 0 && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm text-ink transition-colors hover:border-[var(--pramuka)] hover:text-[var(--pramuka)]"
                >
                  {tr("Reset filter", "Reset filters")}
                </button>
              </div>
            )}

            {result.length === 0 ? (
              <div className="mt-10 rounded-xl border border-dashed border-neutral-300 bg-white py-20 text-center">
                <p className="font-display text-xl font-bold text-ink">
                  {tr("Belum ada produk yang cocok", "No matching products")}
                </p>
                <p className="mt-2 text-sm text-neutral-500">
                  {tr(
                    "Longgarkan filter untuk melihat lebih banyak seragam Pramuka.",
                    "Clear some filters to see more Scouts, sports & batik uniforms.",
                  )}
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-5 rounded-lg bg-[var(--pramuka)] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  {tr("Reset filter", "Reset filters")}
                </button>
              </div>
            ) : (
              <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {result.map((p) => (
                  <li key={p.slug}>
                    <PramukaCard product={p} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

const pillCls = (active: boolean) =>
  `rounded-lg border px-4 py-2 text-sm transition-colors ${
    active
      ? "border-transparent bg-[var(--pramuka)] text-white"
      : "border-neutral-300 bg-white text-ink hover:border-[var(--pramuka)]"
  }`;

const sizeCls = (active: boolean) =>
  `grid h-11 min-w-11 place-items-center rounded-lg border px-3 text-sm transition-colors ${
    active
      ? "border-transparent bg-[var(--pramuka)] text-white"
      : "border-neutral-300 bg-white text-ink hover:border-[var(--pramuka)]"
  }`;

function FilterGroup({ title, last, children }: { title: string; last?: boolean; children: React.ReactNode }) {
  return (
    <div className={`${last ? "" : "border-b border-neutral-100 pb-5"} mt-5`}>
      <h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3>
      {children}
    </div>
  );
}

function Chip({
  label,
  removeAriaPrefix,
  onRemove,
}: {
  label: string;
  removeAriaPrefix: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm text-ink">
      {label}
      <button
        type="button"
        aria-label={`${removeAriaPrefix} ${label}`}
        onClick={onRemove}
        className="text-neutral-400 transition-colors hover:text-ink"
      >
        <CloseIcon className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

function PramukaCard({ product }: { product: Product }) {
  const { wishlist, toggleWishlist, ready } = useStore();
  const { tr } = usePreferences();
  const wished = ready && wishlist.includes(product.slug);
  const photo = primaryImage(product);
  const availability = availOf(product);

  return (
    <article className="group overflow-hidden rounded-xl border border-black/5 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md">
      <div className="relative aspect-[4/5] overflow-hidden bg-soft">
        <Link href={`/produk/${product.slug}`} aria-label={product.name} className="block h-full w-full">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={encodeURI(photo)}
              alt={product.name}
              width={640}
              height={800}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span className="grid h-full w-full place-items-center text-xs text-neutral-400">
              {product.name}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => toggleWishlist(product.slug)}
          aria-pressed={wished}
          aria-label={
            wished
              ? tr(`Hapus ${product.name} dari wishlist`, `Remove ${product.name} from wishlist`)
              : tr(`Simpan ${product.name} ke wishlist`, `Save ${product.name} to wishlist`)
          }
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg bg-white/95 text-ink shadow-sm transition-transform duration-200 hover:scale-105"
        >
          <HeartIcon className="h-[18px] w-[18px]" filled={wished} />
        </button>

        <span
          className={`absolute bottom-3 left-3 rounded-md px-2.5 py-1 text-[11px] font-semibold text-white ${
            availability === "ready" ? "bg-[var(--pramuka)]" : "bg-neutral-800"
          }`}
        >
          {availability === "ready" ? "Ready Stock" : "Pre-order"}
        </span>
      </div>

      <div className="p-4">
        <Link
          href={`/produk/${product.slug}`}
          className="block font-medium text-ink transition-colors hover:text-[var(--pramuka)]"
        >
          {product.name}
        </Link>
        <p className="mt-2 text-sm text-neutral-500">
          {tr("Ukuran", "Sizes")}: {sizeRange(product)}
        </p>
        <p className="mt-2 font-semibold text-ink">{formatRupiah(product.price)}</p>
      </div>
    </article>
  );
}
