# Design direction: Toko Seragam Buah Hati

Reference: layout and shopping features of hushpuppies.co.id, observed with REA (screenshots of home, collection and product pages; Shopify theme tokens from the page source). Only structure, rhythm and behaviour are reused. The brand name, logo, photos and copy are not.

## Purpose
School uniform shop. Parents pick a school level, choose colour and size, and check out in the app: the order is created in the system (order code + invoice PDF) and confirmed over WhatsApp. There is no online payment.

## Palette (3 core + 1 accent)
- Ink `#000000`: announcement bar, headings, primary buttons.
- Paper `#ffffff` and soft grey `#f3f4f6`: page and product-image ground.
- Body text `#374151`, muted `#6b7280`.
- Accent yellow `#ffcb00` / light `#fdda6f`: promo banners, newsletter card border, footer wave, discount pill. Used only at those moments.
- Promo red `#bd2949`: discount percentage text, "Promo" nav link, sold-out marks. Nothing else.
- Admin area: a separate token set (`--admin-*`) — neutral light surfaces with indigo accent `#4f46e5`, dark variant via `.admin-dark`. The storefront tokens above never cross into the admin UI.

## Type
- Display: a high-contrast bold serif (Playfair Display 800) for page titles and section headings. It stands in for the reference's proprietary display face; chosen because the reference's identity is its heavy serif headings against plain sans body.
- Body: Helvetica / Arial stack. The reference body font is Swiss 721, a Helvetica-class face.
- Product names: small uppercase with moderate tracking on collection grids, as in the reference.

## Shape, depth, motion
- Square corners on inputs, buttons and cards. Circles only for size chips and carousel arrows (they are controls with a clear shape language).
- No shadows except the open mega menu, cart drawer and search panel (they sit above the page).
- No glass, glow or gradients. Photos are placeholders until the owner uploads images: garment line-art on soft grey, labelled.
- Motion: a scroll-driven kinetic system lives in `src/components/motion/` — Lenis smooth scrolling with a scroll-progress bar, parallax media, masked text reveals, word-scrub headings, sticky card stacks and scroll-triggered fades — alongside the usual carousel slide, drawer slide and hover underline. Everything degrades to native scroll and static layout under `prefers-reduced-motion`; hero autoplay pauses on hover. No decorative looping effects.

## Admin design direction
The `/admin` dashboard is a separate visual world from the storefront: sans-serif type only, neutral slate surfaces, indigo accent (`#4f46e5`, hover `#4338ca`), cards `rounded-xl` with `shadow-sm`. Light is the default theme; a dark variant (`.admin-dark`: near-black slate surfaces, lighter indigo accent `#6366f1`) toggles in the shell and persists in localStorage. The storefront's yellow and Playfair never appear in admin UI.

## Content rules
- Products, categories, prices and stock are managed through the admin dashboard and served by the backend API. `src/data/catalog.ts` only holds types; any seeded sample data must be replaced by the owner.
- The WhatsApp number in `src/lib/site.ts` is a placeholder.
- Social links render only when a URL is configured in `src/lib/site.ts`.