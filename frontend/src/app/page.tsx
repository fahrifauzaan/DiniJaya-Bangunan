'use client';

import { formatRupiah } from '@/lib/api';
import { useSWRData } from '@/hooks/useSWRData';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { 
  Wallet, AlertTriangle, Truck, Box, TrendingUp, Users,
  CreditCard, ShoppingCart, ArrowUpRight, Package, RefreshCcw,
  Sparkles, Activity, Clock, Zap
} from 'lucide-react';

// Animated counter hook
function useAnimatedCounter(end: number, duration: number = 1200) {
  const [count, setCount] = useState(0);
  const prevEnd = useRef(0);

  useEffect(() => {
    if (end === prevEnd.current) return;
    prevEnd.current = end;
    
    const startVal = 0;
    const startTime = performance.now();

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(startVal + (end - startVal) * eased));
      if (progress < 1) requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }, [end, duration]);

  return count;
}

export default function Dashboard() {
  const { data: stats, isLoading, isRefreshing, error, refresh } = useSWRData<any>('getDashboardStats');
  const [greeting, setGreeting] = useState('');
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Selamat Pagi');
    else if (hour < 15) setGreeting('Selamat Siang');
    else if (hour < 18) setGreeting('Selamat Sore');
    else setGreeting('Selamat Malam');

    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('id-ID', { 
        hour: '2-digit', minute: '2-digit', second: '2-digit' 
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const animatedRevenue = useAnimatedCounter(stats?.todayRevenue || 0);
  const animatedAsset = useAnimatedCounter(stats?.totalAssetValue || 0);
  const animatedPiutang = useAnimatedCounter(stats?.totalPiutang || 0);
  const animatedTx = useAnimatedCounter(stats?.totalTransactions || 0, 800);

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto page-enter">
      
      {/* HEADER */}
      <header className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="animate-slide-down">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">👋</span>
            <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>{greeting}, Admin</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>Dashboard</h1>
          <div className="flex items-center gap-2 mt-1">
            <Clock className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>{currentTime}</p>
          </div>
        </div>
        <button onClick={refresh} disabled={isRefreshing}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 disabled:opacity-50 btn-ripple animate-slide-right"
          style={{ 
            background: 'var(--bg-input)', 
            border: '1px solid var(--border-secondary)', 
            color: 'var(--text-secondary)' 
          }}>
          <RefreshCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} /> 
          {isRefreshing ? 'Memperbarui...' : 'Refresh Data'}
        </button>
      </header>

      {/* Error Banner */}
      {error && !stats && (
        <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-300 px-5 py-3 rounded-2xl text-sm flex items-center gap-2 animate-slide-down">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>Gagal memuat: {error}</span>
          <button onClick={refresh} className="ml-auto text-xs underline">Coba Lagi</button>
        </div>
      )}

      {/* TOP STATS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {isLoading && !stats ? (
          <>{[...Array(4)].map((_, i) => <SkeletonCard key={i} delay={i} />)}</>
        ) : (
          <>
            <StatCard 
              icon={<Wallet className="w-5 h-5" />} 
              iconColor="#10B981" 
              label="Pendapatan Hari Ini" 
              value={formatRupiah(animatedRevenue)} 
              sub={`${stats?.todayTransactionCount || 0} Transaksi`} 
              delay={0}
            />
            <StatCard 
              icon={<Package className="w-5 h-5" />} 
              iconColor="#3B82F6" 
              label="Total Valuasi Gudang" 
              value={formatRupiah(animatedAsset)} 
              sub={`${stats?.totalSKU || 0} SKU Aktif`} 
              delay={1}
            />
            <StatCard 
              icon={<CreditCard className="w-5 h-5" />} 
              iconColor="#A855F7" 
              label="Total Piutang" 
              value={formatRupiah(animatedPiutang)} 
              sub="Belum lunas" 
              delay={2}
            />
            <StatCard 
              icon={<ShoppingCart className="w-5 h-5" />} 
              iconColor="#F59E0B" 
              label="Total Transaksi" 
              value={animatedTx.toLocaleString('id-ID')} 
              sub={formatRupiah(stats?.totalRevenueAllTime || 0)} 
              delay={3}
            />
          </>
        )}
      </div>

      {/* MAIN CONTENT: BENTO GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Transaksi Hari Ini */}
        <div className="lg:col-span-2 glass-card p-6 animate-slide-down stagger-2">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.12)' }}>
                <Activity className="w-4 h-4" style={{ color: '#6366F1' }} />
              </div>
              <h2 className="font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Transaksi Hari Ini</h2>
            </div>
            <div className="flex gap-2.5">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/15 rounded-xl">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">B2C: {stats?.todayB2C || 0}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/15 rounded-xl">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">B2B: {stats?.todayB2B || 0}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <MiniCard label="Tunai (Cash)" value={formatRupiah(stats?.todayRevenue || 0)} color="#10B981" />
            <MiniCard label="B2C Nota" value={`${stats?.todayB2C || 0} Nota`} color="#3B82F6" />
            <MiniCard label="B2B Nota" value={`${stats?.todayB2B || 0} Nota`} color="#A855F7" />
          </div>
        </div>

        {/* Piutang Jatuh Tempo */}
        <div className="glass-card p-6 animate-slide-down stagger-3" 
          style={{ borderColor: 'rgba(239,68,68,0.12)' }}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-500/12">
              <AlertTriangle className="w-4 h-4 text-red-500" />
            </div>
            <h2 className="text-red-600 dark:text-red-400 font-bold tracking-tight">
              Piutang Jatuh Tempo
            </h2>
          </div>
          <div className="text-3xl font-extrabold mb-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {formatRupiah(stats?.totalPiutangJatuhTempo || 0)}
          </div>
          <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>
            {stats?.piutangJatuhTempoCount || 0} termin dalam 3 hari ke depan
          </p>
          <Link href="/piutang" 
            className="inline-flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400 hover:text-red-500 font-semibold transition-all group">
            Lihat Detail 
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Stok Kritis */}
        <div className="glass-card p-6 animate-slide-down stagger-4">
          <div className="flex items-center gap-2.5 mb-4">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${(stats?.lowStockCount || 0) > 0 ? 'bg-amber-500/12' : 'bg-emerald-500/12'}`}>
              <Box className={`w-4 h-4 ${(stats?.lowStockCount || 0) > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
            </div>
            <h2 className="font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Peringatan Stok</h2>
          </div>
          <div className="text-4xl font-extrabold mb-2 tracking-tight animate-count-up" style={{ color: 'var(--text-primary)' }}>
            {stats?.lowStockCount || 0}
            <span className="text-base font-medium ml-2" style={{ color: 'var(--text-muted)' }}>SKU Kritis</span>
          </div>
          {stats?.lowStockItems && stats.lowStockItems.length > 0 ? (
            <div className="space-y-1.5 mt-4">
              {stats.lowStockItems.slice(0, 4).map((item: any, i: number) => (
                <div key={item.SKU_ID} 
                  className="flex items-center justify-between text-sm py-2 px-3 rounded-xl transition-all hover:bg-amber-500/5"
                  style={{ 
                    borderBottom: '1px solid var(--border-primary)',
                    animationDelay: `${i * 0.1}s`
                  }}>
                  <span style={{ color: 'var(--text-secondary)' }} className="truncate text-xs">{item.Nama_Barang}</span>
                  <span className="text-amber-600 dark:text-amber-400 font-mono text-xs ml-2 flex-shrink-0 font-semibold">
                    {item.Stok_Aktual_Base} / {item.Min_Stock_Alert}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm">
              <Sparkles className="w-4 h-4" />
              Semua stok aman
            </div>
          )}
        </div>

        {/* Armada */}
        <div className="glass-card p-6 animate-slide-down stagger-5">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-cyan-500/12">
              <Truck className="w-4 h-4 text-cyan-500" />
            </div>
            <h2 className="font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Armada Pengiriman</h2>
          </div>
          <div className="text-4xl font-extrabold mb-2 tracking-tight animate-count-up" style={{ color: 'var(--text-primary)' }}>
            {stats?.activeDeliveryCount || 0}
            <span className="text-base font-medium ml-2" style={{ color: 'var(--text-muted)' }}>Aktif</span>
          </div>
          <Link href="/pengiriman" 
            className="inline-flex items-center gap-1.5 text-sm text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 font-semibold transition-all mt-2 group">
            Kelola Pengiriman 
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Quick Access */}
        <div className="glass-card p-6 animate-slide-down stagger-6">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-indigo-500/12">
              <Zap className="w-4 h-4 text-indigo-500" />
            </div>
            <h2 className="font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Akses Cepat</h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <QuickBtn href="/pos" icon={<CreditCard className="w-4 h-4" />} label="Buka Kasir" color="#10B981" />
            <QuickBtn href="/barang" icon={<Package className="w-4 h-4" />} label="Master Barang" color="#3B82F6" />
            <QuickBtn href="/pelanggan" icon={<Users className="w-4 h-4" />} label="Pelanggan" color="#A855F7" />
            <QuickBtn href="/transaksi" icon={<TrendingUp className="w-4 h-4" />} label="Transaksi" color="#F59E0B" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, iconColor, label, value, sub, delay }: any) {
  return (
    <div className={`stat-card p-5 animate-slide-down stagger-${delay + 1}`}>
      <div 
        className="stat-icon w-11 h-11 rounded-xl flex items-center justify-center mb-3"
        style={{ background: `${iconColor}15`, color: iconColor }}
      >
        {icon}
      </div>
      <div className="text-[11px] mb-1.5 font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</div>
      <div className="text-xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>{value}</div>
      <div className="text-xs mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>{sub}</div>
    </div>
  );
}

function SkeletonCard({ delay }: { delay: number }) {
  return (
    <div className={`stat-card p-5 stagger-${delay + 1}`} style={{ animationName: 'slideDown', animationDuration: '0.4s', animationFillMode: 'both', animationTimingFunction: 'cubic-bezier(0.16,1,0.3,1)' }}>
      <div className="w-11 h-11 rounded-xl mb-3 shimmer"></div>
      <div className="h-3 w-24 rounded-lg mb-2.5 shimmer"></div>
      <div className="h-6 w-32 rounded-lg mb-1.5 shimmer"></div>
      <div className="h-3 w-20 rounded-lg shimmer"></div>
    </div>
  );
}

function MiniCard({ label, value, color }: any) {
  return (
    <div className="rounded-2xl p-4 transition-all duration-300 hover:scale-[1.02] group"
      style={{ 
        background: 'var(--bg-hover)', 
        border: '1px solid var(--border-primary)' 
      }}
    >
      <div className="text-[11px] mb-1.5 font-semibold" style={{ color: 'var(--text-muted)' }}>{label}</div>
      <div className="text-lg font-bold transition-colors" style={{ color }}>{value}</div>
    </div>
  );
}

function QuickBtn({ href, icon, label, color }: any) {
  return (
    <Link href={href} className="flex items-center gap-2.5 p-3 rounded-xl transition-all group active:scale-95 hover:shadow-lg"
      style={{ background: 'var(--bg-hover)', border: '1px solid var(--border-primary)' }}>
      <div className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110"
        style={{ background: `${color}12`, color }}>
        {icon}
      </div>
      <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>{label}</span>
    </Link>
  );
}
