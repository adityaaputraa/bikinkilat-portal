'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Zap, 
  Coins, 
  PlusCircle, 
  RefreshCw, 
  ShieldCheck, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Copy, 
  Check, 
  ArrowLeft, 
  LogOut, 
  Layers,
  Sparkles,
  Lock,
  ArrowRight,
  Trash2,
  XCircle,
  AlertCircle,
  X
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { UpgradeModal } from '@/components/UpgradeModal';
import { supabase } from '@/lib/supabase';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';
import { AccountSecuritySection } from '@/components/AccountSecuritySection';
import { PersonalAccessTokenSection } from '@/components/PersonalAccessTokenSection';
import { DOCUMENT_COST_BREAKDOWN } from '@/lib/ecosystem';

interface SubscriptionInfo {
  plan: 'free' | 'pass' | 'pro';
  planLabel: string;
  status: string;
  statusLabel: string;
  currentPeriodEnd: string | null;
  trialEndsAt: string | null;
  trialDaysLeft: number | null;
  trialRemaining: number | null;
  isPaid: boolean;
  isActivePaid: boolean;
  isTrial: boolean;
  isCancelled: boolean;
}

interface TransactionItem {
  id: string;
  package_name?: string;
  raw_package_name?: string;
  amount_idr?: number;
  amount?: number;
  tokens_added?: number;
  status: string;
  created_at: string;
  qris_id?: string | null;
  qris_image_url?: string | null;
  checkout_url?: string | null;
}

export default function UserDashboardPage() {
  const { user, profile, tokens, plan, refreshTokens, signOut, openAuthModal, isLoading } = useAuth();
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  // Tampilan kuota: Pro (remaining null → sentinel) WAJIB "Tanpa batas".
  const quotaLabel = plan === 'pro' ? 'Tanpa batas' : `${tokens} Kuota`;
  const [quotaInfo, setQuotaInfo] = useState<{ planName: string | null; remaining: number | null } | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);
  const [isCancellingSub, setIsCancellingSub] = useState(false);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [isLoadingTx, setIsLoadingTx] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const [cancellingTxId, setCancellingTxId] = useState<string | null>(null);
  const [txActionMsg, setTxActionMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchTransactions(user.id);
      loadQuotaAndSubscription();
    }
  }, [user?.id]);

  const fetchTransactions = async (userId: string) => {
    setIsLoadingTx(true);
    try {
      const res = await fetch(`/api/transactions?userId=${encodeURIComponent(userId)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.transactions)) {
        setTransactions(data.transactions);
      }
    } catch (e) {
      console.warn('Failed to load user transactions:', e);
    } finally {
      setIsLoadingTx(false);
    }
  };

  const getAccessToken = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    return sessionData?.session?.access_token || null;
  };

  const normalizePlan = (raw: any): 'free' | 'pass' | 'pro' => {
    const v = String(raw || '').toLowerCase();
    if (v.includes('pro')) return 'pro';
    if (v.includes('pass')) return 'pass';
    return 'free';
  };

  const planLabelOf = (plan: 'free' | 'pass' | 'pro') =>
    plan === 'pass' ? 'Kilat Pass' : plan === 'pro' ? 'Kilat Pro' : 'Gratis';

  interface QuotaDetail {
    planName: string | null;
    remaining: number | null;
    status: string | null;
    trialEndsAt: string | null;
    used: number | null;
    granted: number | null;
  }

  const fetchQuota = async (): Promise<QuotaDetail | null> => {
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/quota', token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      if (!res.ok) return null;
      const data = await res.json();
      const remaining =
        typeof data?.remaining === 'number' ? data.remaining
        : typeof data?.quota?.remaining === 'number' ? data.quota.remaining
        : typeof data?.balance === 'number' ? data.balance
        : typeof data?.tokens === 'number' ? data.tokens
        : null;
      const planName =
        typeof data?.plan_name === 'string' ? data.plan_name
        : typeof data?.plan === 'string' ? data.plan
        : typeof data?.package === 'string' ? data.package
        : typeof data?.quota?.plan === 'string' ? data.quota.plan
        : null;
      const detail: QuotaDetail = {
        planName,
        remaining,
        status: typeof data?.status === 'string' ? data.status : null,
        trialEndsAt: typeof data?.trial_ends_at === 'string' ? data.trial_ends_at : null,
        used: typeof data?.quota_used_this_period === 'number' ? data.quota_used_this_period : null,
        granted:
          typeof data?.quota_granted_this_period === 'number'
            ? data.quota_granted_this_period
            : null,
      };
      setQuotaInfo({ planName, remaining });
      return detail;
    } catch (e) {
      console.warn('Failed to load quota:', e);
      return null;
    }
  };

  // Perbaikan Bug 2: /api/subscriptions adalah sumber KEDUA. Bila endpoint
  // itu gagal / tidak mengembalikan langganan padahal /api/quota (sumber
  // tunggal kuota) menyatakan paket aktif/trial, seksi "Langganan Saya"
  // JANGAN diam-diam jatuh ke "Gratis" — turunkan tampilan dari kuota.
  const subscriptionFromQuota = (q: QuotaDetail): SubscriptionInfo => {
    const plan = normalizePlan(q.planName);
    const statusRaw = String(q.status || 'active').toLowerCase();
    const isTrial = statusRaw === 'trialing' || !!q.trialEndsAt;
    const trialDaysLeft = q.trialEndsAt
      ? Math.max(0, Math.ceil((new Date(q.trialEndsAt).getTime() - Date.now()) / 86400000))
      : null;
    const trialRemaining =
      q.granted !== null && q.used !== null
        ? Math.max(0, q.granted - q.used)
        : q.remaining;
    return {
      plan,
      planLabel: planLabelOf(plan),
      status: statusRaw,
      statusLabel: isTrial
        ? 'Trial'
        : statusRaw === 'past_due' || statusRaw === 'expiring' || statusRaw === 'expired'
        ? 'Akan berakhir'
        : 'Aktif',
      // Trial: akhir periode = akhir trial (dari gateway).
      currentPeriodEnd: q.trialEndsAt,
      trialEndsAt: q.trialEndsAt,
      trialDaysLeft,
      trialRemaining,
      isPaid: plan !== 'free',
      isActivePaid: plan !== 'free' && (statusRaw === 'active' || statusRaw === 'trialing'),
      isTrial,
      isCancelled: false,
    };
  };

  const loadQuotaAndSubscription = async () => {
    const [q, s] = await Promise.all([fetchQuota(), fetchSubscription()]);
    if (q && normalizePlan(q.planName) !== 'free' && (!s || s.plan === 'free')) {
      setSubscription(subscriptionFromQuota(q));
    }
  };

  const fetchSubscription = async (): Promise<SubscriptionInfo | null> => {
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/subscriptions', token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      if (!res.ok) {
        setSubscription(null);
        return null;
      }
      const data = await res.json();
      const raw = data?.subscription ?? data?.data ?? data;
      if (!raw || typeof raw !== 'object') {
        setSubscription(null);
        return null;
      }
      const plan = normalizePlan(raw.plan ?? raw.plan_id ?? raw.package ?? raw.plan_name);
      const statusRaw = String(raw.status || (plan === 'free' ? 'active' : 'active')).toLowerCase();
      const cancelAtPeriodEnd =
        raw.cancel_at_period_end === true || raw.cancelled === true || !!raw.cancelled_at;
      const isTrial = statusRaw === 'trialing' || !!raw.trial_ends_at || !!raw.trialEndsAt;
      const isCancelled = statusRaw === 'cancelled' || statusRaw === 'canceled' || cancelAtPeriodEnd;
      const statusLabel = isTrial
        ? 'Trial'
        : isCancelled
        ? 'Dibatalkan'
        : statusRaw === 'past_due' || statusRaw === 'expiring' || statusRaw === 'expired'
        ? 'Akan berakhir'
        : 'Aktif';
      const trialEndsAt: string | null = raw.trial_ends_at || raw.trialEndsAt || null;
      const trialDaysLeft = trialEndsAt
        ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / 86400000))
        : null;
      const q = raw.quota || raw.trial_quota || null;
      const trialRemaining =
        q && typeof q.granted === 'number' && typeof q.used === 'number'
          ? Math.max(0, q.granted - q.used)
          : typeof raw.quota_granted_this_period === 'number' &&
              typeof raw.quota_used_this_period === 'number'
            ? Math.max(0, raw.quota_granted_this_period - raw.quota_used_this_period)
            : null;
      const parsed: SubscriptionInfo = {
        plan,
        planLabel: planLabelOf(plan),
        status: statusRaw,
        statusLabel,
        currentPeriodEnd: raw.current_period_end || raw.currentPeriodEnd || raw.expires_at || null,
        trialEndsAt,
        trialDaysLeft,
        trialRemaining,
        isPaid: plan !== 'free',
        isActivePaid: plan !== 'free' && (statusRaw === 'active' || statusRaw === 'trialing') && !isCancelled,
        isTrial,
        isCancelled,
      };
      setSubscription(parsed);
      return parsed;
    } catch (e) {
      console.warn('Failed to load subscription:', e);
      setSubscription(null);
      return null;
    }
  };

  const formatDateId = (iso: string | null | undefined) =>
    iso
      ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—';

  const handleCancelSubscription = async () => {
    if (!window.confirm('Apakah Anda yakin ingin membatalkan langganan? Paket tetap aktif sampai akhir periode berjalan.')) return;
    setIsCancellingSub(true);
    setCancelMsg(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data?.error || 'Gagal membatalkan langganan.');
        return;
      }
      await fetchSubscription();
      const endDate = formatDateId(subscription?.currentPeriodEnd || data?.current_period_end || data?.subscription?.current_period_end);
      setCancelMsg(`Langganan dibatalkan. Paket tetap aktif sampai ${endDate}. Tidak ada perpanjangan berikutnya.`);
    } catch (e: any) {
      alert(e?.message || 'Terjadi gangguan jaringan.');
    } finally {
      setIsCancellingSub(false);
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshTokens();
    await loadQuotaAndSubscription();
    if (user?.id) {
      await fetchTransactions(user.id);
    }
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const handleCancelOrDeleteTx = async (txId: string, action: 'cancel' | 'delete') => {
    if (!user?.id) return;
    const confirmText = action === 'cancel'
      ? 'Apakah Anda yakin ingin membatalkan transaksi pembayaran QRIS ini?'
      : 'Apakah Anda yakin ingin menghapus transaksi ini dari riwayat?';
    
    if (!window.confirm(confirmText)) return;

    setCancellingTxId(txId);
    setTxActionMsg(null);
    try {
      const res = await fetch('/api/transactions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: txId,
          userId: user.id,
          action,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTxActionMsg(data.message || (action === 'delete' ? 'Transaksi berhasil dihapus.' : 'Transaksi berhasil dibatalkan.'));
        setTimeout(() => setTxActionMsg(null), 5000);
        await fetchTransactions(user.id);
      } else {
        alert(data.error || 'Gagal memproses transaksi.');
      }
    } catch (e: any) {
      alert(e.message || 'Terjadi gangguan jaringan.');
    } finally {
      setCancellingTxId(null);
    }
  };

  const handleCopyUserId = () => {
    if (!user?.id) return;
    navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleAccountDeleted = async () => {
    await signOut();
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  const displayName = profile?.name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Pengguna BikinKilat';
  const displayEmail = profile?.email || user?.email || '';
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;
  // Nama paket tampilan: trial WAJIB "Trial Kilat Pass" (bukan "Gratis").
  const displayPlanLabel = subscription
    ? subscription.isTrial
      ? `Trial ${subscription.planLabel}`
      : subscription.planLabel
    : quotaInfo?.planName
      ? planLabelOf(normalizePlan(quotaInfo.planName))
      : 'Gratis';

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Memuat Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col justify-between">
        {/* Minimal Nav */}
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between">
          <BrandLogo variant="horizontal" size="sm" href="/" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </header>

        {/* Login Gate Screen */}
        <div className="max-w-md mx-auto my-auto px-4 py-16 text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Akses Dashboard Pengguna
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              Silakan masuk dengan akun Google atau Email Anda untuk mengelola saldo kuota dan langganan, membuka studio 9 subdomain, dan melihat riwayat pembayaran Anda.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              href="/auth?returnUrl=/dashboard"
              className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
            >
              <span>Masuk Akun Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="inline-block text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline"
            >
              Kembali ke Beranda Utama
            </Link>
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border-b border-slate-200/80 dark:border-slate-800 shadow-[0_4px_24px_rgba(15,23,42,0.02)] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <BrandLogo variant="horizontal" badge="Dashboard" size="md" href="/" />
          </div>

          <div className="flex items-center gap-3">
            {/* Live Quota Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-slate-800 dark:text-white text-xs sm:text-sm font-bold shadow-xs">
              <Coins className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{quotaLabel}</span>
            </div>

            {/* Quick Quota Guide */}
            <button
              onClick={() => setIsUpgradeOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Lihat Paket</span>
            </button>

            {/* Global Theme Toggle */}
            <ThemeToggle />

            {/* Return to Home link */}
            <Link
              href="/"
              className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>

            {/* Sign Out */}
            <button
              onClick={signOut}
              title="Keluar dari akun"
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-800 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-10">
        
        {/* Welcome Banner & Profile Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* User Profile Card */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800 shadow-[0_4px_24px_rgba(15,23,42,0.02)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 transition-colors">
            <div className="flex items-center gap-4">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-200 dark:border-indigo-800 shadow-sm"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white font-extrabold text-2xl flex items-center justify-center shadow-sm">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {displayName}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Terverifikasi</span>
                  </span>
                  {user.email?.toLowerCase() === 'adityaarta085@gmail.com' && (
                    <a
                      href="https://admin.bikinkilat.web.id"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black shadow-xs transition"
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>Admin Command Center →</span>
                    </a>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {displayEmail}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate max-w-[180px] sm:max-w-xs">
                    ID: {user.id}
                  </span>
                  <button
                    onClick={handleCopyUserId}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs"
                    title="Salin ID Pengguna"
                  >
                    {copiedId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 border-t sm:border-t-0 pt-4 sm:pt-0 border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Konektivitas Cloud:
              </span>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-3 py-1 rounded-full">
                Sinkronisasi Akun Aktif
              </span>
            </div>
          </div>

          {/* Unified Wallet & Token Card */}
          <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 text-white rounded-3xl p-6 sm:p-8 border border-indigo-800/40 shadow-xl flex flex-col justify-between relative overflow-hidden">
            {/* Ambient Glow */}
            <div className="absolute top-0 right-0 w-36 h-36 bg-indigo-500/20 blur-2xl rounded-full pointer-events-none" />

            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                  Alokasi Kuota Terpadu
                </span>
                <button
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs transition"
                  title="Perbarui Kuota"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="flex items-baseline gap-2 mb-2">
                <Coins className="w-8 h-8 text-amber-400 fill-amber-400 shrink-0" />
                <span className="text-4xl sm:text-5xl font-black tracking-tight">
                  {quotaInfo !== null
                    ? quotaInfo.remaining === null
                      ? 'Tanpa batas'
                      : quotaInfo.remaining
                    : plan === 'pro'
                      ? 'Tanpa batas'
                      : tokens}
                </span>
                <span className="text-sm font-semibold text-indigo-200">Kuota</span>
              </div>
              <p className="text-xs font-bold text-indigo-200 mb-1">
                Paket {displayPlanLabel}
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed font-normal">
                Bisa digunakan di seluruh 9 layanan dokumen. Kuota gratis 5 Kuota terisi kembali setiap pukul 00:00 WIB.
              </p>
            </div>

            <div className="pt-6">
              <Link
                href="/kapasitas"
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Panduan Kapasitas &amp; Kuota Harian</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Langganan Saya */}
        <section className="bg-white dark:bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,23,42,0.02)] transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4" />
                <span>Langganan Saya</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Paket {displayPlanLabel}
              </h2>
            </div>
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold border self-start sm:self-auto ${
              subscription?.statusLabel === 'Aktif'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                : subscription?.statusLabel === 'Trial'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
            }`}>
              {subscription?.statusLabel || 'Aktif'}
            </span>
          </div>

          {cancelMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-3">
              <span>{cancelMsg}</span>
              <button type="button" onClick={() => setCancelMsg(null)} className="underline text-xs shrink-0">
                Tutup
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs mb-5">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Paket</span>
              <span className="font-bold text-slate-900 dark:text-white text-sm">{displayPlanLabel}</span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Berakhir</span>
              <span className="font-bold text-slate-900 dark:text-white text-sm">
                {subscription?.isPaid ? formatDateId(subscription.currentPeriodEnd) : '—'}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                {subscription?.isTrial ? 'Sisa Trial' : 'Sisa Kuota'}
              </span>
              <span className="font-bold text-slate-900 dark:text-white text-sm">
                {subscription?.isTrial
                  ? `${subscription.trialDaysLeft ?? '—'} hari${subscription.trialRemaining !== null ? ` • ${subscription.trialRemaining} kuota` : ''}`
                  : quotaInfo !== null
                  ? quotaInfo.remaining === null
                    ? 'Tanpa batas'
                    : `${quotaInfo.remaining} kuota`
                  : plan === 'pro'
                    ? 'Tanpa batas'
                    : `${tokens} kuota`}
              </span>
            </div>
          </div>

          {subscription?.isTrial && (
            <div className="mb-5 p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-indigo-900 dark:text-indigo-200 font-semibold text-center sm:text-left">
                Tingkatkan sebelum trial berakhir — {subscription.trialDaysLeft ?? '—'} hari lagi.
              </p>
              <Link
                href="/kasir"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition shrink-0"
              >
                Tingkatkan Sekarang
              </Link>
            </div>
          )}

          {(!subscription || subscription.plan === 'free') && (
            <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/kasir?plan=pass"
                className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition text-center"
              >
                <span className="block font-bold text-slate-900 dark:text-white text-sm">Langganan Kilat Pass — Rp 19.000/bulan</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">600 kuota/bulan, tanpa watermark</span>
              </Link>
              <Link
                href="/kasir?plan=pro"
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-center"
              >
                <span className="block font-bold text-slate-900 dark:text-white text-sm">Kilat Pro — Rp 49.000/bulan</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Kuota tanpa batas, fair-use 2.000 kuota/bulan</span>
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/kasir"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition flex items-center gap-2"
            >
              <span>Lihat Paket &amp; Upgrade</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            {subscription?.isActivePaid && (
              <button
                type="button"
                onClick={handleCancelSubscription}
                disabled={isCancellingSub}
                className="px-5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 font-bold text-xs transition disabled:opacity-50"
              >
                {isCancellingSub ? 'Membatalkan...' : 'Batalkan Langganan'}
              </button>
            )}
          </div>
        </section>

        {/* 9 Subdomain Micro-SaaS Launcher */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
                <Layers className="w-4 h-4" />
                <span>Pusat 9 Layanan Dokumen</span>
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                9 Studio Dokumen Siap Pakai
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Alokasi {plan === 'pro' ? 'kuota tanpa batas' : `${tokens} kuota`} Anda otomatis tersinkronisasi di setiap studio di bawah ini.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {DOCUMENT_COST_BREAKDOWN.map((app) => (
              <div
                key={app.id}
                className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,23,42,0.02)] hover:border-indigo-500/50 dark:hover:border-indigo-500/50 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800 px-2 py-0.5 rounded-md">
                      {app.category}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Siap Produksi
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {app.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
                    {app.tagline}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {app.outputFormats.map((fmt) => (
                      <span
                        key={fmt}
                        className="text-[10px] font-mono font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md border border-slate-200 dark:border-slate-700"
                      >
                        {fmt}
                      </span>
                    ))}
                  </div>
                </div>

                <a
                  href={`https://${app.subdomain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs transition flex items-center justify-center gap-2 group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-indigo-600"
                >
                  <span>Buka Studio {app.name.split(' ')[0]}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Account Security & Authentication Section (2FA TOTP, Password, Email, Delete Account) */}
        <AccountSecuritySection user={user} onAccountDeleted={handleAccountDeleted} />

        {/* Universal Access Token for Gemini Canvas & External Ecosystem Apps */}
        <PersonalAccessTokenSection user={user} />

        {/* Transaction History Section */}
        <section id="riwayat" className="bg-white dark:bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,23,42,0.02)] transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
                <Clock className="w-4 h-4" />
                <span>Status Alokasi Kuota</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Alokasi Layanan Publik &amp; Aktivitas
              </h3>
            </div>
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          </div>

          {/* Action Notification */}
          {txActionMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{txActionMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setTxActionMsg(null)}
                className="underline text-xs"
              >
                Tutup
              </button>
            </div>
          )}

          {isLoadingTx ? (
            <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Memuat riwayat transaksi Anda...</span>
            </div>
          ) : transactions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="pb-3 px-3">Tanggal</th>
                    <th className="pb-3 px-3">Paket Kuota</th>
                    <th className="pb-3 px-3">Nominal Bayar</th>
                    <th className="pb-3 px-3">Token</th>
                    <th className="pb-3 px-3 text-center">Status</th>
                    <th className="pb-3 px-3 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                        {new Date(tx.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200">
                        {tx.package_name || 'Top-Up Token'}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        Rp {(tx.amount_idr || tx.amount || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-extrabold text-amber-600 dark:text-amber-400">
                          <Coins className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          +{tx.tokens_added || 0}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          tx.status === 'paid' || tx.status === 'success' || tx.status === 'completed'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                            : tx.status === 'pending'
                            ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                        }`}>
                          {tx.status === 'paid' || tx.status === 'success' || tx.status === 'completed' ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Sukses</span>
                            </>
                          ) : tx.status === 'pending' ? (
                            <>
                              <Clock className="w-3 h-3" />
                              <span>Menunggu Bayar</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" />
                              <span>Dibatalkan</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {tx.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              disabled={cancellingTxId === tx.id}
                              onClick={() => handleCancelOrDeleteTx(tx.id, 'cancel')}
                              className="px-2 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-[11px] transition flex items-center gap-1 min-h-[32px] disabled:opacity-50"
                              title="Batalkan Transaksi Ini"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Batalkan</span>
                            </button>

                            <button
                              type="button"
                              disabled={cancellingTxId === tx.id}
                              onClick={() => handleCancelOrDeleteTx(tx.id, 'delete')}
                              className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/60 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition min-h-[32px] min-w-[32px] flex items-center justify-center disabled:opacity-50"
                              title="Hapus dari Riwayat"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : tx.status === 'cancelled' ? (
                          <div className="inline-flex items-center gap-1 justify-end">
                            <button
                              type="button"
                              disabled={cancellingTxId === tx.id}
                              onClick={() => handleCancelOrDeleteTx(tx.id, 'delete')}
                              className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/60 text-slate-600 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 font-bold text-[11px] transition flex items-center gap-1 min-h-[32px]"
                              title="Hapus dari Riwayat"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] font-medium">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
              <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Status Layanan Publik Aktif</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto mb-4">
                Paket Gratis memberi 5 kuota setiap hari. Riwayat pembayaran langganan Anda akan tampil di sini setelah berlangganan.
              </p>
              <Link
                href="/kapasitas"
                className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-xs hover:bg-indigo-700 transition"
              >
                Lihat Panduan Kapasitas Lengkap
              </Link>
            </div>
          )}
        </section>

        {/* Security & Data Privacy Notice */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div>
              <span className="font-bold text-slate-900 dark:text-white block">
                Keamanan & Perlindungan Data Pribadi
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Sistem BikinKilat mematuhi UU PDP No. 27/2022 dengan enkripsi TLS 1.3 dan zero data retention.
              </span>
            </div>
          </div>
          <Link
            href="/kebijakan-privasi"
            className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline shrink-0"
          >
            Pelajari Kebijakan Privasi
          </Link>
        </div>

      </main>

      <Footer />

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
      />
    </div>
  );
}
