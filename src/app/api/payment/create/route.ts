import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { gatewayFetch } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

// Verifikasi JWT Supabase (GoTrue) dari header Authorization.
// Pola yang sama sudah dipakai di /api/wallet/route.ts.
// Mengembalikan user terverifikasi, atau null bila tidak ada/tidak valid.
async function verifySession(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const accessToken = authHeader.replace('Bearer ', '').trim();
  if (!accessToken) return null;
  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);
  if (error || !user) return null;
  return user;
}

function getAccessToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const accessToken = authHeader.replace('Bearer ', '').trim();
  return accessToken || null;
}

const VALID_PLANS = ['pass', 'pro'] as const;
const VALID_PROVIDERS = ['qrispy', 'midtrans'] as const;

export async function POST(request: Request) {
  try {
    const authUser = await verifySession(request);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: sesi login tidak valid.' },
        { status: 401 },
      );
    }

    const accessToken = getAccessToken(request);
    if (!accessToken) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: sesi login tidak valid.' },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const { planId, provider } = body as {
      planId?: unknown;
      provider?: unknown;
    };

    // Validasi paket dan penyedia. Nominal TIDAK PERNAH diterima dari body:
    // harga ditentukan gateway berdasarkan planId.
    if (typeof planId !== 'string' || !(VALID_PLANS as readonly string[]).includes(planId)) {
      return NextResponse.json(
        { success: false, error: 'Paket tidak valid. Pilih "pass" atau "pro".' },
        { status: 400 },
      );
    }
    if (typeof provider !== 'string' || !(VALID_PROVIDERS as readonly string[]).includes(provider)) {
      return NextResponse.json(
        { success: false, error: 'Penyedia pembayaran tidak valid. Pilih "qrispy" atau "midtrans".' },
        { status: 400 },
      );
    }

    // Gateway memakai snake_case (plan_id); portal menerima camelCase (planId)
    // dari kasir. Nominal TIDAK PERNAH diterima dari body.
    const { status, data } = await gatewayFetch('/api/payment/create', accessToken, {
      method: 'POST',
      body: JSON.stringify({ plan_id: planId, provider }),
    });

    // Kembalikan JSON gateway dengan status code gateway apa adanya
    // (201 dibuat, 409 pembayaran pending sudah ada, 503 provider belum aktif).
    return NextResponse.json(data, { status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal membuat pembayaran.' },
      { status: 500 },
    );
  }
}
