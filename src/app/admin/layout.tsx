import AdminShell from "@/components/admin/AdminShell";

/**
 * Admin segment layout: dedicated dashboard shell (sidebar + topbar).
 * The route guard (session + admin-only) lives inside AdminShell.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}