import type { NextRequest } from "next/server";

const BACKEND_URL = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

const HOP_BY_HOP = new Set([
  "host",
  "connection",
  "content-length",
  "transfer-encoding",
  "accept-encoding",
  "keep-alive",
  "upgrade",
  "expect",
]);

async function proxy(request: NextRequest): Promise<Response> {
  const targetUrl = `${BACKEND_URL}${request.nextUrl.pathname}${request.nextUrl.search}`;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const upstream = await fetch(targetUrl, {
    method: request.method,
    headers,
    body,
    redirect: "manual",
  });

  const resHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (
      lower !== "content-encoding" &&
      lower !== "transfer-encoding" &&
      lower !== "connection" &&
      lower !== "set-cookie"
    ) {
      resHeaders.set(key, value);
    }
  });

  // Preserve every Set-Cookie header (e.g. sessionid + csrftoken sent together).
  // When running frontend locally over plain http:// against an HTTPS backend,
  // drop the Secure attribute so every browser stores session & CSRF cookies.
  const isLocalHttp = request.nextUrl.protocol === "http:";
  const normalizeCookie = (cookie: string) =>
    isLocalHttp ? cookie.replace(/;\s*Secure\b/gi, "") : cookie;

  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    for (const cookie of setCookies) {
      resHeaders.append("set-cookie", normalizeCookie(cookie));
    }
  } else {
    const singleCookie = upstream.headers.get("set-cookie");
    if (singleCookie) resHeaders.append("set-cookie", normalizeCookie(singleCookie));
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: resHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
