"use client";

import { usePreferences, type ShopTheme } from "@/context/PreferencesContext";

export type AdminTheme = ShopTheme;

/**
 * Admin theme now shares the same persistent light/dark preference as the storefront
 * (`tbh_shop_theme` via PreferencesContext), keeping /admin and the shop in sync.
 */
export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function useAdminTheme() {
  const { theme, isDark, setTheme, toggleTheme } = usePreferences();
  return { theme, isDark, setTheme, toggleTheme };
}
