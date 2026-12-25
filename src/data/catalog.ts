/**
 * Catalogue TYPES and static reference content.
 *
 * Product & category DATA now lives in the database (Django `products` app) and
 * is fetched at runtime through the CatalogProvider context (src/context/
 * CatalogContext.tsx). What remains here is:
 *   - shared TypeScript types,
 *   - static label maps / reference tables that are not user-managed,
 *   - pure helper functions that operate on data passed in by callers.
 */

export type Gender = "putra" | "putri" | "unisex";
export type GarmentType =
  | "kemeja" | "blus" | "kaos" | "batik" | "jaket"
  | "celana" | "rok" | "setelan" | "kerudung" | "dasi" | "topi" | "sabuk";

export interface ColorOption { name: string; hex: string }

export interface Product {
  slug: string;
  name: string;
  categoryId: CategoryId;
  type: GarmentType;
  gender: Gender;
  price: number;
  compareAt?: number | null;
  colors: ColorOption[];
  sizes: string[];
  soldOut?: string[];
  badge?: string | null;
  material: string;
  details: string[];
  order: number;
  accent?: string | null;
  images?: Record<string, string[]>;
}

/** Category identifiers are database-driven strings (e.g. "sd", "smp", ...). */
export type CategoryId = string;

export interface Category {
  id: CategoryId;
  name: string;
  label: string;
  blurb: string;
  art: GarmentType;
  color: string;
}

export const GENDER_LABEL: Record<Gender, string> = {
  putra: "Putra",
  putri: "Putri",
  unisex: "Unisex",
};

export const TYPE_LABEL: Record<GarmentType, string> = {
  kemeja: "Kemeja", blus: "Blus", kaos: "Kaos", batik: "Batik", jaket: "Jaket",
  celana: "Celana", rok: "Rok", setelan: "Setelan", kerudung: "Kerudung", dasi: "Dasi", topi: "Topi", sabuk: "Sabuk",
};

/** Pure: discount percentage from a product's compare-at price. */
export function discountPercent(prod: Product) {
  if (!prod.compareAt) return 0;
  return Math.round((1 - prod.price / prod.compareAt) * 100);
}

/** Pure: related products (same category first), given the full product list. */
export function relatedProducts(prod: Product, allProducts: Product[], limit = 8) {
  const same = allProducts.filter((x) => x.slug !== prod.slug && x.categoryId === prod.categoryId);
  const rest = allProducts.filter((x) => x.slug !== prod.slug && x.categoryId !== prod.categoryId);
  return [...same, ...rest].slice(0, limit);
}

/** Pure: simple contains-search across the textual fields of a product list. */
export function searchProducts(q: string, allProducts: Product[], categories: Category[] = []) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return allProducts.filter((x) =>
    [
      x.name,
      TYPE_LABEL[x.type],
      x.material,
      GENDER_LABEL[x.gender],
      categories.find((c) => c.id === x.categoryId)?.name ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(s),
  );
}

/**
 * First available photo URL for a product (any colour), or null when the
 * product has no uploaded image yet. Used by category cards that show a single
 * thumbnail per product.
 */
export function primaryImage(prod: Product): string | null {
  if (!prod.images) return null;
  for (const urls of Object.values(prod.images)) {
    if (urls && urls.length > 0) return urls[0];
  }
  return null;
}

/**
 * Static fallback for the four main navigation categories. Used by the header
 * mega-menu and the 404 panel so navigation never breaks while the catalog is
 * still loading or the backend is unreachable. The database remains the source
 * of truth for everything else.
 */
export const NAV_FALLBACK_CATEGORIES: Category[] = [
  { id: "sd", name: "Seragam SD", label: "SD", blurb: "", art: "kemeja", color: "#c1121f" },
  { id: "smp", name: "Seragam SMP", label: "SMP", blurb: "", art: "kemeja", color: "#1d4e89" },
  { id: "sma", name: "Seragam SMA / SMK", label: "SMA / SMK", blurb: "", art: "kemeja", color: "#6b7280" },
  { id: "pramuka", name: "Pramuka, Olahraga & Batik", label: "Pramuka, Olahraga & Batik", blurb: "", art: "setelan", color: "#8b5a2b" },
];

export type SizeRow = { size: string; chest: string; length: string; sleeve: string };

export const SIZE_TABLE: SizeRow[] = [
  { size: "S", chest: "34 - 36", length: "48 - 50", sleeve: "44 - 46" },
  { size: "M", chest: "38 - 40", length: "52 - 54", sleeve: "48 - 50" },
  { size: "L", chest: "42 - 44", length: "56 - 58", sleeve: "50 - 52" },
  { size: "XL", chest: "46 - 48", length: "60 - 62", sleeve: "52 - 54" },
];

export const FAQS = [
  { question: "Bagaimana cara memilih ukuran seragam yang tepat?", answer: "Ukur lingkar dada, panjang baju dan panjang lengan anak, lalu cocokkan dengan Panduan Ukuran. Jika berada di antara dua ukuran, pilih yang lebih besar agar leluasa bergerak." },
  { question: "Apakah bisa memesan dalam jumlah banyak untuk sekolah?", answer: "Bisa. Kami melayani pesanan partai untuk sekolah dan yayasan, termasuk bordir nama atau logo. Hubungi kami lewat WhatsApp untuk harga dan jadwal." },
  { question: "Bagaimana cara membayar?", answer: "Pembayaran hanya lewat WhatsApp. Kirim pesanan dari keranjang, admin mengonfirmasi stok dan total biaya, lalu Anda mendapat rincian transfer." },
  { question: "Berapa lama pengiriman?", answer: "Estimasi dan ongkos kirim dikonfirmasi admin setelah alamat diterima. Pesanan sekolah dengan minimal 20 pcs mendapat gratis ongkir." },
];