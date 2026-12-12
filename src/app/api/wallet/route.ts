import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Saldo awal user baru: konstanta SERVER (bukan dari klien).
// Fase 1 (v3.0.0 freemium): Gratis 5 kuota/hari.
// Jembatan jalur live sampai Fase 2 memasang deduct -> consume_quota; langganan
// trial Pass 7 hari dibuat oleh trigger database, bukan oleh route ini.
const INITIAL_TOKENS = 5;

// Verifikasi JWT Supabase (GoTrue) dari header Authorization.
// Pola yang sama sudah dipakai di /api/external-services/launch.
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

export async function GET(request: Request) {
  try {
    // Fase 0: identitas WAJIB dibuktikan dengan JWT.
    // Sebelumnya userId diambil mentah dari query — siapa pun bisa membuat
    // akun 5-token untuk UUID arbitrer dan membaca saldo user lain.
    const authUser = await verifySession(request);
    if (!authUser) {
      return NextResponse.json({
        success: true,
        tokens: 0,
        isLoggedIn: false,
        message: 'Pengguna belum masuk. Masuk akun untuk mengaktifkan kuota harian.',
      });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    // userId query harus sama persis dengan subjek JWT.
    if (!userId || userId !== authUser.id) {
      return NextResponse.json(
        { success: false, tokens: 0, isLoggedIn: false, error: 'userId tidak cocok dengan sesi login.' },
        { status: 403 },
      );
    }

    const email = searchParams.get('email') || authUser.email || `user-${userId.slice(0, 8)}@bikinkilat.web.id`;
    const name = searchParams.get('name') || 'Pengguna BikinKilat';

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('id, email, name, tokens, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching user wallet:', error);
      return NextResponse.json({
        success: false,
        tokens: 0,
        isLoggedIn: true,
        user: { id: userId, email, name, tokens: 0 },
      });
    }

    // Jika pengguna baru login pertama kali: berikan kuota awal (konstanta server).
    if (!user) {
      const { data: newUser, error: insertErr } = await supabaseAdmin
        .from('users')
        .insert({
          id: userId,
          email,
          name,
          tokens: INITIAL_TOKENS,
        })
        .select()
        .single();

      if (insertErr) {
        console.warn('Gagal menyimpan pengguna baru:', insertErr);
        return NextResponse.json({
          success: true,
          tokens: INITIAL_TOKENS,
          isLoggedIn: true,
          user: { id: userId, email, name, tokens: INITIAL_TOKENS },
        });
      }

      return NextResponse.json({
        success: true,
        tokens: newUser ? newUser.tokens : INITIAL_TOKENS,
        isLoggedIn: true,
        user: newUser,
      });
    }

    return NextResponse.json({
      success: true,
      tokens: user.tokens,
      isLoggedIn: true,
      user,
    });
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      tokens: 0,
      error: err.message,
    });
  }
}

export async function POST(request: Request) {
  try {
    // 1. Identitas WAJIB dibuktikan dengan JWT Supabase (GoTrue),
    //    bukan dengan `userId` yang dikirim di body.
    //    Pola yang sama sudah dipakai di /api/external-services/launch.
    const authUser = await verifySession(request);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: sesi login tidak valid.' },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => ({}));
    // SENGAJA: `tokens` tidak pernah didestruktur dari body.
    // Saldo hanya boleh ditulis oleh server (lihat INITIAL_TOKENS di atas
    // dan route pemotong kuota verify-token / external-services/launch).
    // Nilai `tokens` apa pun yang dikirim klien diabaikan sepenuhnya.
    const { userId, email, name } = body as {
      userId?: unknown;
      email?: unknown;
      name?: unknown;
    };

    // 2. userId body harus sama persis dengan subjek JWT.
    //    Ini menutup lubang lama: sebelumnya siapa pun bisa menulis
    //    saldo user lain hanya dengan mengetahui UUID-nya.
    if (typeof userId !== 'string' || userId !== authUser.id) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: userId tidak cocok dengan sesi login.' },
        { status: 403 },
      );
    }

    // 3. Validasi email/nama (satu-satunya field yang boleh diubah).
    //    Portal hanya menerima @gmail.com (lihat auth-context.tsx).
    const cleanEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanName = typeof name === 'string' ? name.trim() : '';

    if (cleanEmail && (!cleanEmail.endsWith('@gmail.com') || cleanEmail.length > 254)) {
      return NextResponse.json(
        { success: false, error: 'Email harus alamat @gmail.com yang valid.' },
        { status: 400 },
      );
    }
    if (cleanName.length > 100) {
      return NextResponse.json(
        { success: false, error: 'Nama terlalu panjang (maksimal 100 karakter).' },
        { status: 400 },
      );
    }

    const fallbackEmail = `user-${userId.slice(0, 8)}@bikinkilat.web.id`;

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('id, email, name, tokens')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // 4a. User belum ada: buat dengan saldo awal dari server.
    if (!user) {
      const { data: created, error: createErr } = await supabaseAdmin
        .from('users')
        .insert({
          id: userId,
          email: cleanEmail || authUser.email || fallbackEmail,
          name: cleanName || 'Pengguna BikinKilat',
          tokens: INITIAL_TOKENS,
        })
        .select()
        .single();

      if (createErr) {
        return NextResponse.json({ success: false, error: createErr.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, tokens: created.tokens, user: created });
    }

    // 4b. User sudah ada: update HANYA email/nama. `tokens` tidak disentuh.
    const updatePayload: Record<string, string> = {};
    if (cleanEmail) updatePayload.email = cleanEmail;
    if (cleanName) updatePayload.name = cleanName;

    if (Object.keys(updatePayload).length > 0) {
      const { error: updateErr } = await supabaseAdmin
        .from('users')
        .update(updatePayload)
        .eq('id', userId);

      // Sebelumnya error update ditelan diam-diam (tanpa cek).
      if (updateErr) {
        return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      success: true,
      tokens: user.tokens,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
