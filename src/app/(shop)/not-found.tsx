import type { Metadata } from "next";
import NotFoundPanel from "@/components/NotFoundPanel";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan — Seragam Buah Hati",
};

/**
 * 404 segmen toko: dipakai saat notFound() dilempar dari halaman produk/kategori/informasi
 * (slug tidak ada / tidak valid). File ini berada di dalam segmen (shop), jadi otomatis
 * ter-bungkus (shop)/layout.tsx — Header & Footer toko sudah hadir, cukup render panelnya.
 */
export default function NotFound() {
  return <NotFoundPanel />;
}