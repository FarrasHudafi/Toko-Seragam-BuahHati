import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { AuthProvider } from "@/context/AuthContext";
import { CatalogProvider } from "@/context/CatalogContext";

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

/**
 * Root layout: document shell + global providers only.
 * Storefront chrome (Header, Footer, drawers, motion) lives in (shop)/layout.tsx
 * so the /admin dashboard renders without any shop UI.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      className={`${display.variable} h-full`}
      data-scroll-behavior="smooth"
    >
      <body className="flex min-h-full flex-col bg-white text-body">
        <AuthProvider>
          <CatalogProvider>
            <StoreProvider>{children}</StoreProvider>
          </CatalogProvider>
        </AuthProvider>
      </body>
    </html>
  );
}