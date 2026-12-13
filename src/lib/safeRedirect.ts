/**
 * Open-redirect guard for `?next=` values.
 *
 * Returns a redirect target that is guaranteed to stay on the current origin.
 * Absolute/cross-origin URLs and protocol-relative paths fall back to
 * `fallback`, so a crafted link like `/login?next=https://evil.example`
 * can never be used to phish a freshly logged-in user.
 */
export function safeRedirectTarget(raw: string | null | undefined, fallback = "/akun"): string {
  if (!raw) return fallback;
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return fallback;
    const target = url.pathname + url.search + url.hash;
    // A same-origin URL can still normalize to a protocol-relative path
    // (e.g. "/\evil.com" -> "//evil.com"); never hand those to location.
    if (target.startsWith("//") || target.startsWith("/\\")) return fallback;
    return target;
  } catch {
    return fallback;
  }
}