"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useMotion } from "./motion/SmoothScroll";
import {
  BagIcon,
  ChevronDown,
  CloseIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
  UserIcon,
} from "./Icons";
import { NAV_FALLBACK_CATEGORIES, TYPE_LABEL, type Category, type GarmentType } from "@/data/catalog";
import { SITE } from "@/lib/site";
import { useStore } from "@/context/StoreContext";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { usePreferences } from "@/context/PreferencesContext";

const catHref = (id: string) => `/kategori/${id}`;

const TYPE_LABEL_EN: Partial<Record<GarmentType, string>> = {
  kemeja: "Shirts",
  blus: "Blouses",
  celana: "Pants",
  rok: "Skirts",
  setelan: "Uniform Sets",
  kaos: "Sports Tees",
  batik: "Batik",
  jaket: "Jackets",
};

const CAT_NAME_EN: Record<string, string> = {
  sd: "Elementary (SD)",
  smp: "Junior High (SMP)",
  sma: "High School (SMA / SMK)",
  pramuka: "Scouts, Sports & Batik",
};

export default function Header() {
  const { totalQty, wishlist, setSearchOpen } = useStore();
  const { user, ready: authReady } = useAuth();
  const { categories } = useCatalog();
  const { isDark, toggleTheme, lang, setLang, tr } = usePreferences();
  const [mobile, setMobile] = useState(false);
  const [mobileSub, setMobileSub] = useState(false);
  const pathname = usePathname();
  const { scrollTo } = useMotion();

  const goTopIfHome = () => {
    if (pathname === "/") scrollTo(0);
  };

  const navBase = [
    { label: tr("Beranda", "Home"), href: "/" },
    { label: tr("Kategori", "Categories"), href: "/kategori/semua", mega: true },
    { label: tr("Ukuran", "Size Guide"), href: "/#ukuran" },
    { label: tr("Tentang", "About"), href: "/#tentang" },
    { label: tr("Kontak", "Contact"), href: "/#kontak" },
  ];

  const uniformCats: Category[] = (
    categories.length > 0 ? categories : NAV_FALLBACK_CATEGORIES
  ).filter((c) => ["sd", "smp", "sma", "pramuka"].includes(c.id));

  const navItems =
    authReady && user?.isAdmin
      ? [...navBase, { label: "Dashboard", href: "/admin" }]
      : navBase;

  const categoryName = (c: Category) => (lang === "en" ? (CAT_NAME_EN[c.id] ?? c.name) : c.name);
  const typeLabel = (t: GarmentType) =>
    lang === "en" ? (TYPE_LABEL_EN[t] ?? TYPE_LABEL[t]) : TYPE_LABEL[t];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-transparent bg-white shadow-sm dark:border-neutral-800">
        <div className="flex items-center gap-2 px-3 py-1.5 sm:px-4 md:px-8 lg:py-1 xl:px-16">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              className="shrink-0 p-1 lg:hidden"
              aria-label={tr("Buka menu", "Open menu")}
              aria-expanded={mobile}
              onClick={() => setMobile(true)}
            >
              <MenuIcon className="h-6 w-6 text-ink" />
            </button>
            <Link
              href="/"
              onClick={goTopIfHome}
              className="flex shrink-0 items-center gap-2.5"
              aria-label={`${SITE.name}, ${tr("beranda", "home")}`}
            >
              <Image
                src="/images/logo-buah-hati.svg"
                alt=""
                width={1800}
                height={503}
                unoptimized
                loading="eager"
                fetchPriority="high"
                className="shop-logo-light h-8 w-auto sm:h-9 lg:h-10"
              />
              <Image
                src="/images/logo-buah-hati-dark.svg"
                alt=""
                width={1800}
                height={503}
                unoptimized
                loading="eager"
                fetchPriority="high"
                className="shop-logo-dark h-8 w-auto sm:h-9 lg:h-10"
              />
            </Link>
          </div>

          <nav
            aria-label={tr("Menu utama", "Main menu")}
            className="hidden shrink-0 items-center gap-4 lg:flex xl:gap-6"
          >
            {navItems.map((item) =>
              item.mega ? (
                <div key={item.href} className="group static">
                  <button
                    type="button"
                    className="flex items-center gap-1 whitespace-nowrap py-6 text-[14px] text-ink xl:text-[15px]"
                  >
                    {item.label}
                    <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-180" />
                  </button>
                  <div className="hp-mega-nav invisible absolute inset-x-0 top-full -translate-y-1.5 border-t border-neutral-200 bg-white opacity-0 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.25)] transition-all duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    <div className="mx-auto grid max-w-7xl grid-cols-4 gap-6 px-8 py-8 xl:gap-8">
                      {uniformCats.map((c) => {
                        const types =
                          c.id === "pramuka"
                            ? (["setelan", "kemeja", "kaos", "celana", "batik", "jaket"] as const)
                            : (["kemeja", "blus", "celana", "rok", "setelan"] as const);
                        return (
                          <div key={c.id}>
                            <Link
                              href={catHref(c.id)}
                              className="font-display text-lg font-extrabold text-ink hover:underline"
                            >
                              {categoryName(c)}
                            </Link>
                            <ul className="mt-3 space-y-2 text-sm">
                              {types.map((t) => (
                                <li key={t}>
                                  <Link
                                    href={`/kategori/${c.id}?tipe=${t}`}
                                    className="text-muted transition-colors duration-200 hover:text-ink"
                                  >
                                    {typeLabel(t)}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={item.href === "/" ? goTopIfHome : undefined}
                  className="whitespace-nowrap py-6 text-[14px] text-ink hover:underline underline-offset-8 xl:text-[15px]"
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className="flex flex-1 items-center justify-end gap-2.5 text-ink sm:gap-3.5 xl:gap-4">
            {/* Language Switcher (ID / EN) */}
            <div
              role="group"
              aria-label={tr("Pilih bahasa", "Select language")}
              className="hidden items-center rounded-full border border-neutral-200 bg-soft p-0.5 text-[11px] font-bold sm:inline-flex"
            >
              <button
                type="button"
                onClick={() => setLang("id")}
                aria-pressed={lang === "id"}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  lang === "id" ? "bg-ink text-white" : "text-muted hover:text-ink"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  lang === "en" ? "bg-ink text-white" : "text-muted hover:text-ink"
                }`}
              >
                EN
              </button>
            </div>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark
                  ? tr("Ubah ke mode terang", "Switch to light mode")
                  : tr("Ubah ke mode gelap", "Switch to dark mode")
              }
              title={
                isDark
                  ? tr("Mode terang", "Light mode")
                  : tr("Mode gelap", "Dark mode")
              }
              className="grid h-9 w-9 place-items-center rounded-full border border-neutral-200 bg-soft text-ink transition-colors hover:border-ink"
            >
              {isDark ? <SunIcon className="h-4 w-4 text-brand" /> : <MoonIcon className="h-4 w-4" />}
            </button>

            <Link
              href={user ? (user.isAdmin ? "/admin" : "/akun") : "/login"}
              aria-label={
                user
                  ? user.isAdmin
                    ? `Admin ${user.name}`
                    : `${tr("Akun", "Account")} ${user.name}`
                  : tr("Login / Daftar", "Sign in / Register")
              }
              className="hidden shrink-0 items-center gap-1.5 transition-opacity duration-200 hover:opacity-60 lg:flex"
            >
              <UserIcon className="h-6 w-6" />
              {authReady && user && (
                <span className="hidden max-w-[90px] truncate text-xs font-medium xl:inline">
                  {user.name.split(" ")[0]}
                </span>
              )}
              {authReady && user?.isAdmin && (
                <span className="hidden bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink xl:inline">
                  Admin
                </span>
              )}
            </Link>
            <button
              type="button"
              aria-label={tr("Cari produk", "Search products")}
              onClick={() => setSearchOpen(true)}
              className="transition-opacity duration-200 hover:opacity-60"
            >
              <SearchIcon className="h-6 w-6" />
            </button>
            <Link
              href="/keranjang"
              aria-label={`${tr("Keranjang belanja", "Shopping cart")}, ${totalQty} ${tr("barang", "items")}`}
              className="relative transition-opacity duration-200 hover:opacity-60"
            >
              <BagIcon className="h-6 w-6" />
              {totalQty > 0 && (
                <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center bg-ink px-1 text-[10px] font-bold text-white">
                  {totalQty}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${mobile ? "visible pointer-events-auto" : "invisible pointer-events-none"}`}
        role="dialog"
        aria-modal="true"
        aria-label={tr("Menu", "Menu")}
        aria-hidden={!mobile}
      >
        <button
          type="button"
          className={`hp-overlay absolute inset-0 bg-black/50 transition-opacity duration-300 ${mobile ? "is-open visible opacity-100" : "invisible opacity-0"}`}
          aria-label={tr("Tutup menu", "Close menu")}
          tabIndex={mobile ? 0 : -1}
          onClick={() => setMobile(false)}
        />
        <div
          className={`hp-drawer-left absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] ${mobile ? "is-open visible translate-x-0" : "invisible -translate-x-full"}`}
        >
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <span className="font-display text-lg font-extrabold text-ink">
              Menu
            </span>
            <button
              type="button"
              aria-label={tr("Tutup menu", "Close menu")}
              tabIndex={mobile ? 0 : -1}
              onClick={() => setMobile(false)}
            >
              <CloseIcon className="h-6 w-6 text-ink" />
            </button>
          </div>

          {/* Mobile Language & Theme Controls */}
          <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3">
            <div
              role="group"
              aria-label={tr("Pilih bahasa", "Select language")}
              className="inline-flex items-center rounded-full border border-neutral-200 bg-soft p-0.5 text-xs font-bold"
            >
              <button
                type="button"
                tabIndex={mobile ? 0 : -1}
                onClick={() => setLang("id")}
                aria-pressed={lang === "id"}
                className={`rounded-full px-3 py-1 transition-colors ${
                  lang === "id" ? "bg-ink text-white" : "text-muted"
                }`}
              >
                Indonesia
              </button>
              <button
                type="button"
                tabIndex={mobile ? 0 : -1}
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={`rounded-full px-3 py-1 transition-colors ${
                  lang === "en" ? "bg-ink text-white" : "text-muted"
                }`}
              >
                English
              </button>
            </div>
            <button
              type="button"
              tabIndex={mobile ? 0 : -1}
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-soft px-3 py-1.5 text-xs font-semibold text-ink"
            >
              {isDark ? <SunIcon className="h-4 w-4 text-brand" /> : <MoonIcon className="h-4 w-4" />}
              <span>{isDark ? tr("Terang", "Light") : tr("Gelap", "Dark")}</span>
            </button>
          </div>

          <nav
            className={`hp-drawer-content flex-1 overflow-y-auto px-5 py-2 text-ink transition-opacity duration-600 ${mobile ? "opacity-100" : "opacity-0"}`}
          >
            {navItems.map((item) =>
              item.mega ? (
                <div key={item.href} className="border-b border-neutral-100">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between py-4 text-left text-base"
                    aria-expanded={mobileSub}
                    tabIndex={mobile ? 0 : -1}
                    onClick={() => setMobileSub((v) => !v)}
                  >
                    {item.label}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-300 ${mobileSub ? "rotate-180" : ""}`}
                    />
                  </button>
                  <div
                    className={`hp-disclosure-panel grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.6,0.4,1)] ${mobileSub ? "is-open grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="hp-disclosure-inner overflow-hidden">
                      <ul
                        className={`hp-disclosure-content mb-3 space-y-3 pl-3 text-sm text-body transition-opacity duration-300 delay-100 ${mobileSub ? "opacity-100" : "opacity-0"}`}
                      >
                        <li>
                          <Link
                            href="/kategori/semua"
                            tabIndex={mobile && mobileSub ? 0 : -1}
                            onClick={() => setMobile(false)}
                          >
                            {tr("Semua seragam", "All uniforms")}
                          </Link>
                        </li>
                        {uniformCats.map((c) => (
                          <li key={c.id}>
                            <Link
                              href={catHref(c.id)}
                              tabIndex={mobile && mobileSub ? 0 : -1}
                              onClick={() => setMobile(false)}
                            >
                              {categoryName(c)}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  tabIndex={mobile ? 0 : -1}
                  onClick={() => {
                    setMobile(false);
                    if (item.href === "/") goTopIfHome();
                  }}
                  className="block border-b border-neutral-100 py-4 text-base"
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>
          <div
            className={`hp-drawer-footer flex items-center gap-6 border-t border-neutral-200 px-5 py-4 text-sm text-ink transition-all duration-400 delay-200 ease-[cubic-bezier(0.165,0.84,0.44,1)] ${mobile ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"}`}
          >
            <Link
              href={user?.isAdmin ? "/admin" : "/akun"}
              tabIndex={mobile ? 0 : -1}
              onClick={() => setMobile(false)}
            >
              {user?.isAdmin ? "Admin Panel" : tr("Akun", "Account")}
            </Link>
            <Link
              href="/wishlist"
              tabIndex={mobile ? 0 : -1}
              onClick={() => setMobile(false)}
            >
              Wishlist ({wishlist.length})
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
