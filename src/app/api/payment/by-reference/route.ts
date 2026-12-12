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

// Mencari pembayaran berdasarkan provider_reference (dipakai untuk
// menangani return URL /kasir?payment=<ref>).
export async function GET(request: Request) {
  try {
    const authUser = await verifySession(request);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: sesi login tidak valid.' },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const ref = searchParams.get('ref');
    if (!ref) {
      return NextResponse.json(
        { success: false, error: 'Parameter ref wajib disertakan.' },
        { status: 400 },
      );
    }

    const { data: payment, error } = await supabaseAdmin
      .from('subscription_payments')
      .select(
        'id, provider, provider_reference, amount_idr, plan_id, period_start, period_end, status, paid_at, created_at',
      )
      .eq('provider_reference', ref)
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Pembayaran tidak ditemukan.' },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true, payment });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal memuat pembayaran.' },
      { status: 500 },
    );
  }
}
