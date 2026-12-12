'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { 
  Coins, 
  Zap, 
  PlusCircle, 
  User, 
  LogOut, 
  ChevronDown, 
  LayoutDashboard,
  Layers,
  Sparkles,
  Menu,
  X,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BrandLogo } from '@/components/BrandLogo';
import { NotificationCenter } from '@/components/NotificationCenter';
import { QuotaInfoModal } from '@/components/QuotaInfoModal';

interface NavbarProps {
  tokens?: number;
  onOpenCashier?: () => void;
}

export function Navbar({ tokens: propTokens, onOpenCashier }: NavbarProps) {
  const { user, profile, tokens: authTokens, plan, signOut } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isQuotaModalOpen, setIsQuotaModalOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeTokens = typeof propTokens === 'number' ? propTokens : authTokens;
  // Tampilan kuota: Pro (remaining null → sentinel) WAJIB "Tanpa batas",
  // bukan angka sentinel. Angka berasal dari kuota langganan (gateway),
  // bukan users.tokens (selalu 0 di v3.0.0).
  const quotaLabel = plan === 'pro' ? 'Tanpa batas' : `${activeTokens} Kuota`;
  const quotaLabelHarian = plan === 'pro' ? 'Tanpa batas' : `${activeTokens} Kuota Harian`;

  // Track scroll position for dynamic glass navbar blur
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenCashier = () => {
    if (!user) {
      window.location.href = '/auth?returnUrl=/kasir';
      return;
    }
    window.location.href = '/kasir';
  };

  const displayName = profile?.name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Pengguna';
  const displayEmail = profile?.email || user?.email || '';
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;

  return (
    <header className={`sticky top-0 z-40 backdrop-blur-2xl transition-all duration-300 ${
      isScrolled
        ? 'bg-white/95 dark:bg-slate-900/95 border-b border-slate-200/90 dark:border-slate-800 shadow-[0_4px_24px_rgba(15,23,42,0.06)]'
        : 'bg-white/80 dark:bg-slate-900/80 border-b border-slate-200/50 dark:border-slate-800/60 shadow-none'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Desktop Navigation */}
        <div className="flex items-center gap-6 lg:gap-8">
          <BrandLogo variant="horizontal" badge="Portal Ekosistem" size="md" href="/" />

          {/* Center Nav Links */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-xs lg:text-sm font-semibold text-slate-600 dark:text-slate-300">
            <Link href="/#layanan" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">
              9 Layanan
            </Link>
            <Link href="/#alur" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">
              Cara Kerja
            </Link>
            <Link href="/kapasitas" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">
              Panduan Kuota
            </Link>
            <Link href="/transparansi" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap text-emerald-600 dark:text-emerald-400 font-bold">
              Transparansi
            </Link>
            <Link href="/#faq" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">
              Tanya Jawab
            </Link>
            {user && (
              <Link 
                href="/dashboard" 
                className="hidden xl:flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition whitespace-nowrap"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
            )}
          </nav>
        </div>

        {/* Right Section: Tokens, Theme & Auth */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* User Wallet Badge: hidden on phone, visible on sm+ */}
          {/* Perbaikan Bug 3: pil kuota adalah TOMBOL yang membuka modal kuota,
              bukan lagi link ke /kapasitas. */}
          <button
            type="button"
            onClick={() => setIsQuotaModalOpen(true)}
            className="hidden sm:flex items-center gap-1.5 lg:gap-2 px-2.5 lg:px-3 py-1.5 bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-full text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 active:scale-95 transition-all duration-200 whitespace-nowrap"
            title="Lihat sisa kuota & paket Anda"
            aria-label="Lihat sisa kuota & paket Anda"
          >
            <Coins className="w-3.5 h-3.5 text-amber-500 fill-amber-500 hover:rotate-12 transition-transform" />
            <span>{user ? quotaLabel : '0 Kuota'}</span>
          </button>

          {/* Top-up Button: hidden on small screens, visible on lg+ */}
          <button
            onClick={handleOpenCashier}
            className="relative overflow-hidden hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 active:bg-indigo-800 text-white rounded-xl text-xs lg:text-sm font-bold shadow-xs hover:shadow transition-all duration-200 ring-1 ring-indigo-500/20 whitespace-nowrap"
          >
            <div className="absolute inset-0 -translate-x-full animate-shimmer-sweep bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{user ? "Lihat Paket" : "Klaim Kuota"}</span>
          </button>

          {/* Notification Center: visible on all viewports */}
          <NotificationCenter />

          {/* Global Dark Mode Switch (Desktop only; mobile uses bottom dock) */}
          <div className="hidden md:flex items-center">
            <ThemeToggle />
          </div>

          {/* User Auth Section (Desktop only; mobile uses drawer) */}
          {user ? (
            <div className="relative hidden md:block" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition"
                aria-expanded={isDropdownOpen}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="w-7 h-7 lg:w-8 lg:h-8 rounded-full object-cover border border-indigo-200 dark:border-indigo-800"
                  />
                ) : (
                  <div className="w-7 h-7 lg:w-8 lg:h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="hidden xl:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-none truncate max-w-[100px]">
                    {displayName}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* Dropdown Menu */}
              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-2 z-50 animate-in fade-in-50 zoom-in-95">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{displayName}</p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{displayEmail}</p>
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                      <Coins className="w-3 h-3 text-amber-600 fill-amber-600" />
                      <span>{quotaLabelHarian}</span>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/dashboard"
                      onClick={() => setIsDropdownOpen(false)}
                      className="w-full text-left px-3 py-2 text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg flex items-center gap-2 font-bold transition"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Buka Dashboard Lengkap</span>
                    </Link>
                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        setIsQuotaModalOpen(true);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 transition"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Info Alokasi Kuota Harian</span>
                    </button>
                    <Link
                      href="/dashboard"
                      onClick={() => setIsDropdownOpen(false)}
                      className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 transition"
                    >
                      <Zap className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Status Alokasi Kuota</span>
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        signOut();
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg flex items-center gap-2 transition"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-500" />
                      <span>Keluar dari Akun</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/auth"
              className="hidden md:flex items-center gap-2 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 active:bg-black dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Masuk</span>
            </Link>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden flex items-center justify-center p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition min-h-[44px] min-w-[44px]"
            aria-label={isMobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl px-4 py-4 space-y-4 animate-in fade-in slide-in-from-top-2">
          {/* User Profile Card (if logged in) or Login Action (if guest) */}
          {user ? (
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-3">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="w-10 h-10 rounded-full object-cover border border-indigo-200 dark:border-indigo-800"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white font-bold text-sm flex items-center justify-center">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
                    {displayName}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                    {displayEmail}
                  </span>
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    <Coins className="w-3 h-3 fill-amber-500" />
                    <span>{plan === 'pro' ? 'Tanpa batas' : `${activeTokens} Kuota Aktif`}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  signOut();
                }}
                className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                title="Keluar dari akun"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2.5 p-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold text-xs shadow-sm transition"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Masuk dengan Google (5 Kuota Harian)</span>
            </Link>
          )}

          {/* Mobile Nav Links */}
          <nav className="flex flex-col space-y-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <Link
              href="/#layanan"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>9 Layanan Cerdas</span>
            </Link>
            <Link
              href="/#alur"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Cara Kerja 3 Langkah</span>
            </Link>
            <Link
              href="/kapasitas"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <Coins className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>Panduan Kapasitas &amp; Kuota</span>
            </Link>
            <Link
              href="/transparansi"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition text-emerald-600 dark:text-emerald-400 font-bold"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Pusat Transparansi Layanan</span>
            </Link>
            <Link
              href="/#faq"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <Zap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Tanya Jawab (FAQ)</span>
            </Link>
            {user && (
              <Link
                href="/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-300 font-bold transition"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard Akun Lengkap</span>
              </Link>
            )}
          </nav>

          {/* Mobile CTA */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                handleOpenCashier();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-sm font-bold shadow-xs transition"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{user ? "Lihat Paket & Kuota" : "Masuk Akun (5 Kuota Harian)"}</span>
            </button>
          </div>
        </div>
      )}
      {/* Modal info kuota — dibuka dari pil kuota (Bug 3) */}
      <QuotaInfoModal isOpen={isQuotaModalOpen} onClose={() => setIsQuotaModalOpen(false)} />
    </header>
  );
}

export default Navbar;

// Subdomain link: slide.bikinkilat.web.id

// Subdomain link: modul.bikinkilat.web.id

// Subdomain link: cv.bikinkilat.web.id

// Subdomain link: rab.bikinkilat.web.id

// Subdomain link: surat.bikinkilat.web.id

// Subdomain link: waris.bikinkilat.web.id

// Subdomain link: proposal.bikinkilat.web.id

// Subdomain link: pasfoto.bikinkilat.web.id
