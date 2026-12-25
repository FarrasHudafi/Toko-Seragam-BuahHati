"use client";

/**
 * Catalog context: the single client-side source of truth for products and
 * categories.
 *
 * The catalog lives in the Django database and is served by the public API
 * (/api/categories/ + /api/products/). This provider fetches both lists once
 * on mount and caches them in sessionStorage, following a
 * stale-while-revalidate pattern:
 *
 *   1. render with whatever cache exists (instant paint on repeat visits),
 *   2. always refresh from the network in the background,
 *   3. update state + cache when the fresh data arrives.
 *
 * Because every page reads through this context, admin edits show up on the
 * storefront as soon as the next fetch completes — no server-side cache to
 * purge. Admin mutations also call `refresh()` directly.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Category, Product } from "@/data/catalog";
import { fetchCatalog } from "@/lib/api";

interface CatalogValue {
  categories: Category[];
  products: Product[];
  /** slug → product lookup. */
  productBySlug: Map<string, Product>;
  /** True once the first paint decision (cache or network) has been made. */
  ready: boolean;
  /** True when the latest network refresh failed (stale cache may still show). */
  error: boolean;
  /** Force a fresh fetch (used after admin mutations). */
  refresh: () => Promise<void>;
}

const Ctx = createContext<CatalogValue | null>(null);
const CACHE_KEY = "buahhati.catalog.v1";

interface CacheShape {
  categories: Category[];
  products: Product[];
}

function readCache(): CacheShape | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheShape;
    if (Array.isArray(parsed?.categories) && Array.isArray(parsed?.products)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCache(data: CacheShape) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    /* storage full/blocked: catalog still works, just without the fast path */
  }
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const fresh = await fetchCatalog();
      setCategories(fresh.categories);
      setProducts(fresh.products);
      setError(false);
      writeCache(fresh);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    // 1) Instant paint from cache (client only — sessionStorage is not
    //    available during SSR, so the server render starts empty).
    const cached = readCache();
    if (cached && !cancelled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCategories(cached.categories);
      setProducts(cached.products);
      setReady(true);
    }

    // 2) Background revalidate.
    (async () => {
      await load();
      if (!cancelled) setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [load]);

  const productBySlug = useMemo(
    () => new Map(products.map((p) => [p.slug, p])),
    [products],
  );

  const value = useMemo<CatalogValue>(
    () => ({ categories, products, productBySlug, ready, error, refresh: load }),
    [categories, products, productBySlug, ready, error, load],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalog() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCatalog must be used inside CatalogProvider");
  return v;
}