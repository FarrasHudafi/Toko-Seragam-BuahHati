"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "@/lib/api";
import type { User } from "@/lib/api";

interface AuthValue {
  ready: boolean; // true once initial session validation completes
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  loginWithGoogle: (credential: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<api.RegisterResult>;
  verifyEmail: (email: string, code: string) => Promise<User>;
  updateProfile: (name: string) => Promise<User>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Validate session cookie on mount (client-side only).
  useEffect(() => {
    let cancelled = false;
    api.fetchMe().then((u) => {
      if (!cancelled) {
        setUser(u);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const res = await api.loginUser(email.trim(), password);
    setUser(res.user);
    return res.user;
  }, []);

  const loginWithGoogle = useCallback(async (credential: string): Promise<User> => {
    const res = await api.loginWithGoogle(credential);
    setUser(res.user);
    return res.user;
  }, []);

  // No auto-login after register: starting a session here would reveal whether
  // the e-mail was already registered (enumeration side channel via Set-Cookie).
  const register = useCallback(
    async (name: string, email: string, password: string): Promise<api.RegisterResult> => {
      return api.registerUser(name.trim(), email.trim().toLowerCase(), password);
    },
    [],
  );

  const verifyEmail = useCallback(async (email: string, code: string): Promise<User> => {
    const res = await api.verifyEmailOtp(email.trim().toLowerCase(), code);
    setUser(res.user);
    return res.user;
  }, []);

  const updateProfile = useCallback(async (name: string): Promise<User> => {
    const updated = await api.updateMe(name.trim());
    setUser(updated);
    return updated;
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  return (
    <Ctx.Provider
      value={{ ready, user, login, loginWithGoogle, register, verifyEmail, updateProfile, logout }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
