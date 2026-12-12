'use client';

import React from 'react';
import Link from 'next/link';
import { X, Coins, Sparkles, RefreshCw, ArrowRight, LogIn, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

interface QuotaInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Modal info kuota (perbaikan Bug 3 — Fase 4): dibuka dari pil kuota di
// navbar. Menampilkan paket + sisa kuota dari gateway (satu-satunya sumber
// kebenaran) dan tombol upgrade ke /kasir. Modal ini TIDAK membuka
// /kapasitas dan TIDAK menavigasi ke mana pun saat dibuka.
export function QuotaInfoModal({ isOpen, onClose }: QuotaInfoModalProps) {
  const { user, quota, plan, refreshQuota, isLoading } = useAuth();
  const [isRetrying, setIsRetrying] = React.useState(false);

  if (!isOpen) return null;

  const formatDateId = (iso: string | null | undefined) =>
    iso
      ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—';

  const isTrial = quota?.status === 'trialing' || !!quota?.trialEndsAt;
  const planDisplay =
    plan === 'pass'
      ? isTrial
        ? 'Trial Kilat Pass'
        : 'Kilat Pass'
      : plan === 'pro'
        ? 'Kilat Pro'
        : 'Gratis';

  const handleRetry = async () => {
    setIsRetrying(true);
    await refreshQuota();
    setIsRetrying(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quota-modal-title"
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 flex items-center justify-center border border-amber-400/30 text-amber-300">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <h2 id="quota-modal-title" className="text-sm font-bold">
                Sisa Kuota Anda
              </h2>
              <p className="text-[10px] text-indigo-200">
                Kuota terpadu untuk 9 layanan dokumen
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-white"
            aria-label="Tutup modal"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {!user ? (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Masuk untuk mengaktifkan kuota — pengguna baru mendapat trial 7 hari Kilat Pass
                (140 kuota), lalu Gratis 5 kuota/hari.
              </p>
              <Link
                href="/auth"
                onClick={onClose}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk Akun</span>
              </Link>
            </>
          ) : isLoading ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Memuat status kuota...</span>
            </div>
          ) : !quota ? (
            <>
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 dark:text-amber-200 font-semibold leading-relaxed">
                  Layanan kuota tidak dapat dihubungi. Coba lagi.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                disabled={isRetrying}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>Coba Lagi</span>
              </button>
            </>
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                  {plan === 'pro' || quota.remaining === null ? 'Tanpa batas' : quota.remaining}
                </span>
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Kuota</span>
              </div>

              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                  <dt className="font-bold text-slate-400 uppercase tracking-wider text-[11px]">Paket</dt>
                  <dd className="font-bold text-slate-900 dark:text-white text-sm">{planDisplay}</dd>
                </div>
                {typeof quota.used === 'number' && typeof quota.granted === 'number' && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                    <dt className="font-bold text-slate-400 uppercase tracking-wider text-[11px]">
                      Terpakai periode ini
                    </dt>
                    <dd className="font-bold text-slate-900 dark:text-white text-sm">
                      {quota.used} / {quota.granted} kuota
                    </dd>
                  </div>
                )}
                {isTrial && quota.trialEndsAt && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800">
                    <dt className="font-bold text-indigo-400 uppercase tracking-wider text-[11px]">
                      Trial berakhir
                    </dt>
                    <dd className="font-bold text-indigo-900 dark:text-indigo-200 text-sm">
                      {formatDateId(quota.trialEndsAt)}
                    </dd>
                  </div>
                )}
                {plan === 'free' && quota.nextResetAt && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                    <dt className="font-bold text-slate-400 uppercase tracking-wider text-[11px]">
                      Reset berikutnya
                    </dt>
                    <dd className="font-bold text-slate-900 dark:text-white text-sm">00:00 WIB</dd>
                  </div>
                )}
              </dl>

              <Link
                href="/kasir"
                onClick={onClose}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Upgrade Paket</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleRetry}
                disabled={isRetrying}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>Perbarui Kuota</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default QuotaInfoModal;
