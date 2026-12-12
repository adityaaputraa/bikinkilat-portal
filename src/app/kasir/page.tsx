'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';

// Render dinamis per permintaan (bukan prerender statis): halaman memakai
// useSearchParams (?plan= / ?payment=), sehingga tanpa ini Next hanya
// mengirim fallback Suspense ("Memuat…") dan kartu harga baru muncul
// setelah hydration. Dengan force-dynamic, kartu harga ter-render di HTML
// awal dan terlihat tamu maupun mesin pencari.
export const dynamic = 'force-dynamic';

type PlanId = 'free' | 'pass' | 'pro';
type ProviderId = 'qrispy' | 'midtrans';

interface Plan {
  id: PlanId;
  name: string;
  price: string;
  priceNote: string;
  quota: string;
  features: string[];
  badge?: string;
  note?: string;
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Gratis',
    price: 'Rp 0',
    priceNote: 'selamanya',
    quota: '5 kuota/hari',
    features: ['5 kuota dokumen per hari', 'Akses 9 layanan dokumen', 'Tanpa kartu kredit'],
  },
  {
    id: 'pass',
    name: 'Kilat Pass',
    price: 'Rp 19.000',
    priceNote: '/bulan',
    quota: '600 kuota/bulan',
    features: [
      '600 kuota dokumen per bulan',
      'Tanpa watermark',
      'Akses 9 layanan dokumen',
      'Dukungan prioritas',
    ],
    badge: 'Paling populer',
    note: 'Coba 7 hari gratis, tanpa kartu',
  },
  {
    id: 'pro',
    name: 'Kilat Pro',
    price: 'Rp 49.000',
    priceNote: '/bulan',
    quota: 'Tanpa batas',
    features: [
      'Kuota dokumen tanpa batas (fair-use 2.000/bulan)',
      'Tanpa watermark',
      'Akses 9 layanan dokumen',
      'Dukungan prioritas',
    ],
  },
];

const PROVIDERS: { id: ProviderId; name: string; desc: string }[] = [
  { id: 'qrispy', name: 'QRIS', desc: 'Pindai kode QR dengan aplikasi pembayaran apa pun' },
  { id: 'midtrans', name: 'Midtrans', desc: 'Kartu, GoPay, dan metode pembayaran lainnya' },
];

interface QrisData {
  qris_id?: string;
  qris_image_url?: string | null;
  qris_image_base64?: string | null;
  amount?: number;
  expired_at?: string;
  expires_in_seconds?: number;
  checkout_url?: string;
  payment_reference?: string;
}

interface ActivePayment {
  payment_id: string;
  provider_reference?: string;
  amount_idr?: number;
  plan_id?: string;
  status: string;
  expires_at?: string;
  qris?: QrisData | null;
  snap?: { token?: string; redirect_url?: string } | null;
}

interface HistoryPayment {
  id: string;
  provider: string;
  provider_reference?: string;
  amount_idr?: number;
  plan_id?: string;
  period_start?: string | null;
  period_end?: string | null;
  status: string;
  paid_at?: string | null;
  created_at: string;
}

function formatRupiah(n?: number | null): string {
  if (typeof n !== 'number') return '-';
  return `Rp ${n.toLocaleString('id-ID')}`;
}

function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function planName(planId?: string | null): string {
  if (planId === 'pass') return 'Kilat Pass';
  if (planId === 'pro') return 'Kilat Pro';
  if (planId === 'free') return 'Gratis';
  return planId || '-';
}

function statusLabel(status: string): string {
  switch (status) {
    case 'paid':
      return 'Lunas';
    case 'pending':
      return 'Menunggu pembayaran';
    case 'expired':
      return 'Kedaluwarsa';
    case 'failed':
      return 'Gagal';
    case 'cancelled':
      return 'Dibatalkan';
    default:
      return status;
  }
}

function KasirContent() {
  const searchParams = useSearchParams();
  const { user, isLoading } = useAuth();

  const initialPlanParam = searchParams.get('plan');
  const returnRef = searchParams.get('payment');

  const [selectedPlan, setSelectedPlan] = useState<PlanId>(
    initialPlanParam === 'pass' || initialPlanParam === 'pro' ? initialPlanParam : 'pass',
  );
  const [highlightPlan, setHighlightPlan] = useState<PlanId | null>(
    initialPlanParam === 'pass' || initialPlanParam === 'pro' ? initialPlanParam : null,
  );
  const [provider, setProvider] = useState<ProviderId>('qrispy');
  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activePayment, setActivePayment] = useState<ActivePayment | null>(null);
  const [paymentOutcome, setPaymentOutcome] = useState<'paid' | 'expired' | 'failed' | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryPayment[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [returnPayment, setReturnPayment] = useState<HistoryPayment | null>(null);
  const [returnPaymentError, setReturnPaymentError] = useState<string | null>(null);
  const paymentSectionRef = useRef<HTMLDivElement>(null);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const fetchPaymentStatus = useCallback(
    async (paymentId: string): Promise<string | null> => {
      const token = await getAccessToken();
      if (!token) return null;
      try {
        const res = await fetch(`/api/payment/${encodeURIComponent(paymentId)}/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        const status = data?.payment?.status as string | undefined;
        return status || null;
      } catch {
        return null;
      }
    },
    [getAccessToken],
  );

  // Hitung mundur kedaluwarsa QRIS.
  useEffect(() => {
    if (!activePayment?.qris || paymentOutcome) {
      setSecondsLeft(null);
      return;
    }
    const expiresAt = activePayment.qris.expired_at || activePayment.expires_at;
    let initial: number | null = null;
    if (typeof activePayment.qris.expires_in_seconds === 'number') {
      initial = activePayment.qris.expires_in_seconds;
    } else if (expiresAt) {
      initial = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
    }
    if (initial === null) {
      setSecondsLeft(null);
      return;
    }
    setSecondsLeft(initial);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          setPaymentOutcome('expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activePayment, paymentOutcome]);

  // Polling status pembayaran tiap 5 detik sampai paid / expired / failed.
  useEffect(() => {
    if (!activePayment || paymentOutcome) return;
    const paymentId = activePayment.payment_id;
    const timer = setInterval(async () => {
      const status = await fetchPaymentStatus(paymentId);
      if (!status) return;
      if (status === 'paid') {
        setPaymentOutcome('paid');
        setActivePayment((prev) => (prev ? { ...prev, status: 'paid' } : prev));
      } else if (status === 'expired') {
        setPaymentOutcome('expired');
      } else if (status === 'failed' || status === 'cancelled') {
        setPaymentOutcome('failed');
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [activePayment, paymentOutcome, fetchPaymentStatus]);

  // Polling status pembayaran dari return URL (?payment=<ref>) bila masih pending.
  useEffect(() => {
    if (!returnPayment || returnPayment.status !== 'pending') return;
    const paymentId = returnPayment.id;
    const timer = setInterval(async () => {
      const status = await fetchPaymentStatus(paymentId);
      if (!status) return;
      setReturnPayment((prev) => (prev ? { ...prev, status } : prev));
    }, 5000);
    return () => clearInterval(timer);
  }, [returnPayment, fetchPaymentStatus]);

  // Muat riwayat langganan saat sudah login.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setIsLoadingHistory(true);
      const token = await getAccessToken();
      if (!token) {
        setIsLoadingHistory(false);
        return;
      }
      try {
        const res = await fetch('/api/subscription-payments', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && Array.isArray(data?.payments)) setHistory(data.payments);
      } catch {
        // Riwayat gagal dimuat: halaman kasir tetap bisa dipakai.
      } finally {
        if (!cancelled) setIsLoadingHistory(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, getAccessToken, paymentOutcome]);

  // Tangani return URL /kasir?payment=<ref>.
  useEffect(() => {
    if (!user || !returnRef) return;
    let cancelled = false;
    (async () => {
      const token = await getAccessToken();
      if (!token) return;
      try {
        const res = await fetch(`/api/payment/by-reference?ref=${encodeURIComponent(returnRef)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && data?.payment) {
          setReturnPayment(data.payment);
          setReturnPaymentError(null);
        } else {
          setReturnPaymentError('Pembayaran tidak ditemukan.');
        }
      } catch {
        if (!cancelled) setReturnPaymentError('Gagal memuat status pembayaran.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, returnRef, getAccessToken]);

  const startPayment = useCallback(
    async (planId: 'pass' | 'pro', providerId: ProviderId) => {
      setIsCreating(true);
      setErrorMsg(null);
      setNotice(null);
      setPaymentOutcome(null);
      setActivePayment(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          setErrorMsg('Sesi login tidak ditemukan. Silakan masuk kembali.');
          return;
        }
        const res = await fetch('/api/payment/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ planId, provider: providerId }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.status === 503) {
          setErrorMsg(
            'Pembayaran belum aktif — penyedia pembayaran sedang disiapkan. Silakan coba lagi nanti.',
          );
          return;
        }
        if (res.status === 409 && data?.payment?.id) {
          // Sudah ada pembayaran pending: gateway mengembalikan baris pembayaran
          // di data.payment (tanpa payload QR — QR hanya ada di respons create
          // awal). Lanjutkan polling statusnya; bila kedaluwarsa, buat baru.
          setNotice(
            'Anda sudah memiliki pembayaran yang masih menunggu. Kode QR ditampilkan saat pembayaran dibuat; status pembayaran ini diperiksa otomatis setiap 5 detik.',
          );
          setActivePayment({
            payment_id: data.payment.id,
            provider_reference: data.payment.provider_reference,
            amount_idr: data.payment.amount_idr,
            plan_id: data.payment.plan_id,
            status: data.payment.status || 'pending',
            expires_at: undefined,
            qris: null,
            snap: null,
          });
          return;
        }
        if (res.status === 201 && data?.payment_id) {
          if (data?.snap?.redirect_url) {
            window.location.href = data.snap.redirect_url;
            return;
          }
          setActivePayment({
            payment_id: data.payment_id,
            provider_reference: data.provider_reference,
            amount_idr: data.amount_idr,
            plan_id: data.plan_id,
            status: data.status || 'pending',
            expires_at: data.expires_at,
            qris: data.qris || null,
            snap: data.snap || null,
          });
          return;
        }
        setErrorMsg(data?.error || data?.message || 'Gagal membuat pembayaran. Silakan coba lagi.');
      } catch {
        setErrorMsg('Gagal membuat pembayaran. Periksa koneksi Anda lalu coba lagi.');
      } finally {
        setIsCreating(false);
      }
    },
    [getAccessToken],
  );

  const handleRenew = (planId: string) => {
    if (planId !== 'pass' && planId !== 'pro') return;
    setSelectedPlan(planId);
    setHighlightPlan(planId);
    setActivePayment(null);
    setPaymentOutcome(null);
    setErrorMsg(null);
    setNotice(null);
    paymentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetPayment = () => {
    setActivePayment(null);
    setPaymentOutcome(null);
    setErrorMsg(null);
    setNotice(null);
  };

  const qrisImageSrc = activePayment?.qris
    ? activePayment.qris.qris_image_url ||
      (activePayment.qris.qris_image_base64
        ? activePayment.qris.qris_image_base64.startsWith('data:')
          ? activePayment.qris.qris_image_base64
          : `data:image/png;base64,${activePayment.qris.qris_image_base64}`
        : null)
    : null;

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Top Navbar */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between bg-white dark:bg-slate-950 shrink-0">
        <BrandLogo variant="horizontal" size="sm" href="/" />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/dashboard"
            className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Kasir</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            Pilih paket langganan BikinKilat sesuai kebutuhan Anda. Pembayaran diproses secara
            aman melalui penyedia pembayaran resmi.
          </p>
        </div>

        {/* Kartu paket selalu terlihat (termasuk tamu & saat sesi dimuat);
            hanya pembayaran & riwayat yang butuh login. */}
        <>
          {user && returnRef && (
              <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Status Pembayaran
                </h2>
                {returnPayment ? (
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Paket</span>
                      <span className="font-semibold">{planName(returnPayment.plan_id)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Nominal</span>
                      <span className="font-semibold">{formatRupiah(returnPayment.amount_idr)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Status</span>
                      <span className="font-semibold">{statusLabel(returnPayment.status)}</span>
                    </div>
                    {returnPayment.status === 'paid' ? (
                      <p className="pt-2 text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" /> Pembayaran berhasil. Langganan Anda sudah aktif.
                      </p>
                    ) : returnPayment.status === 'pending' ? (
                      <p className="pt-2 text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Pembayaran masih menunggu. Status diperbarui otomatis.
                      </p>
                    ) : (
                      <p className="pt-2 text-amber-600 dark:text-amber-400 font-semibold">
                        Pembayaran {statusLabel(returnPayment.status).toLowerCase()}. Silakan buat pembayaran baru di bawah ini.
                      </p>
                    )}
                  </div>
                ) : returnPaymentError ? (
                  <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">{returnPaymentError}</p>
                ) : (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Memuat status pembayaran…</p>
                )}
              </section>
            )}

            {/* Kartu paket */}
            <section aria-label="Pilihan paket">
              <div className="grid gap-4 sm:grid-cols-3">
                {PLANS.map((plan) => {
                  const isSelected = selectedPlan === plan.id;
                  const isHighlighted = highlightPlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlan(plan.id);
                        setHighlightPlan(plan.id);
                      }}
                      className={`relative text-left rounded-3xl border bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm transition ${
                        isHighlighted || isSelected
                          ? 'border-indigo-500 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                          : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                      }`}
                    >
                      {plan.badge && (
                        <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold px-3 py-1 shadow">
                          <Sparkles className="w-3 h-3" /> {plan.badge}
                        </span>
                      )}
                      <h2 className="text-base font-bold">{plan.name}</h2>
                      <p className="mt-2">
                        <span className="text-2xl font-black">{plan.price}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400"> {plan.priceNote}</span>
                      </p>
                      <p className="mt-1 text-sm font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                        <Zap className="w-4 h-4" /> {plan.quota}
                      </p>
                      <ul className="mt-4 space-y-2">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      {plan.note && (
                        <p className="mt-4 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {plan.note}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {isLoading ? (
              <div className="text-center py-10 text-sm text-slate-500 dark:text-slate-400">
                Memuat…
              </div>
            ) : !user ? (
              /* Belum login: harga terlihat di atas; masuk untuk membayar */
              <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
                <div className="max-w-md mx-auto text-center space-y-4 py-2">
                  <div className="w-14 h-14 rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-sm">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black tracking-tight">Masuk untuk berlangganan</h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                      Anda perlu masuk ke akun BikinKilat untuk memilih paket dan melakukan pembayaran.
                    </p>
                  </div>
                  <Link
                    href="/auth?returnUrl=/kasir"
                    className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                  >
                    <span>Masuk Akun Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </section>
            ) : (
              <>
            {/* Pembayaran */}
            <section
              ref={paymentSectionRef}
              aria-label="Pembayaran"
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5"
            >
              {selectedPlan === 'free' ? (
                <div>
                  <h2 className="text-base font-bold">Paket Gratis</h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Paket Gratis sudah aktif untuk akun Anda: 5 kuota dokumen per hari, tanpa
                    pembayaran. Pilih Kilat Pass atau Kilat Pro di atas bila membutuhkan kuota
                    lebih besar.
                  </p>
                  <Link
                    href="/dashboard"
                    className="mt-4 inline-flex items-center gap-2 py-2.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs transition"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : paymentOutcome === 'paid' ? (
                <div className="text-center space-y-3 py-4">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h2 className="text-lg font-black">Pembayaran berhasil</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Langganan {planName(activePayment?.plan_id)} Anda sudah aktif. Terima kasih.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Link
                      href="/dashboard"
                      className="py-3 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition"
                    >
                      Buka Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={resetPayment}
                      className="py-3 px-6 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-xs hover:border-indigo-400 transition"
                    >
                      Buat Pembayaran Baru
                    </button>
                  </div>
                </div>
              ) : activePayment ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-base font-bold">
                      {paymentOutcome === 'expired'
                        ? 'Pembayaran kedaluwarsa'
                        : paymentOutcome === 'failed'
                          ? 'Pembayaran gagal'
                          : 'Selesaikan Pembayaran'}
                    </h2>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {planName(activePayment.plan_id)} · {formatRupiah(activePayment.amount_idr)}
                    </span>
                  </div>

                  {notice && (
                    <p className="text-xs rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 px-3 py-2.5">
                      {notice}
                    </p>
                  )}

                  {paymentOutcome === 'expired' || paymentOutcome === 'failed' ? (
                    <div className="text-center space-y-3 py-2">
                      <XCircle className="w-10 h-10 text-amber-500 mx-auto" />
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {paymentOutcome === 'expired'
                          ? 'Batas waktu pembayaran sudah habis. Silakan buat pembayaran baru.'
                          : 'Pembayaran tidak berhasil. Silakan buat pembayaran baru.'}
                      </p>
                      <button
                        type="button"
                        onClick={resetPayment}
                        className="py-3 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition"
                      >
                        Buat Pembayaran Baru
                      </button>
                    </div>
                  ) : activePayment.qris ? (
                    <div className="flex flex-col items-center gap-4 py-2">
                      {qrisImageSrc ? (
                        <img
                          src={qrisImageSrc}
                          alt="Kode QR pembayaran"
                          className="w-56 h-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white p-2 object-contain"
                        />
                      ) : (
                        <div className="w-56 h-56 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400">
                          <QrCode className="w-12 h-12" />
                        </div>
                      )}
                      <p className="text-lg font-black">{formatRupiah(activePayment.amount_idr)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Pindai kode QR di atas dengan aplikasi pembayaran apa pun.
                      </p>
                      {secondsLeft !== null && (
                        <p className="text-sm font-bold flex items-center gap-2">
                          <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          Berlaku {formatCountdown(secondsLeft)}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Menunggu pembayaran… status diperiksa otomatis setiap 5 detik.
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Pembayaran sedang diproses. Status diperiksa otomatis setiap 5 detik.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  <h2 className="text-base font-bold">
                    Bayar {planName(selectedPlan)} —{' '}
                    {selectedPlan === 'pass' ? 'Rp 19.000/bulan' : 'Rp 49.000/bulan'}
                  </h2>

                  <div>
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                      Pilih metode pembayaran
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {PROVIDERS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setProvider(p.id)}
                          className={`text-left rounded-2xl border p-4 transition ${
                            provider === p.id
                              ? 'border-indigo-500 ring-2 ring-indigo-500/30 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
                              : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700'
                          }`}
                        >
                          <span className="block text-sm font-bold">{p.name}</span>
                          <span className="block mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {p.desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {errorMsg && (
                    <p className="text-xs rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 px-3 py-2.5">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => startPayment(selectedPlan as 'pass' | 'pro', provider)}
                    disabled={isCreating}
                    className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <span>{isCreating ? 'Membuat pembayaran…' : 'Bayar Sekarang'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Pembayaran diproses oleh penyedia pembayaran resmi. BikinKilat tidak menyimpan data kartu Anda.
                  </p>
                </div>
              )}
            </section>

            {/* Riwayat Langganan */}
            <section
              aria-label="Riwayat langganan"
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm"
            >
              <h2 className="text-base font-bold">Riwayat Langganan</h2>
              {isLoadingHistory ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Memuat riwayat…</p>
              ) : history.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Belum ada riwayat pembayaran langganan.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((p) => (
                    <li key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold">{planName(p.plan_id)}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(p.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                          {' · '}
                          {formatRupiah(p.amount_idr)}
                          {' · '}
                          {p.provider === 'qrispy' ? 'QRIS' : p.provider === 'midtrans' ? 'Midtrans' : p.provider}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                            p.status === 'paid'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                              : p.status === 'pending'
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {statusLabel(p.status)}
                        </span>
                        {(p.plan_id === 'pass' || p.plan_id === 'pro') && (
                          <button
                            type="button"
                            onClick={() => handleRenew(p.plan_id as 'pass' | 'pro')}
                            className="text-[11px] font-bold px-3 py-1.5 rounded-full border border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition"
                          >
                            Perpanjang
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
              </>
            )}
          </>
      </main>

      <Footer />
    </div>
  );
}

export default function KasirPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Memuat…</div>}>
      <KasirContent />
    </Suspense>
  );
}
