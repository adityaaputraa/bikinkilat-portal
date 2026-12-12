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

export async function GET(
  request: Request,
  { params }: { params: { paymentId: string } },
) {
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

    const paymentId = params.paymentId;
    if (!paymentId) {
      return NextResponse.json(
        { success: false, error: 'ID pembayaran wajib disertakan.' },
        { status: 400 },
      );
    }

    const { status, data } = await gatewayFetch(
      `/api/payment/${encodeURIComponent(paymentId)}/status`,
      accessToken,
    );

    return NextResponse.json(data, { status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal memuat status pembayaran.' },
      { status: 500 },
    );
  }
}
