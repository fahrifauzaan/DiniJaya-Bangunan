'use client';

import { useState, useRef } from 'react';
import { apiPost, formatDateTime } from '@/lib/api';
import { useSWRData } from '@/hooks/useSWRData';
import { Truck, Loader2, CheckCircle2, MapPin, Clock, AlertTriangle, Package, Camera } from 'lucide-react';

type Delivery = {
  Pengiriman_ID: string;
  Transaksi_ID: string;
  Supir_ID: string;
  Status_Kirim: string;
  Link_Foto_Bukti: string;
  Waktu_Sampai: string;
};

export default function PengirimanPage() {
  const { data: deliveries, isLoading, refresh } = useSWRData<Delivery[]>('getDeliveries');
  const [processingId, setProcessingId] = useState('');
  const [toast, setToast] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedPengirimanId, setSelectedPengirimanId] = useState('');

  const handleSampaiClick = (id: string) => {
    setSelectedPengirimanId(id);
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Convert to base64
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      await updateStatus(selectedPengirimanId, 'SAMPAI_TUJUAN', base64);
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // reset input
  };

  async function updateStatus(pengirimanId: string, newStatus: string, base64Foto?: string) {
    setProcessingId(pengirimanId);
    try {
      const payload: any = { Pengiriman_ID: pengirimanId, Status_Kirim: newStatus };
      if (base64Foto) payload.Base64_Foto_Bukti = base64Foto;

      await apiPost('updateDeliveryStatus', payload);
      setToast(`Status berhasil diubah ke ${newStatus}`);
      setTimeout(() => setToast(''), 3000);
      refresh();
    } catch (e: any) { alert(e.message); }
    setProcessingId('');
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'LOADING': return 'badge-belum';
      case 'PERJALANAN': return 'badge-proses';
      case 'SAMPAI_TUJUAN': return 'badge-lunas';
      case 'KENDALA': return 'badge-piutang';
      default: return 'badge-belum';
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'LOADING': return <Package className="w-5 h-5 text-amber-500" />;
      case 'PERJALANAN': return <Truck className="w-5 h-5 text-blue-500" />;
      case 'SAMPAI_TUJUAN': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'KENDALA': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      default: return <Clock className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />;
    }
  }

  const items = deliveries || [];
  const activeCount = items.filter(d => d.Status_Kirim === 'PERJALANAN' || d.Status_Kirim === 'LOADING').length;
  const completedCount = items.filter(d => d.Status_Kirim === 'SAMPAI_TUJUAN').length;

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto page-enter">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(6,182,212,0.12)' }}>
            <Truck className="w-5 h-5 text-cyan-500" />
          </div>
          Log Pengiriman Armada
        </h1>
        <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>Pelacakan surat jalan, status pengiriman & Proof of Delivery</p>
      </div>

      {/* Hidden file input for Photo Upload */}
      <input 
        type="file" 
        accept="image/*" 
        capture="environment"
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="stat-card p-5 animate-slide-down stagger-1">
          <div className="text-xs text-blue-500 font-semibold mb-2 flex items-center gap-1.5"><Truck className="w-3.5 h-3.5" /> Sedang Aktif</div>
          <div className="text-3xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{activeCount}</div>
        </div>
        <div className="stat-card p-5 animate-slide-down stagger-2">
          <div className="text-xs text-emerald-500 font-semibold mb-2 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Selesai Dikirim</div>
          <div className="text-3xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{completedCount}</div>
        </div>
        <div className="stat-card p-5 animate-slide-down stagger-3">
          <div className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}><Package className="w-3.5 h-3.5" /> Total Pengiriman</div>
          <div className="text-3xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{items.length}</div>
        </div>
      </div>

      {isLoading && !deliveries ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass-card p-5">
              <div className="flex gap-3 mb-4"><div className="w-10 h-10 rounded-xl shimmer"></div><div className="flex-1"><div className="h-3 w-16 rounded mb-2 shimmer"></div><div className="h-4 w-28 rounded shimmer"></div></div></div>
              <div className="h-8 rounded-xl shimmer"></div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>
          <Truck className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>Belum ada data pengiriman</p>
          <p className="text-xs mt-1">Pengiriman akan muncul otomatis saat transaksi memilih opsi kirim</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((d, i) => (
            <div key={d.Pengiriman_ID} className={`glass-card p-5 animate-slide-down stagger-${Math.min(i % 6 + 1, 6)} ${d.Status_Kirim === 'KENDALA' ? '' : ''}`}
              style={d.Status_Kirim === 'KENDALA' ? { borderColor: 'rgba(239,68,68,0.15)' } : {}}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl" style={{ background: 'var(--bg-input)' }}>{getStatusIcon(d.Status_Kirim)}</div>
                  <div>
                    <div className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{d.Pengiriman_ID}</div>
                    <div className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{d.Transaksi_ID}</div>
                  </div>
                </div>
                <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg ${getStatusColor(d.Status_Kirim)}`}>
                  {d.Status_Kirim.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="space-y-2 mb-4">
                {d.Supir_ID && <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-tertiary)' }}><MapPin className="w-3 h-3" /> Supir: {d.Supir_ID}</div>}
                {d.Waktu_Sampai && <div className="flex items-center gap-2 text-xs text-emerald-500"><Clock className="w-3 h-3" /> Sampai: {formatDateTime(d.Waktu_Sampai)}</div>}
                {d.Link_Foto_Bukti && (
                  <a href={d.Link_Foto_Bukti} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-blue-500 mt-1 hover:underline w-fit bg-blue-500/10 px-2 py-1 rounded">
                    <Camera className="w-3 h-3" /> Lihat Foto Bukti (POD)
                  </a>
                )}
              </div>
              {d.Status_Kirim !== 'SAMPAI_TUJUAN' && (
                <div className="flex gap-2">
                  {d.Status_Kirim === 'LOADING' && (
                    <button onClick={() => updateStatus(d.Pengiriman_ID, 'PERJALANAN')} disabled={processingId === d.Pengiriman_ID}
                      className="flex-1 text-xs bg-blue-500/15 hover:bg-blue-500/25 text-blue-500 py-2 rounded-xl border border-blue-500/20 font-semibold transition-all disabled:opacity-50 active:scale-95">
                      {processingId === d.Pengiriman_ID ? <Loader2 className="w-3 h-3 animate-spin inline" /> : <Truck className="w-3 h-3 inline mr-1" />} Berangkat
                    </button>
                  )}
                  {d.Status_Kirim === 'PERJALANAN' && (
                    <>
                      <button onClick={() => handleSampaiClick(d.Pengiriman_ID)} disabled={processingId === d.Pengiriman_ID}
                        className="flex-1 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 py-2 rounded-xl border border-emerald-500/20 font-semibold transition-all disabled:opacity-50 flex items-center justify-center active:scale-95">
                        <Camera className="w-3 h-3 inline mr-1" /> Upload & Sampai
                      </button>
                      <button onClick={() => updateStatus(d.Pengiriman_ID, 'KENDALA')} disabled={processingId === d.Pengiriman_ID}
                        className="text-xs bg-red-500/15 hover:bg-red-500/25 text-red-500 py-2 px-3 rounded-xl border border-red-500/20 font-semibold transition-all disabled:opacity-50 active:scale-95">
                        <AlertTriangle className="w-3 h-3 inline" />
                      </button>
                    </>
                  )}
                  {d.Status_Kirim === 'KENDALA' && (
                    <button onClick={() => updateStatus(d.Pengiriman_ID, 'PERJALANAN')} disabled={processingId === d.Pengiriman_ID}
                      className="flex-1 text-xs bg-blue-500/15 hover:bg-blue-500/25 text-blue-500 py-2 rounded-xl border border-blue-500/20 font-semibold transition-all disabled:opacity-50 active:scale-95">
                      Lanjut Kirim
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-5 py-3 rounded-2xl flex items-center gap-2 z-50 toast-notification">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}
    </div>
  );
}
