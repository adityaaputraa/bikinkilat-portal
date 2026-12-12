import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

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

// Riwayat pembayaran langganan milik user (20 terbaru).
export async function GET(request: Request) {
  try {
    const authUser = await verifySession(request);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: sesi login tidak valid.' },
        { status: 401 },
      );
    }

    const { data: payments, error } = await supabaseAdmin
      .from('subscription_payments')
      .select(
        'id, provider, provider_reference, amount_idr, plan_id, period_start, period_end, status, paid_at, created_at',
      )
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, payments: payments || [] });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal memuat riwayat pembayaran.' },
      { status: 500 },
    );
  }
}
