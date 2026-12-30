"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, fetchAuthConfig, type User } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    ux_mode?: "popup" | "redirect";
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      logo_alignment?: "left" | "center";
      width?: number;
      locale?: string;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdApi;
      };
    };
  }
}

let gsiScriptPromise: Promise<void> | null = null;

function loadGsiScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google script")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiScriptPromise = null;
      reject(new Error("Failed to load Google script"));
    };
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

const ENV_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim();

export default function GoogleSignInButton({
  mode = "signin",
  onSuccess,
  onError,
}: {
  mode?: "signin" | "signup";
  onSuccess: (user: User) => void;
  onError: (message: string) => void;
}) {
  const { loginWithGoogle } = useAuth();
  const { isDark, lang, tr } = usePreferences();

  const [clientId, setClientId] = useState(ENV_CLIENT_ID);
  const [busy, setBusy] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);

  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const trRef = useRef(tr);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
    trRef.current = tr;
  }, [onSuccess, onError, tr]);

  // Fallback: pull GOOGLE_CLIENT_ID from backend /api/auth/config if frontend env not set.
  useEffect(() => {
    if (ENV_CLIENT_ID) return;
    let cancelled = false;
    fetchAuthConfig().then((cfg) => {
      if (!cancelled && cfg.googleClientId) {
        setClientId(cfg.googleClientId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load Google Identity Services script once we have a Client ID.
  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGsiScript()
      .then(() => {
        if (!cancelled) setScriptReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          onErrorRef.current(
            trRef.current(
              "Gagal memuat tombol Google. Periksa koneksi internet Anda.",
              "Failed to load Google Sign-In. Please check your connection.",
            ),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  // Initialize & render the official Google button whenever theme/lang/width changes.
  useEffect(() => {
    if (!clientId || !scriptReady) return;
    const gsi = window.google?.accounts?.id;
    const btnEl = buttonRef.current;
    const wrapEl = containerRef.current;
    if (!gsi || !btnEl || !wrapEl) return;

    let lastWidth = 0;

    const render = (force = false) => {
      const measured = Math.floor(wrapEl.getBoundingClientRect().width);
      // Google GIS official button supports up to 400px width; our auth form column is <= 388px so it sits flush 100%.
      const width = Math.max(240, Math.min(400, measured || 360));
      if (!force && Math.abs(width - lastWidth) < 2) return;
      lastWidth = width;

      gsi.initialize({
        client_id: clientId,
        ux_mode: "popup",
        auto_select: false,
        callback: async (response: GoogleCredentialResponse) => {
          const cred = response.credential;
          if (!cred) {
            onErrorRef.current(
              trRef.current("Login Google dibatalkan.", "Google sign-in was cancelled."),
            );
            return;
          }
          setBusy(true);
          try {
            const signedInUser = await loginWithGoogle(cred);
            onSuccessRef.current(signedInUser);
          } catch (err) {
            onErrorRef.current(
              err instanceof ApiError
                ? err.message
                : trRef.current(
                    "Gagal masuk dengan Google. Silakan coba lagi.",
                    "Failed to sign in with Google. Please try again.",
                  ),
            );
          } finally {
            setBusy(false);
          }
        },
      });

      btnEl.innerHTML = "";
      gsi.renderButton(btnEl, {
        type: "standard",
        theme: isDark ? "filled_black" : "outline",
        size: "large",
        text: mode === "signup" ? "signup_with" : "signin_with",
        shape: "pill",
        logo_alignment: "center",
        width,
        locale: lang === "en" ? "en" : "id",
      });
    };

    render(true);

    const ro = new ResizeObserver(() => render(false));
    ro.observe(wrapEl);
    return () => {
      ro.disconnect();
    };
  }, [clientId, scriptReady, isDark, lang, mode, loginWithGoogle]);

  if (!clientId) return null;

  return (
    <div ref={containerRef} className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-neutral-200" aria-hidden="true" />
        <span className="whitespace-nowrap">
          {mode === "signup"
            ? tr("atau daftar dengan", "or register with")
            : tr("atau masuk dengan", "or continue with")}
        </span>
        <span className="h-px flex-1 bg-neutral-200" aria-hidden="true" />
      </div>

      <div className="relative flex min-h-[44px] w-full items-center justify-center">
        {!scriptReady && (
          <div
            aria-hidden="true"
            className="h-[44px] w-full animate-pulse rounded-full border border-neutral-200 bg-neutral-50"
          />
        )}
        <div
          ref={buttonRef}
          className={`flex w-full justify-center ${
            !scriptReady ? "hidden" : ""
          } ${busy ? "pointer-events-none opacity-45" : ""}`}
        />
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-full bg-white/90 text-xs font-medium text-ink">
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
            />
            <span>{tr("Memverifikasi akun Google...", "Verifying Google account...")}</span>
          </div>
        )}
      </div>
    </div>
  );
}
