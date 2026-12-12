import { createClient } from '@supabase/supabase-js';
import { crossSubdomainStorage } from './session';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://oonozobspxhvztoikakt.supabase.co';
// Fase 0: anon key WAJIB dari env var (sudah ter-set di Vercel untuk
// production/preview/development). Literal fallback dihapus — anon key memang
// publik by design, tetapi hardcode membuat rotasi membutuhkan ubah kode.
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!supabaseAnonKey) {
  throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY is not set');
}
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: crossSubdomainStorage,
    storageKey: 'bikinkilat_auth_session',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

// Fase 0: JANGAN PERNAH jatuh kembali ke client anon bila service key tidak ada.
// Fallback diam-diam itu membuat semua route admin berjalan dengan hak anon
// setelah RLS diketatkan — dan gagal dengan cara yang sulit dilacak.
// Di browser (window terdefinisi) service key memang tidak ada; kode browser
// tidak boleh memakai supabaseAdmin, jadi kembalikan client anon di sana saja.
function createAdminClient() {
  if (!supabaseServiceRole) {
    if (typeof window === 'undefined') {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');
    }
    return supabase;
  }
  return createClient(supabaseUrl, supabaseServiceRole, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      fetch: (url, options = {}) => fetch(url, { ...options, cache: 'no-store' }),
    },
  });
}

export const supabaseAdmin = createAdminClient();

// ---------------------------------------------------------------------------
// Kuota langganan v3.0.0 (pola Fase 4 — portal sebelumnya memakai users.tokens)
// ---------------------------------------------------------------------------

// Sentinel tampilan untuk Pro tanpa batas. JANGAN pakai Infinity: cookie
// `bikinkilat_token_cache` memakai parseInt dan Infinity menjadi NaN.
export const QUOTA_UNLIMITED_SENTINEL = 999999;

export interface QuotaStatus {
  ok: boolean;
  plan?: 'free' | 'pass' | 'pro' | string;
  status?: string;
  remaining?: number | null; // null = Pro tanpa batas
  used?: number;
  granted?: number | null;
  fairUse?: boolean;
  trialEndsAt?: string | null;
  nextResetAt?: string | null;
  error?: string;
}

// Ambil status kuota dari gateway (via proxy portal /api/quota, JWT wajib).
// Gateway adalah satu-satunya sumber kebenaran kuota — users.tokens SELALU 0
// untuk v3.0.0 (INITIAL_TOKENS 0) dan TIDAK PERNAH dipakai sebagai kuota.
// Gagal tertutup: tanpa sesi / proxy menolak / gateway tidak terjangkau
// → { ok: false } dan pemanggil WAJIB memakai 0 (bukan angka palsu).
export async function fetchQuotaStatus(): Promise<QuotaStatus> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const accessToken = session?.access_token;
    if (!accessToken) return { ok: false, error: 'Tidak ada sesi login.' };
    const res = await fetch('/api/quota', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ok: false, error: `Status kuota HTTP ${res.status}.` };
    const data = await res.json();
    if (!data || data.success === false) {
      return { ok: false, error: data?.error || 'Gagal memuat status kuota.' };
    }
    return {
      ok: true,
      plan: typeof data.plan === 'string' ? data.plan : 'free',
      status: typeof data.status === 'string' ? data.status : undefined,
      remaining: typeof data.remaining === 'number' ? data.remaining : null,
      used: typeof data.quota_used_this_period === 'number' ? data.quota_used_this_period : undefined,
      granted:
        typeof data.quota_granted_this_period === 'number'
          ? data.quota_granted_this_period
          : null,
      fairUse: data.fair_use_review === true,
      trialEndsAt: typeof data.trial_ends_at === 'string' ? data.trial_ends_at : null,
      nextResetAt: typeof data.next_reset_at === 'string' ? data.next_reset_at : null,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Gagal memuat status kuota.' };
  }
}
