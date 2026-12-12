import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(
    {
      status: 'error',
      message: 'Pembayaran model lama tidak lagi tersedia. Silakan gunakan halaman Kasir.',
    },
    { status: 410 }
  );
}
