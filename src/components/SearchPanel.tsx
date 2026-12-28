"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CloseIcon, SearchIcon } from "./Icons";
import ProductImage from "./ProductImage";
import { NAV_FALLBACK_CATEGORIES, searchProducts } from "@/data/catalog";
import { formatRupiah } from "@/lib/site";
import { useStore } from "@/context/StoreContext";
import { useCatalog } from "@/context/CatalogContext";
import { usePreferences } from "@/context/PreferencesContext";

export default function SearchPanel() {
  const { searchOpen, setSearchOpen } = useStore();
  const { categories, products } = useCatalog();
  const { tr } = usePreferences();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const matches = useMemo(
    () => searchProducts(q, products, categories),
    [q, products, categories],
  );
  const results = useMemo(() => matches.slice(0, 6), [matches]);
  const total = matches.length;
  const popularCats = categories.length > 0 ? categories : NAV_FALLBACK_CATEGORIES;

  useEffect(() => {
    if (!searchOpen) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSearchOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, setSearchOpen]);

  const close = () => setSearchOpen(false);

  return (
    <div
      className={`fixed inset-0 z-50 ${searchOpen ? "visible pointer-events-auto" : "invisible pointer-events-none"}`}
      role="dialog"
      aria-modal="true"
      aria-label={tr("Cari produk", "Search products")}
      aria-hidden={!searchOpen}
    >
      <button
        type="button"
        className={`hp-overlay absolute inset-0 bg-black/50 transition-opacity duration-300 ${searchOpen ? "is-open visible opacity-100" : "invisible opacity-0"}`}
        aria-label={tr("Tutup pencarian", "Close search")}
        tabIndex={searchOpen ? 0 : -1}
        onClick={close}
      />
      <div
        className={`hp-search-panel absolute inset-x-0 top-0 max-h-[90vh] overflow-y-auto bg-white shadow-[0_12px_24px_-12px_rgba(0,0,0,0.35)] transition-all duration-400 ease-[cubic-bezier(0.19,1,0.22,1)] ${searchOpen ? "is-open visible translate-y-0 opacity-100" : "invisible -translate-y-6 opacity-0"}`}
      >
        <form action="/kategori/semua" className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-5">
          <SearchIcon className="h-6 w-6 shrink-0 text-ink" />
          <input
            ref={inputRef}
            name="q"
            value={q}
            tabIndex={searchOpen ? 0 : -1}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tr("Cari kemeja, rok, SD, batik...", "Search shirts, skirts, SD, batik...")}
            className="w-full border-0 border-b border-ink bg-transparent py-2 text-lg text-ink outline-none placeholder:text-muted"
            autoComplete="off"
          />
          <button type="button" aria-label={tr("Tutup", "Close")} tabIndex={searchOpen ? 0 : -1} onClick={close}><CloseIcon className="h-6 w-6 text-ink" /></button>
        </form>

        <div className="mx-auto max-w-4xl px-4 pb-8">
          {q.trim() === "" ? (
            <div>
              <p className="mb-3 text-xs font-bold uppercase text-ink">
                {tr("Pencarian populer", "Popular searches")}
              </p>
              <div className="flex flex-wrap gap-2">
                {popularCats.map((c) => (
                  <Link key={c.id} href={`/kategori/${c.id}`} tabIndex={searchOpen ? 0 : -1} onClick={close} className="hp-opt-label border border-neutral-300 px-4 py-2 text-sm text-ink transition-colors duration-500 hover:border-ink">{c.name}</Link>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="py-6 text-sm">
              {tr(
                `Tidak ada produk untuk "${q}". Coba kata lain seperti "kemeja" atau "pramuka", atau tanyakan stok lewat `,
                `No products found for "${q}". Try another keyword like "kemeja" or "pramuka", or ask about stock via `,
              )}
              <Link href="/#kontak" tabIndex={searchOpen ? 0 : -1} onClick={close} className="underline">WhatsApp</Link>.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-neutral-100">
                {results.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/produk/${p.slug}`} tabIndex={searchOpen ? 0 : -1} onClick={close} className="flex items-center gap-4 py-3 transition-colors duration-200 hover:bg-soft">
                      <span className="block h-16 w-16 shrink-0 overflow-hidden"><ProductImage product={p} /></span>
                      <span className="flex-1 text-sm text-ink">{p.name}</span>
                      <span className="text-sm font-bold text-ink">{formatRupiah(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/kategori/semua?q=${encodeURIComponent(q)}`} tabIndex={searchOpen ? 0 : -1} onClick={close} className="mt-4 inline-block text-sm font-bold text-ink underline underline-offset-4">
                {tr(`Lihat ${total} hasil`, `View all ${total} results`)}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
