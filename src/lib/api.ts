/**
 * Thin client for the Django backend.
 * Uses HttpOnly session cookies plus Django's X-CSRFToken header.
 */

import type { Category, Product } from "@/data/catalog";
import { normalizeProductImages, resolveCatalogImageUrl } from "./catalogImages";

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
  emailVerified?: boolean;
}

export interface RegisterResult {
  message: string;
  requiresVerification?: boolean;
  email?: string;
  expiresInMinutes?: number;
  cooldownSeconds?: number;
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
  userId?: number;
  userEmail?: string;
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
  saveAddress?: boolean;
  addressLabel?: string;
  setDefaultAddress?: boolean;
  items: Array<{
    slug: string;
    name: string;
    color: string;
    size: string;
    qty: number;
    unit_price: number;
  }>;
}

export interface ShippingAddressDTO {
  id: number;
  label: string;
  nama: string;
  telepon: string;
  sekolah: string;
  alamat: string;
  isDefault: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface FallbackShippingDTO {
  nama: string;
  telepon: string;
  sekolah: string;
  alamat: string;
}

export interface ShippingAddressPayload {
  label?: string;
  nama: string;
  telepon: string;
  sekolah?: string;
  alamat: string;
  isDefault?: boolean;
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

  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    /* non-JSON response */
  }

  if (!res.ok) {
    const msg = typeof body?.error === "string" ? body.error : `Error ${res.status}`;
    const code = typeof body?.code === "string" ? body.code : undefined;
    throw new ApiError(msg, res.status, code, body);
  }
  return body as T;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public data?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* ── Auth ───────────────────────────────────────────────────────────── */

/** Anti-enumeration: the server returns the same generic message whether or not
 * the e-mail was already registered, and never starts a session. */
export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<RegisterResult> {
  return _request<RegisterResult>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export async function verifyEmailOtp(
  email: string,
  code: string,
): Promise<{ user: User; message: string }> {
  return _request<{ user: User; message: string }>("/api/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
}

export async function resendVerificationOtp(
  email: string,
): Promise<{ ok: boolean; cooldownSeconds?: number; message: string }> {
  return _request<{ ok: boolean; cooldownSeconds?: number; message: string }>(
    "/api/auth/resend-verification",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
  );
}

export async function loginUser(email: string, password: string): Promise<{ user: User }> {
  return _request<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchAuthConfig(): Promise<{
  googleClientId: string;
  emailVerificationRequired?: boolean;
}> {
  try {
    return await _request<{ googleClientId: string; emailVerificationRequired?: boolean }>(
      "/api/auth/config",
    );
  } catch {
    return { googleClientId: "" };
  }
}

export async function loginWithGoogle(credential: string): Promise<{ user: User }> {
  return _request<{ user: User }>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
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

export async function updateMe(name: string): Promise<User> {
  const res = await _request<{ user: User }>("/api/auth/me", {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
  return res.user;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ message: string }> {
  return _request<{ message: string }>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

/* ── Saved shipping addresses (customer) ────────────────────────────── */

export async function listShippingAddresses(): Promise<{
  addresses: ShippingAddressDTO[];
  fallbackFromOrder: FallbackShippingDTO | null;
}> {
  return _request<{
    addresses: ShippingAddressDTO[];
    fallbackFromOrder: FallbackShippingDTO | null;
  }>("/api/auth/addresses/");
}

export async function createShippingAddress(
  payload: ShippingAddressPayload,
): Promise<{ address: ShippingAddressDTO; addresses: ShippingAddressDTO[] }> {
  return _request<{ address: ShippingAddressDTO; addresses: ShippingAddressDTO[] }>(
    "/api/auth/addresses/",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function updateShippingAddress(
  addressId: number,
  payload: Partial<ShippingAddressPayload>,
): Promise<{ address: ShippingAddressDTO; addresses: ShippingAddressDTO[] }> {
  return _request<{ address: ShippingAddressDTO; addresses: ShippingAddressDTO[] }>(
    `/api/auth/addresses/${addressId}/`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteShippingAddress(
  addressId: number,
): Promise<{ ok: boolean; addresses: ShippingAddressDTO[] }> {
  return _request<{ ok: boolean; addresses: ShippingAddressDTO[] }>(
    `/api/auth/addresses/${addressId}/`,
    {
      method: "DELETE",
    },
  );
}

/* ── Admin customers ────────────────────────────────────────────────── */

export interface CustomerOrderSummaryDTO {
  id: number;
  code: string;
  status: OrderStatus;
  statusLabel: string;
  total: number;
  ongkir: number | null;
  createdAt: string;
  itemCount: number;
}

export interface AdminCustomerDTO {
  id: number;
  email: string;
  name: string;
  role: "customer" | "admin";
  isAdmin: boolean;
  isActive: boolean;
  dateJoined: string | null;
  lastLogin: string | null;
  orderCount: number;
  paidCount: number;
  pendingCount: number;
  confirmedCount: number;
  rejectedCount: number;
  totalSpent: number;
  totalPcs: number;
  lastOrderAt: string | null;
  latestPhone: string;
  latestSchool: string;
  latestAddress: string;
  recentOrders: CustomerOrderSummaryDTO[];
}

export async function adminListCustomers(): Promise<AdminCustomerDTO[]> {
  const res = await _request<{ customers: AdminCustomerDTO[] }>("/api/auth/admin/customers/");
  return res.customers;
}

export async function adminUpdateCustomer(
  userId: number,
  patch: { name?: string; isActive?: boolean; role?: "customer" | "admin" },
): Promise<AdminCustomerDTO> {
  const res = await _request<{ customer: AdminCustomerDTO }>(
    `/api/auth/admin/customers/${userId}/`,
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );
  return res.customer;
}

/* ── Store settings ─────────────────────────────────────────────────── */

export interface StoreSettingsDTO {
  name: string;
  tagline: string;
  whatsapp: string;
  whatsappDisplay: string;
  email: string;
  address: string;
  hours: string;
  freeShippingMinQty: number;
  bankInfo: string;
  socials: {
    instagram: string;
    facebook: string;
    tiktok: string;
  };
  updatedAt: string | null;
}

export interface StoreSettingsPatch {
  name?: string;
  tagline?: string;
  whatsapp?: string;
  whatsappDisplay?: string;
  email?: string;
  address?: string;
  hours?: string;
  freeShippingMinQty?: number;
  bankInfo?: string;
  socials?: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
  };
}

export async function fetchStoreSettings(): Promise<StoreSettingsDTO> {
  const res = await _request<{ settings: StoreSettingsDTO }>("/api/auth/store-settings");
  return res.settings;
}

export async function adminGetStoreSettings(): Promise<StoreSettingsDTO> {
  const res = await _request<{ settings: StoreSettingsDTO }>("/api/auth/admin/store-settings/");
  return res.settings;
}

export async function adminUpdateStoreSettings(
  patch: StoreSettingsPatch,
): Promise<StoreSettingsDTO> {
  const res = await _request<{ settings: StoreSettingsDTO }>("/api/auth/admin/store-settings/", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return res.settings;
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await _request<{ status?: string }>("/api/health");
    return res.status === "ok";
  } catch {
    return false;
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
  return res.products.map(normalizeProductImages);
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
  return res.products.map((p) => ({
    ...normalizeProductImages(p),
    imageList: p.imageList.map((img) => ({
      ...img,
      url: resolveCatalogImageUrl(p.slug, img.url),
    })),
  }));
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
