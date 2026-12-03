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
├── app/                  # Halaman & route (App Router)
│   ├── admin/            # Dashboard admin
│   ├── akun/             # Dashboard pengguna
│   ├── api/[...path]/    # Proxy API ke backend
│   ├── kategori/         # Kategori seragam (sd, smp, sma, pramuka)
│   ├── produk/[slug]     # Detail produk
│   ├── keranjang/        # Keranjang belanja
│   ├── wishlist/         # Wishlist
│   ├── login/            # Halaman login
│   ├── register/         # Halaman register
│   ├── panduan-ukuran/   # Panduan ukuran
│   ├── informasi/[slug]  # Artikel informasi
│   ├── tentang-kami/     # Tentang kami
│   └── kontak/           # Kontak
├── components/           # Komponen UI (Header, dashboard, badge, dll.)
├── context/              # React context (AuthContext)
├── data/                 # Data statis
└── lib/                  # API client & utilitas
```

## ☁️ Deployment

Cara termudah untuk mendeploy aplikasi Next.js adalah menggunakan [Vercel](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) dari pembuat Next.js.

Baca [dokumentasi deployment Next.js](https://nextjs.org/docs/app/building-your-application/deploying) untuk detail lebih lanjut.

## 📚 Belajar Lebih Lanjut

- [Dokumentasi Next.js](https://nextjs.org/docs) — pelajari fitur dan API Next.js
- [Learn Next.js](https://nextjs.org/learn) — tutorial interaktif Next.js
- [Repositori GitHub Next.js](https://github.com/vercel/next.js)
