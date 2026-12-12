import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Kasir — Langganan Kilat Pass & Kilat Pro | BikinKilat.web.id',
  description:
    'Berlangganan Kilat Pass (Rp 19.000/bulan, 600 kuota) atau Kilat Pro (Rp 49.000/bulan, kuota tanpa batas). Pembayaran lewat QRIS; Paket Gratis memberi 5 kuota setiap hari.',
  alternates: {
    canonical: 'https://bikinkilat.web.id/kasir',
  },
};

// Render dinamis per permintaan: halaman /kasir memakai useSearchParams
// (?plan= / ?payment=) di dalam Suspense. `export const dynamic` di
// page.tsx yang 'use client' diabaikan router sehingga halaman tetap
// di-prerender statis dan hanya mengirim fallback "Memuat…". Config di
// layout (server component) inilah yang memaksa dynamic rendering,
// sehingga kartu harga ter-render di HTML awal.
export const dynamic = 'force-dynamic';

export default function KasirLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
