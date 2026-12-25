"use client";

import Link from "next/link";
import PageShell from "@/components/PageShell";
import ProductCard from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";
import { useCatalog } from "@/context/CatalogContext";

export default function WishlistPage() {
  const { ready, wishlist } = useStore();
  const { ready: catalogReady, productBySlug } = useCatalog();
  const items = wishlist.flatMap((s) => {
    const p = productBySlug.get(s);
    return p ? [p] : [];
  });

  return (
    <PageShell title="Wishlist" intro="Produk yang Anda simpan. Tersimpan di browser ini, belum terhubung ke akun.">
      {!ready || !catalogReady ? (
        <p className="py-12 text-sm">Memuat wishlist...</p>
      ) : items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-display text-2xl font-extrabold">Belum ada produk tersimpan</p>
          <p className="mt-2 text-sm">Tekan ikon hati pada produk untuk menyimpannya di sini.</p>
          <Link href="/kategori/semua" className="mt-6 inline-block bg-ink px-10 py-4 text-xs font-bold uppercase text-white hover:bg-neutral-800 rounded-lg">Lihat koleksi</Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {items.map((p) => <li key={p.slug}><ProductCard product={p} caps /></li>)}
        </ul>
      )}
    </PageShell>
  );
}
