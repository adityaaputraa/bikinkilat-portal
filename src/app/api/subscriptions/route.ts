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

export async function GET(request: Request) {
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

    const { status, data } = await gatewayFetch(
      '/api/subscriptions/status',
      accessToken,
    );

    // Gateway mengembalikan 404 bila user belum punya langganan sama sekali.
    if (status === 404) {
      return NextResponse.json({
        success: true,
        subscription: null,
        user: null,
      });
    }

    // Gateway tidak mengembalikan cancelled_at. Ambil dari database agar
    // dashboard bisa menampilkan "Dibatalkan — aktif sampai akhir periode".
    try {
      const { data: dbSub } = await supabaseAdmin
        .from('subscriptions')
        .select('cancelled_at, current_period_end')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data && typeof data === 'object' && data.subscription && dbSub?.cancelled_at) {
        const periodEnd = dbSub.current_period_end || data.subscription.current_period_end;
        data.subscription.cancelled_at = dbSub.cancelled_at;
        data.subscription.cancel_at_period_end =
          !!periodEnd && new Date(periodEnd).getTime() > Date.now();
      }
    } catch {
      // Enrichment gagal: kembalikan respons gateway apa adanya.
    }

    return NextResponse.json(data, { status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal memuat status langganan.' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await verifySession(request);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: sesi login tidak valid.' },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const { action } = body as { action?: unknown };

    // Hanya aksi 'cancel' yang didukung.
    if (action !== 'cancel') {
      return NextResponse.json(
        { success: false, error: 'Aksi tidak valid. Hanya "cancel" yang didukung.' },
        { status: 400 },
      );
    }

    // Cari langganan aktif milik user (status active/trialing/past_due).
    const { data: subscription, error: findErr } = await supabaseAdmin
      .from('subscriptions')
      .select('id, plan_id, status, current_period_end, trial_ends_at, auto_renew, cancelled_at')
      .eq('user_id', authUser.id)
      .in('status', ['active', 'trialing', 'past_due'])
      .order('current_period_end', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (findErr) {
      return NextResponse.json({ success: false, error: findErr.message }, { status: 500 });
    }

    if (!subscription) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada langganan aktif yang dapat dibatalkan.' },
        { status: 404 },
      );
    }

    // Sudah pernah dibatalkan: kembalikan baris yang ada (idempotent).
    if (subscription.cancelled_at) {
      return NextResponse.json({ success: true, subscription, already_cancelled: true });
    }

    // Batalkan perpanjangan otomatis, TANPA mengubah status.
    // Status tetap active/trialing sampai akhir periode: RPC consume_quota
    // (Fase 1) dan gateway (Fase 2) hanya mengenali status
    // active/trialing/past_due sebagai langganan aktif — bila status diubah
    // menjadi 'cancelled' sekarang, kuota paket langsung hilang dan user
    // jatuh ke Gratis 5 kuota/hari saat itu juga, bukan di akhir periode.
    // Di akhir periode, lazy expiry mengubahnya menjadi 'expired' dan akun
    // kembali ke Gratis. users.plan_id tidak diubah di sini.
    const { data: cancelled, error: updateErr } = await supabaseAdmin
      .from('subscriptions')
      .update({
        cancelled_at: new Date().toISOString(),
        auto_renew: false,
      })
      .eq('id', subscription.id)
      .eq('user_id', authUser.id)
      .select('plan_id, status, current_period_end, trial_ends_at, auto_renew, cancelled_at')
      .single();

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, subscription: cancelled });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal membatalkan langganan.' },
      { status: 500 },
    );
  }
}
