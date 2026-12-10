"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { AdminThemeProvider, useAdminTheme } from "@/context/AdminThemeContext";
import {
  CloseIcon,
  ExternalIcon,
  GridIcon,
  ListIcon,
  LogOutIcon,
  MenuIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  TagIcon,
  UserIcon,
} from "@/components/Icons";

interface NavItem {
  href: string;
  label: string;
  icon: (p: React.SVGProps<SVGSVGElement>) => React.JSX.Element;
  exact?: boolean;
  soon?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: GridIcon, exact: true },
  { href: "/admin/pesanan", label: "Pesanan", icon: ListIcon },
  { href: "#", label: "Produk", icon: TagIcon, soon: true },
  { href: "#", label: "Pelanggan", icon: UserIcon, soon: true },
  { href: "#", label: "Pengaturan", icon: SettingsIcon, soon: true },
];

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.soon) return false;
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

function pageMeta(pathname: string): { title: string; subtitle: string } {
  if (pathname.startsWith("/admin/pesanan")) {
    return {
      title: "Manajemen Pesanan",
      subtitle: "Pantau transaksi masuk, atur ongkos kirim, dan perbarui status pesanan",
    };
  }
  return {
    title: "Overview",
    subtitle: "Ringkasan performa toko dan aktivitas pesanan terbaru",
  };
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <div className="flex h-full flex-col border-r border-admin-line bg-admin-sidebar text-slate-700 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      {/* Brand header — tetap kontras di mode terang maupun gelap */}
      <div className="border-b border-admin-line px-5 py-5 dark:border-slate-800">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="block rounded-xl bg-slate-50/80 px-3 py-3 ring-1 ring-slate-200/70 transition-colors hover:bg-slate-100/80 dark:bg-white/95 dark:ring-white/20 dark:hover:bg-white"
        >
          <Image
            src="/images/logo-buah.png"
            alt="Seragam Buah Hati"
            width={1800}
            height={503}
            className="mx-auto h-8 w-auto"
            priority
          />
        </Link>
        <div className="mt-3 flex items-center justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-700 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" aria-hidden="true" />
            Admin Workspace
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav aria-label="Menu admin" className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5">
        <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
          Menu Utama
        </p>
        {NAV_ITEMS.map((item) => {
          const active = isItemActive(item, pathname);
          const Icon = item.icon;
          if (item.soon) {
            return (
              <span
                key={item.label}
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 dark:text-slate-500"
              >
                <Icon className="h-4.5 w-4.5 shrink-0 text-slate-400 dark:text-slate-600" />
                <span className="flex-1">{item.label}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  Segera
                </span>
              </span>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
                active
                  ? "bg-indigo-600 font-semibold text-white shadow-sm shadow-indigo-600/25 dark:bg-indigo-500 dark:shadow-indigo-500/25"
                  : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
              }`}
            >
              <Icon
                className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                  active
                    ? "text-white"
                    : "text-slate-400 group-hover:text-indigo-600 dark:text-slate-500 dark:group-hover:text-indigo-400"
                }`}
              />
              <span className="flex-1">{item.label}</span>
              {active && <span className="h-1.5 w-1.5 rounded-full bg-white/90" aria-hidden="true" />}
            </Link>
          );
        })}
      </nav>

      {/* Footer: user + actions */}
      <div className="border-t border-admin-line p-3.5 dark:border-slate-800">
        {user && (
          <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-xs font-bold text-white shadow-sm">
              {initials(user.name || user.email)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
            </div>
          </div>
        )}
        <div className="flex gap-2">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            <ExternalIcon className="h-3.5 w-3.5" /> Toko
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
          >
            <LogOutIcon className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminShellInner({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const { isDark, toggleTheme } = useAdminTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Guard: not logged in → send to login with return path.
  useEffect(() => {
    if (ready && !user) {
      router.replace("/login?next=/admin");
    }
  }, [ready, user, router]);

  // Close the mobile drawer on navigation. Render-time reset (pola React
  // "adjusting state when props change") — tanpa effect berantai.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setDrawerOpen(false);
  }

  const shellClass = `admin-shell min-h-screen bg-admin-bg text-slate-700 transition-colors dark:bg-slate-950 dark:text-slate-300 ${
    isDark ? "admin-dark" : ""
  }`;

  if (!ready || !user) {
    return (
      <div className={`${shellClass} flex items-center justify-center`}>
        <div className="flex items-center gap-3 rounded-2xl border border-admin-line bg-white px-5 py-3.5 shadow-sm dark:bg-slate-900">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-600 dark:bg-indigo-400" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Memeriksa sesi admin...
          </p>
        </div>
      </div>
    );
  }

  if (!user.isAdmin) {
    return (
      <div className={`${shellClass} flex items-center justify-center px-4`}>
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-500/30 dark:bg-slate-900">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Akses Ditolak</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Halaman ini hanya tersedia untuk akun dengan peran Admin. Anda masuk sebagai{" "}
            <span className="font-semibold text-slate-900 dark:text-slate-100">{user.email}</span>{" "}
            (Pelanggan).
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/akun"
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              Ke Halaman Akun
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const meta = pageMeta(pathname);

  return (
    <div className={shellClass}>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu admin">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 shadow-sm hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
            <SidebarContent pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-admin-line bg-white/85 px-4 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/90 md:px-8">
          <button
            type="button"
            aria-label="Buka menu admin"
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {meta.title}
              </h1>
              <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400 sm:inline-block">
                Toko Buah Hati
              </span>
            </div>
            <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 md:block">
              {meta.subtitle}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={isDark}
              aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
              title={isDark ? "Beralih ke mode terang" : "Beralih ke mode gelap"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
            >
              {isDark ? (
                <>
                  <SunIcon className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Mode Terang</span>
                </>
              ) : (
                <>
                  <MoonIcon className="h-4 w-4 text-indigo-600" />
                  <span className="hidden sm:inline">Mode Gelap</span>
                </>
              )}
            </button>
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300 sm:inline-flex"
            >
              <ExternalIcon className="h-3.5 w-3.5" /> Lihat Toko
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Admin dashboard shell: clean sidebar + sticky glass topbar + mobile drawer + theme toggle.
 * Also owns the route guard (session check, admin-only access).
 */
export default function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <AdminThemeProvider>
      <AdminShellInner>{children}</AdminShellInner>
    </AdminThemeProvider>
  );
}
