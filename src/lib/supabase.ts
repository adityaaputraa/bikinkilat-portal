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
