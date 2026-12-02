 /**
 * Thin client for the Django backend at http://localhost:8000.
 * Stores a Bearer token in localStorage and attaches it to every request.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";
const TOKEN_KEY = "buahhati.token.v1";

/* ── Token helpers ──────────────────────────────────────────────────── */

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

/* ── Types ──────────────────────────────────────────────────────────── */

export interface User {
  id: number;
  email: string;
  name: string;
  role: "customer" | "admin";
  isAdmin: boolean;
}

export interface OrderItemDTO {
  id: number;
  productSlug: string;
  name: string;
  color: string;
  size: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export type OrderStatus = "PENDING" | "CONFIRMED" | "PAID" | "REJECTED";

export interface OrderDTO {
  id: number;
  code: string;
  status: OrderStatus;
  statusLabel: string;
  nama: string;
  telepon: string;
  sekolah: string;
  alamat: string;
  catatan: string;
  subtotal: number;
  ongkir: number | null;
  total: number;
  paidAt: string | null;
  noteAdmin: string;
  createdAt: string;
  items: OrderItemDTO[];
}

export interface CreateOrderPayload {
  nama: string;
  telepon: string;
  sekolah?: string;
  alamat: string;
  catatan?: string;
  items: Array<{
    slug: string;
    name: string;
    color: string;
    size: string;
    qty: number;
    unit_price: number;
  }>;
}

/* ── Core fetch helper ──────────────────────────────────────────────── */

async function _request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(options?.headers as any) };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  // PDF responses are binary – return the Response directly so the caller can handle it.
  if (res.status === 204 || path.endsWith(".pdf")) return res as unknown as T;

  let body: any = {};
  try {
    body = await res.json();
  } catch {
    /* non-JSON response */
  }

  if (!res.ok) {
    const msg = typeof body?.error === "string" ? body.error : `Error ${res.status}`;
    throw new ApiError(msg, res.status);
  }
  return body as T;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}

/* ── Auth ───────────────────────────────────────────────────────────── */

export async function registerUser(name: string, email: string, password: string): Promise<{ user: User; token: string }> {
  const res = await _request<{ user: User; token: string }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
  setToken(res.token);
  return res;
}

export async function loginUser(email: string, password: string): Promise<{ user: User; token: string }> {
  const res = await _request<{ user: User; token: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(res.token);
  return res;
}

export async function logout(): Promise<void> {
  try {
    await _request("/api/auth/logout", { method: "POST" });
  } catch {
    /* ignore */
  }
  clearToken();
}

/** Validate the stored token and fetch current user. Returns null if unauthenticated. */
export async function fetchMe(): Promise<User | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await _request<{ user: User }>("/api/auth/me");
    return res.user;
  } catch {
    clearToken();
    return null;
  }
}

/* ── Orders (customer) ──────────────────────────────────────────────── */

export async function createOrder(payload: CreateOrderPayload): Promise<OrderDTO> {
  const res = await _request<{ order: OrderDTO }>("/api/orders/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.order;
}

export async function myOrders(): Promise<OrderDTO[]> {
  const res = await _request<{ orders: OrderDTO[] }>("/api/orders/me");
  return res.orders;
}

export async function orderDetail(code: string): Promise<OrderDTO> {
  const res = await _request<{ order: OrderDTO }>(`/api/orders/${code}`);
  return res.order;
}

/* ── Orders (admin) ─────────────────────────────────────────────────── */

export async function adminOrders(): Promise<OrderDTO[]> {
  const res = await _request<{ orders: OrderDTO[] }>("/api/orders/admin/");
  return res.orders;
}

export async function updateOrderAdmin(
  orderId: number,
  payload: { status?: string; ongkir?: number | null; note_admin?: string },
): Promise<OrderDTO> {
  const res = await _request<{ order: OrderDTO }>(`/api/orders/admin/${orderId}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.order;
}

/* ── Invoice PDF (uses ?token= so it works as a plain browser link) ── */

export function invoiceUrl(code: string): string {
  const token = getToken() ?? "";
  return `${API_BASE}/api/orders/${encodeURIComponent(code)}/invoice.pdf?token=${encodeURIComponent(token)}`;
}
