import type { Product } from "@/data/catalog";

/**
 * Clean studio replacement photos bundled in public/images/catalog/ for the
 * legacy masked seed photos currently stored under `/sbh/<slug>/<slug>`.
 *
 * If an admin later uploads a fresh photo via /admin/produk, the newly uploaded
 * Cloudinary URL gets a unique suffix and automatically takes precedence.
 */
const STUDIO_IMAGE_BY_SLUG: Record<string, string> = {
  "batik-sekolah-lengan-panjang": "/images/catalog/batik-sekolah-lengan-panjang.webp",
  "kemeja-batik-sekolah": "/images/catalog/kemeja-batik-sekolah.webp",
  "kemeja-pramuka-penegak": "/images/catalog/kemeja-pramuka-penegak.webp",
  "setelan-pramuka-siaga": "/images/catalog/setelan-pramuka-siaga.webp",
  "jaket-olahraga-sekolah": "/images/catalog/jaket-olahraga-sekolah.webp",
  "kaos-olahraga-smp-sma": "/images/catalog/kaos-olahraga-smp-sma.webp",
  "celana-training-sekolah": "/images/catalog/celana-training-sekolah.webp",
};

function isLegacySeedCloudinaryUrl(slug: string, url: string): boolean {
  const clean = url.split("?")[0].replace(/\/+$/, "");
  return clean.endsWith(`/sbh/${slug}/${slug}`);
}

export function resolveCatalogImageUrl(slug: string, url: string): string {
  const replacement = STUDIO_IMAGE_BY_SLUG[slug];
  if (replacement && isLegacySeedCloudinaryUrl(slug, url)) {
    return replacement;
  }
  return url;
}

export function normalizeProductImages<T extends Product>(product: T): T {
  if (!STUDIO_IMAGE_BY_SLUG[product.slug]) return product;
  const nextImages: Record<string, string[]> = {};
  for (const [color, urls] of Object.entries(product.images ?? {})) {
    nextImages[color] = urls.map((u) => resolveCatalogImageUrl(product.slug, u));
  }
  return {
    ...product,
    images: nextImages,
  };
}
