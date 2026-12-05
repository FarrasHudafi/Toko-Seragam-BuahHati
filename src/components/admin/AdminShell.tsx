"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  CloseIcon,
  ExternalIcon,
  GridIcon,
  ListIcon,
  LogOutIcon,
  MenuIcon,
  SettingsIcon,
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

function pageTitle(pathname: string): string {
  if (pathname.startsWith("/admin/pesanan")) return "Manajemen Pesanan";
  return "Overview";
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
    <div className="flex h-full flex-col bg-ink text-white">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-brand font-display text-lg font-black text-ink">
          SB
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-base font-black leading-tight text-white">
            Seragam Buah Hati
          </p>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand">
            Admin Panel
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav aria-label="Menu admin" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
          Menu
        </p>
        {NAV_ITEMS.map((item) => {
          const active = isItemActive(item, pathname);
          const Icon = item.icon;
          if (item.soon) {
            return (
              <span
                key={item.label}
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-500"
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-300">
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
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-brand font-bold text-ink"
                  : "text-neutral-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span className="flex-1">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer: user + actions */}
      <div className="border-t border-white/10 p-3">
        {user && (
          <div className="mb-2 flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-black text-ink">
              {initials(user.name || user.email)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-neutral-400">{user.email}</p>
            </div>
          </div>
        )}
        <div className="flex gap-2">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-neutral-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <ExternalIcon className="h-3.5 w-3.5" /> Toko
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-neutral-300 transition-colors hover:bg-rose-600 hover:text-white"
          >
            <LogOutIcon className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Admin dashboard shell: dark sidebar + sticky topbar + mobile drawer.
 * Also owns the route guard (session check, admin-only access).
 */
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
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

  if (!ready || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-soft">
        <p className="text-sm text-muted">Memeriksa sesi admin...</p>
      </div>
    );
  }

  if (!user.isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-soft px-4">
        <div className="w-full max-w-md border border-rose-200 bg-white p-8 text-center shadow-sm">
          <h1 className="font-display text-2xl font-black text-ink">Akses Ditolak</h1>
          <p className="mt-3 text-sm leading-relaxed text-body">
            Halaman ini hanya tersedia untuk akun dengan peran Admin. Anda masuk sebagai{" "}
            <span className="font-bold text-ink">{user.email}</span> (Pelanggan).
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/akun"
              className="bg-ink px-6 py-3 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-neutral-800"
            >
              Ke Halaman Akun
            </Link>
            <Link
              href="/"
              className="border border-neutral-300 bg-white px-6 py-3 text-xs font-bold uppercase tracking-wide text-ink transition-colors hover:bg-soft"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-soft">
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
            className="absolute inset-0 bg-black/50"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-4 z-10 border border-white/20 p-1.5 text-white hover:bg-white/10"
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
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-neutral-200 bg-white/95 px-4 backdrop-blur md:px-8">
          <button
            type="button"
            aria-label="Buka menu admin"
            onClick={() => setDrawerOpen(true)}
            className="border border-neutral-300 p-2 text-ink transition-colors hover:bg-soft lg:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <h1 className="truncate text-base font-bold text-ink md:text-lg">
            {pageTitle(pathname)}
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-[11px] font-bold uppercase tracking-wide text-ink transition-colors hover:border-ink hover:bg-soft sm:inline-flex"
            >
              <ExternalIcon className="h-3.5 w-3.5" /> Lihat Toko
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}