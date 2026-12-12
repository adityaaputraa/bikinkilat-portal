'use client';

import React from 'react';
import Link from 'next/link';
import { X, Sparkles, Check, ArrowRight, Zap } from 'lucide-react';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan?: 'pass' | 'pro' | null;
}

interface PlanOption {
  id: 'free' | 'pass' | 'pro';
  name: string;
  price: string;
  priceNote: string;
  quota: string;
  features: string[];
  badge?: string;
  note?: string;
  href?: string;
}

const PLAN_OPTIONS: PlanOption[] = [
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
    features: ['600 kuota dokumen per bulan', 'Tanpa watermark', 'Dukungan prioritas'],
    badge: 'Paling populer',
    note: 'Coba 7 hari gratis, tanpa kartu',
    href: '/kasir?plan=pass',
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
      'Dukungan prioritas',
    ],
    href: '/kasir?plan=pro',
  },
];

export function UpgradeModal({ isOpen, onClose, initialPlan }: UpgradeModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-modal-title"
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col transition-colors max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 flex items-center justify-center border border-amber-400/30 text-amber-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 id="upgrade-modal-title" className="text-sm font-bold">
                Pilih Paket Langganan
              </h2>
              <p className="text-[10px] text-indigo-200">
                Kuota lebih besar untuk kebutuhan dokumen Anda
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
        <div className="p-5 overflow-y-auto">
          <div className="grid gap-3 sm:grid-cols-3">
            {PLAN_OPTIONS.map((plan) => {
              const isHighlighted = initialPlan === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl border p-4 flex flex-col ${
                    isHighlighted
                      ? 'border-indigo-500 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {plan.badge && (
                    <span className="absolute -top-2.5 left-4 inline-flex items-center gap-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-0.5 shadow">
                      <Sparkles className="w-2.5 h-2.5" /> {plan.badge}
                    </span>
                  )}
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{plan.name}</h3>
                  <p className="mt-1.5">
                    <span className="text-xl font-black text-slate-900 dark:text-white">
                      {plan.price}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {' '}
                      {plan.priceNote}
                    </span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" /> {plan.quota}
                  </p>
                  <ul className="mt-3 space-y-1.5 flex-1">
                    {plan.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-px" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {plan.note && (
                    <p className="mt-3 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {plan.note}
                    </p>
                  )}
                  {plan.href && (
                    <Link
                      href={plan.href}
                      onClick={onClose}
                      className="mt-4 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <span>Pilih {plan.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-center text-[11px] text-slate-400">
            Pembayaran diproses secara aman melalui penyedia pembayaran resmi.
          </p>
        </div>
      </div>
    </div>
  );
}

export default UpgradeModal;
