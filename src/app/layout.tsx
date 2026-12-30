import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { AuthProvider } from "@/context/AuthContext";
import { CatalogProvider } from "@/context/CatalogContext";
import { PreferencesProvider } from "@/context/PreferencesContext";

const display = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Seragam Buah Hati | Toko Seragam Sekolah",
  description:
    "Seragam SD, SMP, SMA, Pramuka, olahraga dan atribut sekolah. Pilih warna dan ukuran, pesan lewat WhatsApp.",
};

const PREFS_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("tbh_shop_theme");if(t==="dark")document.documentElement.classList.add("shop-dark");var l=localStorage.getItem("tbh_shop_lang");if(l==="en"||l==="id")document.documentElement.lang=l;}catch(e){}})();`;

/**
 * Root layout: document shell + global providers only.
 * Storefront chrome (Header, Footer, drawers, motion) lives in (shop)/layout.tsx
 * so the /admin dashboard renders without any shop UI.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${display.variable} h-full`}
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-white text-body">
        <PreferencesProvider>
          <AuthProvider>
            <CatalogProvider>
              <StoreProvider>{children}</StoreProvider>
            </CatalogProvider>
          </AuthProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
