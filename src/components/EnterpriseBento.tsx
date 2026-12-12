'use client';

import React from 'react';
import { 
  ShieldCheck, 
  FileCheck2, 
  Lock, 
  Coins
} from 'lucide-react';
import { SpotlightCard } from '@/components/SpotlightCard';
import { useScrollReveal } from '@/hooks/useScrollReveal';

export function EnterpriseBento() {
  const { ref, isVisible } = useScrollReveal({ threshold: 0.1 });

  return (
    <section className="py-24 bg-white dark:bg-slate-950 relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      {/* Subtle Refractive Ambient Backlight */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-sky-100/30 via-indigo-50/20 to-purple-100/20 dark:from-indigo-950/25 dark:via-sky-950/15 dark:to-transparent blur-3xl rounded-full pointer-events-none -z-10 animate-aurora" />

      <div 
        ref={ref}
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold mb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Arsitektur &amp; Kepatuhan Standar Indonesia</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white mb-4 tracking-tight">
            Mengapa Otomasi BikinKilat Berbeda Dari AI Biasa?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
            AI umum hanya mencetak teks mentah tanpa format yang membutuhkan penataan manual berjam-jam. BikinKilat langsung merakit draf dokumen biner terstruktur (.pptx, .docx, .xlsx) mengikuti tata naskah dan acuan teknis umum di Indonesia.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          
          {/* Bento 1 (Large - Spans 2 cols on md/lg) */}
          <SpotlightCard
            spotlightColor="rgba(99, 102, 241, 0.12)"
            enableTilt={true}
            className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-7 sm:p-8 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400/60 dark:hover:border-indigo-500/60 shadow-xs hover:shadow-lg flex flex-col justify-between group"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800 flex items-center justify-center mb-5 shadow-2xs group-hover:scale-105 transition-transform duration-200">
                <FileCheck2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                Output Binary Asli
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1 mb-3">
                Langsung Menghasilkan Berkas Asli (.pptx, .docx, .xlsx, .pdf)
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                Bukan sekadar salin-tempel teks dari jendela chat. Anda langsung mengunduh berkas PowerPoint 16:9 dengan naskah presenter, dokumen Word berstandar margin rapi dengan daftar isi otomatis, atau lembar kerja Excel dengan formula aktif.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-center hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">.PPTX</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Editable Slides 16:9</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-center hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">.DOCX</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Tata Naskah Baku</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-center hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">.XLSX</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Formula Dinamis Aktif</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-center hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">.PDF</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Vektor Resolusi Tinggi</div>
              </div>
            </div>
          </SpotlightCard>

          {/* Bento 2 (1 col) */}
          <SpotlightCard
            spotlightColor="rgba(16, 185, 129, 0.12)"
            enableTilt={true}
            className="bg-white dark:bg-slate-900 rounded-2xl p-7 sm:p-8 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-400/60 dark:hover:border-emerald-500/60 shadow-xs hover:shadow-lg flex flex-col justify-between group"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-800 flex items-center justify-center mb-5 shadow-2xs group-hover:scale-105 transition-transform duration-200">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                Acuan Teknis &amp; Standar
              </span>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1 mb-3">
                Mengacu Pedoman &amp; Regulasi Indonesia
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Generator diprogram dengan struktur acuan resmi: Kurikulum Merdeka Kemendikbudristek, Faraidh KHI Inpres No. 1/1991, dan standar foto BKN SSCASN. Wajib ditinjau kembali sebelum pengajuan resmi.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Draf Terstruktur &amp; Siap Telaah</span>
            </div>
          </SpotlightCard>

          {/* Bento 3 (1 col) */}
          <SpotlightCard
            spotlightColor="rgba(245, 158, 11, 0.12)"
            enableTilt={true}
            className="bg-white dark:bg-slate-900 rounded-2xl p-7 sm:p-8 border border-slate-200/90 dark:border-slate-800 hover:border-amber-400/60 dark:hover:border-amber-500/60 shadow-xs hover:shadow-lg flex flex-col justify-between group"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200/70 dark:border-amber-800 flex items-center justify-center mb-5 shadow-2xs group-hover:scale-105 transition-transform duration-200">
                <Coins className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                Alokasi Akses Terpadu
              </span>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1 mb-3">
                5 Kuota Gratis Setiap Hari di 9 Subdomain
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Paket Gratis memberi 5 kuota setiap hari. Cukup login sekali dengan akun Google, kuota otomatis aktif dan dapat digunakan di slide, modul ajar, CV, RAB, hingga pasfoto tanpa registrasi ulang. Butuh lebih banyak? Kilat Pass dan Kilat Pro tersedia di halaman Kasir.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Otomatis terisi ulang setiap 00:00 WIB tanpa biaya.</span>
            </div>
          </SpotlightCard>

          {/* Bento 4 (Large - Spans 2 cols on md/lg) */}
          <SpotlightCard
            spotlightColor="rgba(99, 102, 241, 0.12)"
            enableTilt={true}
            className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-7 sm:p-8 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400/60 dark:hover:border-indigo-500/60 shadow-xs hover:shadow-lg flex flex-col justify-between group"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-6 shadow-2xs group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                <Lock className="w-6 h-6 text-slate-700 dark:text-slate-300" />
              </div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Privasi &amp; Kedaulatan Data
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1 mb-3">
                Kepatuhan Prinsip UU PDP No. 27/2022
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                Data naskah dokumen diproses secara ephemeral di memori peladen untuk merender berkas dan dibersihkan otomatis. Menggunakan koneksi enterprise dengan kebijakan Zero-Training sehingga isi naskah Anda tidak pernah digunakan melatih model AI publik.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Enkripsi TLS 1.3 Terverifikasi</span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Zero Data Training Policy</span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Ephemeral Memory Isolation</span>
              </div>
            </div>
          </SpotlightCard>

        </div>

      </div>
    </section>
  );
}

export default EnterpriseBento;
