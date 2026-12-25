<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

<!-- BEGIN:project-notes -->

## Catatan Proyek: Toko Seragam Buah Hati

Aplikasi e-commerce seragam sekolah (UI Bahasa Indonesia) dengan backend Django terpisah.

### Struktur

- `toko-seragam/` — frontend Next.js 16 (App Router, Turbopack, Tailwind 4, React Compiler aktif).
- `backend/` — Django: API auth, katalog produk, dan pesanan. Venv: `backend/.venv`.
- Proxy API same-origin: `toko-seragam/src/app/api/[...path]/route.ts` → `BACKEND_URL` (default `http://127.0.0.1:8000`). Backend harus jalan agar login/API tidak 500.

### Route groups

- `src/app/(shop)/` — seluruh halaman storefront (beranda, kategori, produk, keranjang/checkout, wishlist, akun, login/register, panduan-ukuran, informasi, tentang-kami, kontak); chrome toko (Header, Footer, CartDrawer, SearchPanel, WishlistFab, ScrollEffects, SmoothScroll, ScrollProgress) hanya berada di `(shop)/layout.tsx`.
- `src/app/admin/` — dashboard admin dengan shell sendiri (`src/app/admin/layout.tsx` → `components/admin/AdminShell.tsx`): overview, `produk/` (ProductsWorkspace), `pesanan/` (OrdersWorkspace). **Tanpa** chrome toko.
- Root `src/app/layout.tsx` hanya berisi `<html>`, font, metadata, dan providers (AuthProvider → CatalogProvider → StoreProvider). Jangan menambah UI toko di sini.

### Data & state (frontend)

- `context/CatalogContext.tsx` — sumber kebenaran katalog di sisi client: fetch `/api/categories/` + `/api/products/`, cache sessionStorage (`buahhati.catalog.v1`) pola stale-while-revalidate; admin memanggil `refresh()` setelah mutasi. `src/data/catalog.ts` **hanya berisi tipe** (`Category`, `Product`), bukan data.
- `context/StoreContext.tsx` — keranjang & wishlist; `context/AuthContext.tsx` — sesi login; `context/AdminThemeContext.tsx` — tema admin light/dark (localStorage `tbh_admin_theme`, dipasang di dalam `AdminShell`).
- `lib/api.ts` — semua panggilan API (auth, katalog, order, admin). `lib/order.ts` — kode pesanan `SBH-MMDD-XXXX` + pesan WhatsApp. `lib/orderUi.ts` — metadata status order (PENDING/CONFIRMED/PAID/REJECTED) + filter tab. `lib/adminStats.ts` — hook data pesanan admin (dipakai Overview + Pesanan). `lib/safeRedirect.ts` — guard open-redirect untuk `?next=`.

### Komponen penting

- `components/motion/` — sistem motion storefront: `SmoothScroll` (Lenis; fallback native saat `prefers-reduced-motion`), `ScrollProgress`, `Parallax`/`ParallaxToken`, `MaskText`/`MaskFade`, `WordScrub`, `StickyStack`, `ScrollFade`/`ScrollCard`/`ScrollHeading`, `HeroMedia`/`HeroTitle`, `HoverTiltMedia`.
- `components/admin/` — `AdminShell`, `AdminOverview`, `ProductsWorkspace`, `OrdersWorkspace`, `OrderInspector`.
- Lainnya: `OrderStatusBadge`, `SizeChartModal`, `UserDashboard`, `ProductCarousel`, `GarmentArt`/`UniformSetArt` (placeholder ilustrasi produk).

### Desain

- Token brand di `globals.css`: ink `#000`, brand `#ffcb00`, soft `#f3f4f6`, body `#374151`, muted `#6b7280`, promo `#bd2949`.
- Font display (Playfair, serif) hanya untuk logo & heading toko; UI admin memakai sans + card `rounded-xl` + shadow-sm.
- Admin punya token palet sendiri (`--admin-*` di `globals.css`): default terang dengan aksen indigo `#4f46e5`; dark mode via class `.admin-dark`. Jangan pakai token brand toko untuk elemen admin.

### Perintah

- Frontend: `npm run dev` / `npm run build` / `npm run lint` (dari `toko-seragam/`).
- Backend: `backend/.venv/Scripts/python.exe backend/manage.py runserver 127.0.0.1:8000` (dari root workspace).

<!-- END:project-notes -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
