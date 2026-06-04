'use client';

import { useState } from 'react';
import { apiPost, formatRupiah, formatDate } from '@/lib/api';
import { useSWRData } from '@/hooks/useSWRData';
import { Wallet, Loader2, CheckCircle2, AlertTriangle, Search, CircleDollarSign } from 'lucide-react';

type Piutang = {
  Piutang_ID: string;
  Transaksi_ID: string;
  Termin_Ke: number;
  Tgl_Jatuh_Tempo: string;
  Nominal_Tagihan: number;
  Status_Bayar: string;
  Tanggal_Lunas: string;
};

export default function PiutangPage() {
  const { data: piutang, isLoading, refresh } = useSWRData<Piutang[]>('getPiutang');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [processingId, setProcessingId] = useState('');
  const [toast, setToast] = useState('');

  async function markPaid(piutangId: string) {
    if (!confirm('Konfirmasi pembayaran termin ini sebagai LUNAS?')) return;
    setProcessingId(piutangId);
    try {
      await apiPost('addPiutangPayment', { Piutang_ID: piutangId });
      setToast('Pembayaran berhasil dicatat!');
      setTimeout(() => setToast(''), 3000);
      refresh();
    } catch (e: any) { alert(e.message); }
    setProcessingId('');
  }

  const items = piutang || [];
  const filtered = items.filter(p => {
    const matchSearch = p.Piutang_ID.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.Transaksi_ID.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = !filterStatus || p.Status_Bayar === filterStatus;
    return matchSearch && matchStatus;
  });

  const totalBelumBayar = items.filter(p => p.Status_Bayar === 'BELUM_BAYAR').reduce((s, p) => s + (p.Nominal_Tagihan || 0), 0);
  const totalLunas = items.filter(p => p.Status_Bayar === 'LUNAS').reduce((s, p) => s + (p.Nominal_Tagihan || 0), 0);
  
  const now = new Date();
  const threeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const jatuhTempoCount = items.filter(p => {
    if (p.Status_Bayar !== 'BELUM_BAYAR' || !p.Tgl_Jatuh_Tempo) return false;
    return new Date(p.Tgl_Jatuh_Tempo) <= threeDays;
  }).length;

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto page-enter">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.12)' }}>
            <Wallet className="w-5 h-5 text-red-500" />
          </div>
          Piutang & Termin
        </h1>
        <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>Kelola pembayaran bertahap kontraktor B2B</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="stat-card p-5 animate-slide-down stagger-1" style={{ borderColor: 'rgba(239,68,68,0.1)' }}>
          <div className="flex items-center gap-2 text-xs text-red-500 font-semibold mb-2"><AlertTriangle className="w-3.5 h-3.5" /> Total Piutang Belum Bayar</div>
          <div className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{formatRupiah(totalBelumBayar)}</div>
          <div className="text-xs mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>{jatuhTempoCount} termin jatuh tempo H-3</div>
        </div>
        <div className="stat-card p-5 animate-slide-down stagger-2">
          <div className="flex items-center gap-2 text-xs text-emerald-500 font-semibold mb-2"><CheckCircle2 className="w-3.5 h-3.5" /> Total Sudah Dilunasi</div>
          <div className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{formatRupiah(totalLunas)}</div>
        </div>
        <div className="stat-card p-5 animate-slide-down stagger-3">
          <div className="flex items-center gap-2 text-xs text-blue-500 font-semibold mb-2"><CircleDollarSign className="w-3.5 h-3.5" /> Total Termin</div>
          <div className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{items.length}</div>
          <div className="text-xs mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>Dari semua invoice</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input type="text" placeholder="Cari ID Piutang atau Invoice..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-xl py-3 pl-11 pr-4 text-sm transition-all"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="rounded-xl px-4 py-3 text-sm min-w-[180px]"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-secondary)' }}>
          <option value="">Semua Status</option>
          <option value="BELUM_BAYAR">Belum Bayar</option>
          <option value="LUNAS">Lunas</option>
          <option value="MACET">Macet</option>
        </select>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm data-table">
            <thead>
              <tr>
                <th>Piutang ID</th>
                <th>Invoice</th>
                <th className="text-center">Termin</th>
                <th>Jatuh Tempo</th>
                <th className="text-right">Nominal</th>
                <th className="text-center">Status</th>
                <th>Tgl Lunas</th>
                <th className="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && !piutang ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j}><div className="h-4 rounded w-full shimmer"></div></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-16" style={{ color: 'var(--text-muted)' }}>Tidak ada data piutang</td></tr>
              ) : (
                filtered.map(p => {
                  const isOverdue = p.Status_Bayar === 'BELUM_BAYAR' && p.Tgl_Jatuh_Tempo && new Date(p.Tgl_Jatuh_Tempo) <= threeDays;
                  return (
                    <tr key={p.Piutang_ID} style={isOverdue ? { background: 'rgba(239,68,68,0.03)' } : {}}>
                      <td className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{p.Piutang_ID}</td>
                      <td className="font-mono text-xs text-blue-500 font-semibold">{p.Transaksi_ID}</td>
                      <td className="text-center font-semibold" style={{ color: 'var(--text-primary)' }}>Ke-{p.Termin_Ke}</td>
                      <td className="text-xs">
                        <span className={`flex items-center gap-1.5 ${isOverdue ? 'text-red-500' : ''}`} style={!isOverdue ? { color: 'var(--text-secondary)' } : {}}>
                          {isOverdue && <AlertTriangle className="w-3 h-3 text-red-500 flex-shrink-0" />}
                          {formatDate(p.Tgl_Jatuh_Tempo)}
                        </span>
                      </td>
                      <td className="text-right font-semibold font-mono text-xs" style={{ color: 'var(--text-primary)' }}>{formatRupiah(p.Nominal_Tagihan)}</td>
                      <td className="text-center">
                        <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg ${
                          p.Status_Bayar === 'LUNAS' ? 'badge-lunas' : p.Status_Bayar === 'MACET' ? 'badge-piutang' : 'badge-belum'
                        }`}>{p.Status_Bayar.replace(/_/g, ' ')}</span>
                      </td>
                      <td className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{p.Tanggal_Lunas ? formatDate(p.Tanggal_Lunas) : '-'}</td>
                      <td className="text-center">
                        {p.Status_Bayar === 'BELUM_BAYAR' && (
                          <button onClick={() => markPaid(p.Piutang_ID)} disabled={processingId === p.Piutang_ID}
                            className="text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-500/20 font-semibold transition-all disabled:opacity-50 active:scale-95">
                            {processingId === p.Piutang_ID ? <Loader2 className="w-3 h-3 animate-spin inline" /> : <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                            Lunasi
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-5 py-3 rounded-2xl flex items-center gap-2 z-50 toast-notification">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}
    </div>
  );
}
