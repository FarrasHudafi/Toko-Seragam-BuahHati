import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Category } from "@/data/catalog";
import CollectionClient from "./CollectionClient";
import AllCategoriesDirectory from "./AllCategoriesDirectory";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

/**
 * Fetch kategori dari backend Django (server-side). Mengembalikan `null` bila
 * backend tidak dapat dihubungi — halaman tetap dirender (degradasi anggun)
 * dan sisi klien akan menampilkan status error/muat sendiri.
 */
async function getCategories(): Promise<Category[] | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/categories/`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { categories?: Category[] };
    return Array.isArray(data.categories) ? data.categories : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "semua") {
    return {
      title: "Kategori Seragam Sekolah | Seragam Buah Hati",
      description: "Silakan pilih jenjang sekolah: seragam SD / MI, SMP / MTs, SMA / SMK, serta Pramuka, Olahraga & Batik.",
    };
  }
  const cats = await getCategories();
  const cat = cats?.find((c) => c.id === slug);
  if (!cat) return {};
  return {
    title: `${cat.name} | Seragam Buah Hati`,
    description: `Koleksi ${cat.name.toLowerCase()}. ${cat.blurb}`,
  };
}

export default async function KategoriPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "semua") return <AllCategoriesDirectory />;

  // Validasi slug terhadap database. Bila backend mati (cats === null) kita
  // tidak bisa memverifikasi — biarkan klien yang menangani.
  const cats = await getCategories();
  if (cats && !cats.some((c) => c.id === slug)) notFound();

  return (
    <Suspense fallback={<div className="px-8 py-24 text-center text-sm">Memuat kategori...</div>}>
      <CollectionClient slug={slug} />
    </Suspense>
  );
}