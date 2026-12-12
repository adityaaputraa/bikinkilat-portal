'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Coins, 
  CheckCircle2, 
  Sparkles, 
  ArrowLeft, 
  Clock, 
  Presentation, 
  BookOpen, 
  FileText, 
  Calculator, 
  Scale, 
  FileCheck, 
  Camera, 
  TrendingUp,
  ShieldCheck,
  Lock,
  FileSpreadsheet,
  Award,
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/lib/auth-context';
import { DOCUMENT_COST_BREAKDOWN } from '@/lib/ecosystem';

// Daftar tampil halaman ini: hanya id + nama tampil + deskripsi + ikon.
// Biaya kuota, format, dan URL TIDAK di-hardcode di sini — semuanya dibaca dari
// DOCUMENT_COST_BREAKDOWN (satu sumber kebenaran, src/lib/ecosystem.ts).
const TOOLS_LIST = [
  {
    id: '02-slide',
    name: 'Slide & Makalah',
    icon: Presentation,
    desc: 'Draf presentasi 16:9 widescreen & naskah makalah ilmiah',
  },
  {
    id: '03-modul',
    name: 'Modul Ajar Guru',
    icon: BookOpen,
    desc: 'RPP Kurikulum Merdeka, LKPD, rubrik asesmen, bank soal HOTS',
  },
  {
    id: '04-cv',
    name: 'Resume Standar ATS',
    icon: FileText,
    desc: 'Resume ramah parser sistem ATS dan surat lamaran kerja',
  },
  {
    id: '05-rab',
    name: 'Kalkulator RAB Anggaran',
    icon: Calculator,
    desc: 'Perhitungan estimasi biaya konstruksi, renovasi, & event',
  },
  {
    id: '06-surat',
    name: 'Surat Kontrak & Somasi',
    icon: Scale,
    desc: 'Draf perjanjian kerja, sewa menyewa, SPK, dan somasi resmi',
  },
  {
    id: '07-waris',
    name: 'Kalkulator Faraidh Waris',
    icon: FileCheck,
    desc: 'Simulasi pembagian hak waris sesuai Kompilasi Hukum Islam (KHI)',
  },
  {
    id: '08-proposal',
    name: 'Proposal Usaha & KUR',
    icon: TrendingUp,
    desc: 'Business plan perbankan, permohonan KUR UMKM, proposal sponsor',
  },
  {
    id: '09-pasfoto',
    name: 'Studio Pasfoto CPNS',
    icon: Camera,
    desc: 'Jas formal, kemeja putih, latar merah/biru, lembar cetak 4R',
  },
];

export default function KapasitasPage() {
  const { user, tokens, openAuthModal, signInWithGoogle } = useAuth();

  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (e) {
      console.error('Login error:', e);
      openAuthModal();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full space-y-8">
        {/* Navigation & Status Badge */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>

          <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>5 Kuota Gratis Setiap Hari</span>
          </div>
        </div>

        {/* Minimal Header */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Panduan Kapasitas &amp; Kuota
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
            BikinKilat memakai sistem kuota agar layanan tetap cepat dan stabil untuk semua pengguna. Setiap dokumen yang dibuat memakai sejumlah kuota sesuai layanannya. Halaman ini menjelaskan cara kerja kuota dan cara mendapatkan kuota lebih banyak.
          </p>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Kuota & Fair-Use Policy (6 Cols) */}
          <div className="lg:col-span-6 space-y-6">
            {/* Quota Balance Card */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 flex items-center justify-center text-amber-500">
                    <Coins className="w-6 h-6 fill-amber-400" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Status Akun Anda
                    </span>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate max-w-[240px]">
                      {user ? user.email : 'Pengunjung Tamu'}
                    </h2>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-3xl sm:text-4xl font-black font-mono text-slate-900 dark:text-white">
                    {user ? tokens : 0}
                  </div>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block">
                    {user ? 'Kuota Tersedia Hari Ini' : '0 Kuota Aktif'}
                  </span>
                </div>
              </div>

              {/* Status Reset Info */}
              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 flex items-start gap-3 text-xs">
                <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-indigo-950 dark:text-indigo-200">
                    Pembaruan Otomatis Setiap Malam (00:00 WIB)
                  </p>
                  <p className="text-indigo-900/80 dark:text-indigo-300/80 leading-relaxed">
                    Setiap hari tepat pukul 00:00 WIB (Tengah Malam), sistem otomatis mengisi ulang alokasi akun Anda kembali menjadi <strong>5 kuota</strong> tanpa dipungut biaya sepeser pun.
                  </p>
                </div>
              </div>

              {!user && (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5 text-center sm:text-left">
                    <span className="text-amber-900 dark:text-amber-200 font-bold block">
                      Aktifkan 5 Kuota Gratis Anda
                    </span>
                    <span className="text-amber-800/80 dark:text-amber-300/80 text-[11px] block">
                      Masuk dengan akun Google untuk mengaktifkan alokasi kuota harian.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shrink-0 transition"
                  >
                    Masuk Akun
                  </button>
                </div>
              )}
            </div>

            {/* Fair-Use Explanation FAQ */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-extrabold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                <HelpCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Panduan Pemanfaatan Wajar (Fair-Use Policy)</span>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">
                    Mengapa diberlakukan batas 5 kuota per hari?
                  </h3>
                  <p>
                    Sebagai layanan yang memproses dokumen untuk banyak pengguna, pembatasan 5 kuota gratis per hari bertujuan mencegah penyalahgunaan otomatis serta menjaga kecepatan pemrosesan bagi semua pengguna. Pengguna yang membutuhkan lebih banyak dapat berlangganan Kilat Pass atau Kilat Pro.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">
                    Apakah ada biaya tersembunyi atau pembelian kuota?
                  </h3>
                  <p>
                    Tidak ada biaya tersembunyi. Paket Gratis memberi 5 kuota setiap hari tanpa batas waktu. Kilat Pass (Rp 19.000/bulan) memberi 600 kuota/bulan tanpa watermark, dan Kilat Pro (Rp 49.000/bulan) memberi kuota tanpa batas dengan fair-use 2.000 kuota/bulan. Lihat halaman Kasir untuk berlangganan.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">
                    Bagaimana jika kuota harian saya habis hari ini?
                  </h3>
                  <p>
                    Anda dapat menunggu hingga pergantian hari pukul 00:00 WIB saat kuota gratis terisi kembali menjadi 5 kuota, atau berlangganan Kilat Pass atau Kilat Pro untuk kuota lebih besar.
                  </p>
                </div>
              </div>
            </div>

            {/* Butuh Kuota Lebih Banyak */}
            <div className="p-6 rounded-3xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 shadow-sm space-y-2">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Butuh kuota lebih banyak?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Kilat Pass (Rp 19.000/bulan) memberi 600 kuota/bulan tanpa watermark. Kilat Pro (Rp 49.000/bulan) memberi kuota tanpa batas dengan fair-use 2.000 kuota/bulan. Lihat halaman Kasir untuk berlangganan.
              </p>
              <Link
                href="/kasir"
                className="inline-block px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition"
              >
                Lihat Paket di Kasir
              </Link>
            </div>
          </div>

          {/* Right Column: Matriks Kebutuhan Kuota 9 Layanan (6 Cols) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Matriks Penggunaan 9 Layanan
              </span>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                100% Dokumen Siap Edit
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TOOLS_LIST.map((tool) => {
                const IconComp = tool.icon;
                // Biaya, format, dan URL dibaca dari satu sumber kebenaran.
                const costItem = DOCUMENT_COST_BREAKDOWN.find((doc) => doc.id === tool.id);
                return (
                  <a
                    key={tool.name}
                    href={costItem ? costItem.url : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition flex flex-col justify-between group shadow-2xs hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
                          <IconComp className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800">
                          {costItem ? `${costItem.tokenCost} Kuota` : '—'}
                        </span>
                      </div>
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight mb-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {tool.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {tool.desc}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>Format: {costItem ? costItem.outputFormats.join(', ') : '—'}</span>
                      <ExternalLink className="w-3 h-3 group-hover:text-indigo-500 transition-colors" />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4 Pilar Layanan Publik */}
        <section className="pt-6">
          <div className="text-center max-w-2xl mx-auto mb-6">
            <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-3 py-0.5 rounded-full">
              Prinsip Layanan Publik
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
              Komitmen Keterbukaan &amp; Bebas Biaya
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Gratis Setiap Hari, Upgrade Bila Butuh</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Paket Gratis memberi 5 kuota setiap hari untuk semua layanan. Bila kebutuhan bertambah, Kilat Pass dan Kilat Pro tersedia tanpa kontrak jangka panjang.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Format Asli Siap Edit</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Unduhan langsung berupa berkas standar perkantoran (.docx, .pptx, .xlsx) ekspor tanpa watermark tersedia di paket berbayar.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Privasi Berstandar UU PDP</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Naskah diproses sementara di memori peladen terisolasi dan tidak pernah dimanfaatkan untuk melatih kecerdasan buatan umum.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Standar Tata Naskah RI</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Struktur dokumen diprogram taat acuan Kurikulum Merdeka, Permen PU-PR, regulasi Faraidh KHI, dan standar SSCASN.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
