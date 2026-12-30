"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, resendVerificationOtp, type User } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import { ArrowRightIcon, CheckCircleIcon, MailIcon } from "@/components/Icons";

const DIGIT_COUNT = 6;

export default function EmailOtpForm({
  email,
  initialCooldown = 60,
  expiresInMinutes = 15,
  onVerified,
  onBack,
  backLabel,
}: {
  email: string;
  initialCooldown?: number;
  expiresInMinutes?: number;
  onVerified: (user: User) => void;
  onBack: () => void;
  backLabel?: string;
}) {
  const { verifyEmail } = useAuth();
  const { tr } = usePreferences();

  const [digits, setDigits] = useState<string[]>(() => Array(DIGIT_COUNT).fill(""));
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(Math.max(0, Math.floor(initialCooldown)));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const submittingRef = useRef(false);

  // Focus first box on mount.
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Countdown timer for resend cooldown.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const submitCode = useCallback(
    async (code: string) => {
      if (submittingRef.current || code.length !== DIGIT_COUNT) return;
      submittingRef.current = true;
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const verifiedUser = await verifyEmail(email, code);
        onVerified(verifiedUser);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : tr(
                "Gagal memverifikasi kode. Silakan coba lagi.",
                "Failed to verify code. Please try again.",
              ),
        );
        // Clear focus back to last box so user can quickly re-enter.
        inputRefs.current[DIGIT_COUNT - 1]?.focus();
      } finally {
        setBusy(false);
        submittingRef.current = false;
      }
    },
    [email, onVerified, tr, verifyEmail],
  );

  function fillFromIndex(startIndex: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[startIndex] = "";
        return next;
      });
      return;
    }

    const next = [...digits];
    // If the user pasted a full 6-digit code into any box, fill from box 0.
    const origin = cleaned.length >= DIGIT_COUNT ? 0 : startIndex;
    let lastFilled = origin;
    for (let i = 0; i < cleaned.length && origin + i < DIGIT_COUNT; i++) {
      next[origin + i] = cleaned[i];
      lastFilled = origin + i;
    }
    setDigits(next);
    setError(null);

    if (lastFilled + 1 < DIGIT_COUNT) {
      inputRefs.current[lastFilled + 1]?.focus();
    } else {
      inputRefs.current[DIGIT_COUNT - 1]?.focus();
    }

    const joined = next.join("");
    if (joined.length === DIGIT_COUNT) {
      void submitCode(joined);
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (digits[index]) {
        e.preventDefault();
        const next = [...digits];
        next[index] = "";
        setDigits(next);
      } else if (index > 0) {
        e.preventDefault();
        const next = [...digits];
        next[index - 1] = "";
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
      return;
    }
    if (e.key === "ArrowRight" && index < DIGIT_COUNT - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const res = await resendVerificationOtp(email);
      setCooldown(res.cooldownSeconds ?? 60);
      setDigits(Array(DIGIT_COUNT).fill(""));
      setNotice(
        tr(
          "Kode verifikasi baru telah dikirim. Periksa kotak masuk Anda.",
          "A new verification code has been sent. Check your inbox.",
        ),
      );
      inputRefs.current[0]?.focus();
    } catch (err) {
      if (err instanceof ApiError) {
        const retryAfter = Number(err.data?.retryAfter);
        if (Number.isFinite(retryAfter) && retryAfter > 0) {
          setCooldown(Math.ceil(retryAfter));
        }
        setError(err.message);
      } else {
        setError(
          tr("Gagal mengirim ulang kode. Coba lagi sebentar.", "Failed to resend code. Try again shortly."),
        );
      }
    } finally {
      setResending(false);
    }
  }

  const fullCode = digits.join("");
  const isComplete = fullCode.length === DIGIT_COUNT;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-200/90 bg-[#faf9f6] px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/20 text-ink"
          >
            <MailIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-muted">{tr("Kode dikirim ke", "Code sent to")}</p>
            <p className="truncate text-sm font-semibold text-ink">{email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 text-xs font-medium text-muted underline decoration-neutral-300 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
        >
          {backLabel ?? tr("Ubah", "Change")}
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitCode(fullCode);
        }}
        className="space-y-5"
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>{tr("Kode verifikasi 6 digit", "6-digit verification code")}</span>
            <span>{tr(`Berlaku ${expiresInMinutes} menit`, `Expires in ${expiresInMinutes} min`)}</span>
          </div>

          <div
            role="group"
            aria-label={tr("Masukkan kode verifikasi 6 digit", "Enter 6-digit verification code")}
            className="grid grid-cols-6 gap-2 sm:gap-2.5"
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                aria-label={tr(`Digit ke-${index + 1} dari 6`, `Digit ${index + 1} of 6`)}
                value={digit}
                disabled={busy}
                onChange={(e) => fillFromIndex(index, e.target.value)}
                onPaste={(e) => {
                  e.preventDefault();
                  fillFromIndex(index, e.clipboardData.getData("text"));
                }}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onFocus={(e) => e.currentTarget.select()}
                className="auth-surface-field h-[52px] w-full rounded-xl border border-neutral-200 bg-[#faf9f6] text-center text-xl font-bold tabular-nums text-ink transition-colors focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10 disabled:opacity-55 sm:h-14"
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!isComplete || busy}
          className="hp-btn-primary group flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white transition-all disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current"
              />
              <span>{tr("Memverifikasi...", "Verifying...")}</span>
            </>
          ) : (
            <>
              <span>{tr("Verifikasi & masuk", "Verify & sign in")}</span>
              <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>

      <div className="space-y-2 border-t border-neutral-200/80 pt-4 text-center">
        <div className="text-sm text-muted">
          {tr("Belum menerima kode?", "Didn't receive the code?")}{" "}
          {cooldown > 0 ? (
            <span className="font-medium tabular-nums text-ink">
              {tr(`Kirim ulang (${cooldown} dtk)`, `Resend (${cooldown}s)`)}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void handleResend()}
              disabled={resending}
              className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 transition-colors hover:decoration-ink disabled:opacity-50"
            >
              {resending ? tr("Mengirim...", "Sending...") : tr("Kirim ulang kode", "Resend code")}
            </button>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted">
          {tr(
            "Periksa juga folder Spam atau Promosi di email Anda.",
            "Also check your Spam or Promotions folder.",
          )}
        </p>
      </div>
    </div>
  );
}
