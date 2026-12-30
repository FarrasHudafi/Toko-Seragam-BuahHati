import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductView from "./ProductView";

const BACKEND_URL = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

/**
 * Ambil satu produk dari backend (server-side) untuk validasi & metadata.
 * `null` = backend mengonfirmasi produk tidak ada (404);
 * `undefined` = backend tidak dapat dihubungi / error lain (jangan 404 —
 * biarkan klien yang menampilkan status memuat/error).
 */
async function getProduct(slug: string) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/products/${encodeURIComponent(slug)}/`, {
      cache: "no-store",
    });
    if (res.status === 404) return null;
    if (!res.ok) return undefined;
    const data = (await res.json()) as { product?: { name: string; details?: string[] } };
    return data.product ?? undefined;
  } catch {
    return undefined;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  return { title: `${p.name} | Seragam Buah Hati`, description: p.details?.[0] };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  // Hanya 404 terkonfirmasi dari database yang memicu halaman not-found.
  if (p === null) notFound();
  return <ProductView key={slug} slug={slug} />;
}