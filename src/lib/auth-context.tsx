"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase, fetchQuotaStatus, QUOTA_UNLIMITED_SENTINEL } from "@/lib/supabase";
import type { QuotaStatus } from "@/lib/supabase";
import { setSharedSessionCookie, clearSharedSessionCookie } from "@/lib/session";
import type { User, Session } from "@supabase/supabase-js";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  tokens: number;
  avatar_url?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  tokens: number;
  // Kuota langganan (sumber tunggal: gateway GET /api/quota/status via proxy
  // /api/quota). `tokens` di atas adalah sisa kuota finite; untuk Pro
  // (remaining null) memakai QUOTA_UNLIMITED_SENTINEL — tampilan WAJIB
  // mengecek plan === 'pro' dulu dan menampilkan "Tanpa batas".
  quota: QuotaStatus | null;
  plan: string;
  canAfford: (cost: number) => boolean;
  refreshQuota: () => Promise<void>;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: (redirectTo?: string) => Promise<{ error: any }>;
  signInWithEmailOtp: (email: string, customRedirect?: string) => Promise<{ error: any; message?: string }>;
  verifyEmailOtp: (email: string, token: string) => Promise<{ error: any; message?: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ data: any; error: any; message?: string }>;
  signOut: () => Promise<void>;
  setTokens: React.Dispatch<React.SetStateAction<number>>;
  refreshTokens: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  // Default guest state: { tokens: 0, isLoggedIn: false }
  const [tokens, setTokens] = useState<number>(0); // Pengguna belum login WAJIB 0 token
  // Kuota langganan dari gateway. null = belum/tidak diketahui (fail-closed).
  const [quota, setQuota] = useState<QuotaStatus | null>(null);
  const [plan, setPlan] = useState<string>('free');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  const syncUserProfile = useCallback(async (sbUser: User) => {
    try {
      const email = sbUser.email || "";
      const name = sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || email.split("@")[0] || "Pengguna BikinKilat";
      const avatar_url = sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture;

      // Sync with centralized wallet/users table.
      // Fase 0: kirim JWT agar /api/wallet bisa memverifikasi identitas.
      // Tanpa header ini wallet mengembalikan isLoggedIn: false.
      // Panggilan ini dipertahankan karena membuat baris `users` bila belum
      // ada (prasyarat RPC consume_quota). Angka `tokens` dari wallet TIDAK
      // dipakai: users.tokens SELALU 0 di v3.0.0 (INITIAL_TOKENS 0).
      const {
        data: { session },
      } = await supabase.auth.getSession();
      await fetch(
        `/api/wallet?userId=${sbUser.id}&email=${encodeURIComponent(email)}&name=${encodeURIComponent(name)}`,
        session?.access_token
          ? { headers: { Authorization: `Bearer ${session.access_token}` } }
          : undefined,
      ).catch(() => null);

      // Sumber kuota TUNGGAL: gateway GET /api/quota/status (via proxy).
      // Fail-closed: kuota tidak diketahui = 0, bukan angka palsu.
      const quotaStatus = await fetchQuotaStatus();
      if (quotaStatus.ok) {
        const remaining =
          quotaStatus.remaining === null || quotaStatus.remaining === undefined
            ? QUOTA_UNLIMITED_SENTINEL
            : quotaStatus.remaining;
        setQuota(quotaStatus);
        setPlan(quotaStatus.plan || 'free');
        setTokens(remaining);
        setProfile({
          id: sbUser.id,
          email,
          name,
          tokens: remaining,
          avatar_url,
        });
        setSharedSessionCookie(sbUser.id, remaining);
      } else {
        setQuota(null);
        setPlan('free');
        setTokens(0);
        setProfile({
          id: sbUser.id,
          email,
          name,
          tokens: 0,
          avatar_url,
        });
        setSharedSessionCookie(sbUser.id, 0);
      }
    } catch (err) {
      console.warn("Error syncing user profile:", err);
      // Fallback fail-closed: kuota tidak diketahui = 0 (bukan 5).
      setQuota(null);
      setPlan('free');
      setTokens(0);
      setProfile({
        id: sbUser.id,
        email: sbUser.email || "",
        name: sbUser.user_metadata?.full_name || "Pengguna BikinKilat",
        tokens: 0,
        avatar_url: sbUser.user_metadata?.avatar_url,
      });
      setSharedSessionCookie(sbUser.id, 0);
    }
  }, []);

  const canAfford = useCallback(
    (cost: number) => {
      if (!quota) return false; // fail-closed: kuota tidak diketahui = tidak boleh pakai
      if (quota.plan === 'pro') return true;
      return quota.remaining !== null && quota.remaining !== undefined && quota.remaining >= cost;
    },
    [quota],
  );

  const refreshQuota = useCallback(async () => {
    const quotaStatus = await fetchQuotaStatus();
    if (quotaStatus.ok) {
      setQuota(quotaStatus);
      setPlan(quotaStatus.plan || 'free');
      setTokens(
        quotaStatus.remaining === null || quotaStatus.remaining === undefined
          ? QUOTA_UNLIMITED_SENTINEL
          : quotaStatus.remaining,
      );
    } else {
      setQuota(null);
      setTokens(0);
    }
  }, []);

  const refreshTokens = useCallback(async () => {
    if (!user) {
      setTokens(0);
      return;
    }
    await syncUserProfile(user);
  }, [user, syncUserProfile]);

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          setUser(session.user);
          await syncUserProfile(session.user);
        } else if (mounted) {
          // Fase 0: TIDAK ADA lagi fallback identitas dari localStorage
          // `bikinkilat_auth_user` (cabang mati — tidak ada yang pernah
          // menulis kunci itu) maupun dari cookie `bikinkilat_session`
          // (userId mentah tanpa tanda tangan — siapa pun bisa menyetelnya
          // dan dianggap sebagai user lain). Identitas hanya berasal dari
          // sesi GoTrue yang terverifikasi. Bila tidak ada sesi: tamu.
          setTokens(0);
        }
      } catch (err) {
        console.warn("Auth initialization error:", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    initAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        await syncUserProfile(session.user);
      } else if (event === "SIGNED_OUT") {
        setUser(null);
        setProfile(null);
        clearSharedSessionCookie();
        setTokens(0); // WAJIB 0 saat logout
        setQuota(null);
        setPlan('free');
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [syncUserProfile]);

  const signInWithGoogle = async (customRedirect?: string) => {
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://bikinkilat.web.id";
      const redirectUrl = `${origin}/auth/callback${customRedirect ? `?returnUrl=${encodeURIComponent(customRedirect)}` : ""}`;
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      return { error };
    } catch (err) {
      return { error: err };
    }
  };

  const signInWithEmailOtp = async (email: string, customRedirect?: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail.endsWith("@gmail.com")) {
        return {
          error: new Error("Hanya alamat email @gmail.com yang didukung."),
          message:
            "Hanya alamat email @gmail.com yang didukung. Mohon gunakan akun Gmail atau masuk langsung dengan Google.",
        };
      }

      const origin = typeof window !== "undefined" ? window.location.origin : "https://bikinkilat.web.id";
      const redirectUrl = `${origin}/auth/callback${customRedirect ? `?returnUrl=${encodeURIComponent(customRedirect)}` : ""}`;
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });
      return {
        error,
        message: error
          ? error.message
          : "Tautan dan kode token masuk telah dikirim ke Gmail Anda!",
      };
    } catch (err: any) {
      return { error: err, message: err.message };
    }
  };

  const verifyEmailOtp = async (email: string, token: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanToken = token.trim();

      if (!cleanEmail || !cleanEmail.endsWith("@gmail.com")) {
        return {
          error: new Error("Hanya alamat email @gmail.com yang didukung."),
          message:
            "Hanya alamat email @gmail.com yang didukung. Mohon gunakan akun Gmail atau masuk langsung dengan Google.",
        };
      }

      if (!cleanToken) {
        return {
          error: new Error("Kode token OTP wajib diisi."),
          message: "Mohon masukkan kode token OTP dari email Gmail Anda.",
        };
      }

      // 1. Try 'email' type (standard email OTP)
      let { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: "email",
      });

      // 2. Fallback: try 'signup' type (new user confirmation)
      if (error) {
        const signupRes = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: cleanToken,
          type: "signup",
        });
        if (!signupRes.error) {
          data = signupRes.data;
          error = null;
        }
      }

      if (error) {
        return {
          error,
          message: error.message || "Kode token OTP tidak valid atau telah kedaluwarsa.",
        };
      }

      if (data?.session?.user) {
        setUser(data.session.user);
        await syncUserProfile(data.session.user);
      }

      return {
        error: null,
        message: "Otentikasi berhasil! Mengalihkan ke akun Anda...",
      };
    } catch (err: any) {
      return { error: err, message: err?.message || "Gagal memverifikasi kode token." };
    }
  };

  const signInWithPassword = async (email: string, password: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail.endsWith("@gmail.com")) {
        return {
          data: null,
          error: new Error("Hanya alamat email @gmail.com yang didukung."),
          message: "Hanya alamat email @gmail.com yang didukung. Mohon gunakan akun Gmail Anda.",
        };
      }

      if (!password) {
        return {
          data: null,
          error: new Error("Kata sandi wajib diisi."),
          message: "Mohon masukkan kata sandi akun Anda.",
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        let friendlyMsg = error.message;
        if (friendlyMsg.toLowerCase().includes("invalid login credentials")) {
          friendlyMsg = "Email atau kata sandi tidak cocok. Jika Anda belum pernah mengatur kata sandi, silakan masuk menggunakan Google atau Kode OTP Gmail.";
        }
        return { data: null, error, message: friendlyMsg };
      }

      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err, message: err?.message || "Terjadi kendala saat login dengan kata sandi." };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Sign out exception:", e);
    }
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("bikinkilat_auth_user");
    }
    clearSharedSessionCookie();
    setUser(null);
    setProfile(null);
    setTokens(0);
    setQuota(null);
    setPlan('free');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        tokens,
        quota,
        plan,
        canAfford,
        refreshQuota,
        isLoading,
        isAuthModalOpen,
        openAuthModal: () => {
          if (typeof window !== "undefined") {
            const current = window.location.pathname + window.location.search;
            window.location.href = `/auth?returnUrl=${encodeURIComponent(current)}`;
          }
        },
        closeAuthModal: () => setIsAuthModalOpen(false),
        signInWithGoogle,
        signInWithEmailOtp,
        verifyEmailOtp,
        signInWithPassword,
        signOut,
        setTokens,
        refreshTokens,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
