/**
 * Thin client for the Django backend.
 * Uses HttpOnly session cookies plus Django's X-CSRFToken header.
 */

import type { Category, Product } from "@/data/catalog";

// Empty base = same-origin /api/* URLs, which our catch-all route handler
// (src/app/api/[...path]/route.ts) forwards to the Django backend. This works
// from any machine, e.g. when the app is shared over ngrok — unlike a
// hardcoded http://localhost:8000, which would hit each visitor's own computer.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

/* ── CSRF helpers ───────────────────────────────────────────────────── */

function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  for (const part of document.cookie.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (name === "csrftoken") {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

async function ensureCsrfToken(): Promise<string | null> {
  const existing = getCsrfToken();
  if (existing) return existing;
  try {
    await fetch(`${API_BASE}/api/auth/csrf`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    /* ignore; caller handles network failures */
  }
  return getCsrfToken();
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
  updatedAt?: string;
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

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS", "TRACE"]);

async function _request<T>(path: string, options?: RequestInit): Promise<T> {
  const method = (options?.method ?? "GET").toUpperCase();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };

  if (!SAFE_METHODS.has(method)) {
    const csrfToken = await ensureCsrfToken();
    if (csrfToken) {
      headers["X-CSRFToken"] = csrfToken;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  // PDF responses are binary – return the Response directly so the caller can handle it.
  if (res.status === 204 || path.endsWith(".pdf")) return res as unknown as T;

  let body: { error?: unknown } = {};
  try {
    body = (await res.json()) as { error?: unknown };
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

/** Anti-enumeration: the server returns the same generic message whether or not
 * the e-mail was already registered, and never starts a session. */
export async function registerUser(name: string, email: string, password: string): Promise<{ message: string }> {
  return _request<{ message: string }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export async function loginUser(email: string, password: string): Promise<{ user: User }> {
  return _request<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logout(): Promise<void> {
  try {
    await _request("/api/auth/logout", { method: "POST" });
  } catch {
    /* ignore */
  }
}

/** Validate the active session cookie and fetch current user. Returns null if unauthenticated. */
export async function fetchMe(): Promise<User | null> {
  try {
    const res = await _request<{ user: User }>("/api/auth/me");
    return res.user;
  } catch {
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

/* ── Invoice PDF (authenticated automatically via HttpOnly session cookie) ── */

export function invoiceUrl(code: string): string {
  return `${API_BASE}/api/orders/${encodeURIComponent(code)}/invoice.pdf`;
}

/* ── Catalog (public storefront data) ───────────────────────────────── */

export async function fetchCategories(): Promise<Category[]> {
  const res = await _request<{ categories: Category[] }>("/api/categories/");
  return res.categories;
}

export async function fetchProducts(): Promise<Product[]> {
  const res = await _request<{ products: Product[] }>("/api/products/");
  return res.products;
}

/** Both catalog lists in one round-trip pair (parallel requests). */
export async function fetchCatalog(): Promise<{ categories: Category[]; products: Product[] }> {
  const [categories, products] = await Promise.all([fetchCategories(), fetchProducts()]);
  return { categories, products };
}

/* ── Catalog management (admin only) ────────────────────────────────── */

export interface AdminImageDTO {
  id: number;
  colorName: string;
  url: string;
  order: number;
}

export interface AdminProductDTO extends Product {
  id: number;
  imageList: AdminImageDTO[];
}

/** Field payload accepted by the admin create/update endpoints (camelCase). */
export interface ProductPayload {
  slug?: string;
  name?: string;
  categoryId?: string;
  type?: string;
  gender?: string;
  price?: number;
  compareAt?: number | null;
  badge?: string | null;
  material?: string;
  details?: string[];
  order?: number;
  accent?: string | null;
  sizes?: string[];
  soldOut?: string[];
  colors?: Array<{ name: string; hex: string }>;
}

export async function adminListProducts(): Promise<AdminProductDTO[]> {
  const res = await _request<{ products: AdminProductDTO[] }>("/api/admin/products/");
  return res.products;
}

export async function adminCreateProduct(payload: ProductPayload): Promise<AdminProductDTO> {
  const res = await _request<{ product: AdminProductDTO }>("/api/admin/products/create/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.product;
}

export async function adminUpdateProduct(id: number, payload: ProductPayload): Promise<AdminProductDTO> {
  const res = await _request<{ product: AdminProductDTO }>(`/api/admin/products/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.product;
}

export async function adminDeleteProduct(id: number): Promise<void> {
  await _request(`/api/admin/products/${id}/delete/`, { method: "DELETE" });
}

/**
 * Multipart upload. Unlike `_request`, we must NOT set a JSON Content-Type —
 * the browser generates the multipart boundary itself.
 */
async function _upload<T>(path: string, form: FormData): Promise<T> {
  const headers: Record<string, string> = {};
  const csrfToken = await ensureCsrfToken();
  if (csrfToken) headers["X-CSRFToken"] = csrfToken;

  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    body: form,
    headers,
    credentials: "include",
  });

  let body: { error?: unknown } = {};
  try {
    body = (await res.json()) as { error?: unknown };
  } catch {
    /* non-JSON response */
  }
  if (!res.ok) {
    const msg = typeof body?.error === "string" ? body.error : `Error ${res.status}`;
    throw new ApiError(msg, res.status);
  }
  return body as T;
}

export async function adminUploadImage(
  productId: number,
  file: File,
  colorName: string,
  order?: number,
): Promise<AdminImageDTO> {
  const form = new FormData();
  form.append("image", file);
  form.append("colorName", colorName);
  if (order !== undefined) form.append("order", String(order));
  const res = await _upload<{ image: AdminImageDTO }>(`/api/admin/products/${productId}/images/`, form);
  return res.image;
}

export async function adminUpdateImage(
  imageId: number,
  patch: { colorName?: string; order?: number },
): Promise<AdminImageDTO> {
  const res = await _request<{ image: AdminImageDTO }>(`/api/admin/images/${imageId}/`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return res.image;
}

export async function adminDeleteImage(imageId: number): Promise<void> {
  await _request(`/api/admin/images/${imageId}/delete/`, { method: "DELETE" });
}
