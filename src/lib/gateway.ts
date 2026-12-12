// Server-only helper untuk memanggil BikinKilat Gateway.
// Portal TIDAK menyimpan kunci gateway apa pun: setiap panggilan
// meneruskan Bearer JWT Supabase milik user yang sedang login.
export const GATEWAY_BASE_URL =
  process.env.BIKINKILAT_GATEWAY_URL || 'https://api.bikinkilat.web.id';

export async function gatewayFetch(
  path: string,
  accessToken: string,
  init?: RequestInit,
): Promise<{ status: number; data: any }> {
  const res = await fetch(`${GATEWAY_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });

  let data: any = { success: false };
  try {
    data = await res.json();
  } catch {
    data = { success: false };
  }

  return { status: res.status, data };
}
