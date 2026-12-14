# 🏫 Toko Seragam Buah Hati

Tugas akhir PPPL — webstore online untuk seragam sekolah. Toko Seragam Buah Hati menyediakan seragam SD, SMP, SMA, dan Pramuka dengan kualitas premium, bahan katun lembut, dan jahitan yang tahan lama.

## ✨ Preview

### Halaman Beranda

![Halaman Beranda](docs/screenshots/home.png)

## 🚀 Fitur

- 🛍️ **Katalog produk** per kategori: SD, SMP, SMA, dan Pramuka
- 👕 **Detail produk** dengan varian ukuran dan ilustrasi set seragam
- 📏 **Panduan ukuran** untuk membantu memilih ukuran yang pas
- 🛒 **Keranjang belanja** & ❤️ **Wishlist**
- 🧾 **Checkout dalam aplikasi**: kode pesanan, invoice PDF, dan konfirmasi via WhatsApp
- 🔐 **Autentikasi**: login, register, dan halaman akun (dashboard pengguna & admin)
- 📦 **Lacak pesanan** dengan badge status pesanan
- 📖 **Informasi artikel**, halaman tentang kami, dan kontak

## 🧰 Tech Stack

| Teknologi | Versi | Keterangan |
| --- | --- | --- |
| [Next.js](https://nextjs.org) | 16.4.6 | Framework React (App Router, Turbopack) |
| [React](https://react.dev) | 19.3.0 | Library UI |
| [TypeScript](https://www.typescriptlang.org) | 5 | Type safety |
| [Tailwind CSS](https://tailwindcss.com) | 4 | Styling utility-first |
| [Framer Motion](https://www.framer.com/motion) | 14 | Animasi & efek scroll |

## 📦 Menjalankan Proyek

Install dependensi:

```bash
npm install
# atau
yarn install
```

Jalankan server development:

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser. Halaman akan otomatis ter-*refresh* saat file diedit.

Build untuk produksi:

```bash
npm run build
npm start
```

## 📁 Struktur Proyek

```
src/
├── app/                     # Halaman & route (App Router)
│   ├── (shop)/              # Route group storefront — chrome toko di layout.tsx
│   │   ├── page.tsx         # Beranda
│   │   ├── kategori/        # Kategori seragam (sd, smp, sma, pramuka, [slug])
│   │   ├── produk/[slug]/   # Detail produk
│   │   ├── keranjang/       # Keranjang & checkout
│   │   ├── wishlist/        # Wishlist
│   │   ├── akun/            # Dashboard pengguna
│   │   ├── login/           # Halaman login
│   │   ├── register/        # Halaman register
│   │   ├── panduan-ukuran/  # Panduan ukuran
│   │   ├── informasi/[slug] # Artikel informasi
│   │   ├── tentang-kami/    # Tentang kami
│   │   └── kontak/          # Kontak
│   ├── admin/               # Dashboard admin — shell sendiri, tanpa chrome toko
│   │   ├── page.tsx         # Overview
│   │   ├── produk/          # Kelola produk
│   │   └── pesanan/         # Kelola pesanan
│   ├── api/[...path]/       # Proxy API same-origin ke backend
│   ├── layout.tsx           # Root layout: font, metadata, providers
│   └── globals.css          # Token warna & tema (termasuk palet admin)
├── components/              # Komponen UI (Header, Footer, CartDrawer, dll.)
│   ├── admin/               # AdminShell, ProductsWorkspace, OrdersWorkspace, dll.
│   └── motion/              # Sistem motion (Lenis, parallax, mask reveal, sticky stack, dll.)
├── context/                 # AuthContext, StoreContext, CatalogContext, AdminThemeContext
├── data/                    # Tipe katalog (catalog.ts)
└── lib/                     # API client & utilitas (api.ts, order.ts, orderUi.ts, adminStats.ts, site.ts)
```

## ☁️ Deployment

Cara termudah untuk mendeploy aplikasi Next.js adalah menggunakan [Vercel](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) dari pembuat Next.js.

Baca [dokumentasi deployment Next.js](https://nextjs.org/docs/app/building-your-application/deploying) untuk detail lebih lanjut.

## 📚 Belajar Lebih Lanjut

- [Dokumentasi Next.js](https://nextjs.org/docs) — pelajari fitur dan API Next.js
- [Learn Next.js](https://nextjs.org/learn) — tutorial interaktif Next.js
- [Repositori GitHub Next.js](https://github.com/vercel/next.js)
