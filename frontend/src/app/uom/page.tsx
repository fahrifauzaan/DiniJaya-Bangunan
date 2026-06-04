'use client';

import { useState } from 'react';
import { apiPost } from '@/lib/api';
import { useSWRData } from '@/hooks/useSWRData';
import { Layers, Plus, Trash2, Loader2, CheckCircle2, X, Save, Search } from 'lucide-react';

type UOMConversion = {
  Konversi_ID: string;
  SKU_ID: string;
  Nama_UOM_Besar: string;
  Rasio_Konversi: number;
  Barcode_UOM: string;
};

type Product = {
  SKU_ID: string;
  Nama_Barang: string;
  Base_UOM: string;
};

export default function UOMPage() {
  const { data: conversions, isLoading: isLoadingConv, refresh: refreshConv } = useSWRData<UOMConversion[]>('getUOMConversions');
  const { data: products } = useSWRData<Product[]>('getProducts');
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState({ SKU_ID: '', Nama_UOM_Besar: '', Rasio_Konversi: 1, Barcode_UOM: '' });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiPost('addUOMConversion', form);
      setToast('Konversi UOM berhasil ditambahkan');
      setTimeout(() => setToast(''), 3000);
      setShowModal(false);
      setForm({ SKU_ID: '', Nama_UOM_Besar: '', Rasio_Konversi: 1, Barcode_UOM: '' });
      refreshConv();
    } catch (e: any) { alert(e.message); }
    setIsSubmitting(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Hapus konversi UOM ini?')) return;
    try {
      await apiPost('deleteUOMConversion', { Konversi_ID: id });
      setToast('Konversi UOM berhasil dihapus');
      setTimeout(() => setToast(''), 3000);
      refreshConv();
    } catch (e: any) { alert(e.message); }
  }

  const prods = products || [];
  const items = conversions || [];
  const getProductName = (skuId: string) => prods.find(p => p.SKU_ID === skuId)?.Nama_Barang || skuId;
  const getBaseUOM = (skuId: string) => prods.find(p => p.SKU_ID === skuId)?.Base_UOM || '?';

  const filtered = items.filter(c => {
    const prodName = getProductName(c.SKU_ID).toLowerCase();
    return prodName.includes(searchQuery.toLowerCase()) || c.SKU_ID.toLowerCase().includes(searchQuery.toLowerCase()) || c.Nama_UOM_Besar.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto page-enter">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.12)' }}>
              <Layers className="w-5 h-5 text-violet-500" />
            </div>
            Konversi Satuan (UOM)
          </h1>
          <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>Kelola rasio konversi antar satuan per produk</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-violet-500 hover:bg-violet-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 btn-ripple">
          <Plus className="w-4 h-4" /> Tambah Konversi
        </button>
      </div>

      <div className="glass-card p-5 mb-6" style={{ borderColor: 'rgba(139,92,246,0.1)', background: 'linear-gradient(135deg, rgba(139,92,246,0.05), transparent)' }}>
        <h3 className="text-sm font-bold text-violet-500 mb-2">ℹ️ Cara Kerja Konversi UOM</h3>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-tertiary)' }}>
          Tabel ini mendefinisikan rasio konversi antara satuan besar (misal: SAK, PALET, DUS) ke satuan dasar (Base UOM) di Master Barang.
          Contoh: Jika Semen memiliki Base UOM = KG dan Anda tambahkan UOM Besar = SAK dengan Rasio = 50, maka saat kasir menjual 1 SAK, sistem akan otomatis memotong 50 KG dari stok.
        </p>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
        <input type="text" placeholder="Cari produk atau satuan..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          className="w-full rounded-xl py-3 pl-11 pr-4 text-sm transition-all"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Produk</th>
                <th className="text-center">UOM Besar</th>
                <th className="text-center">Rasio</th>
                <th className="text-center">Base UOM</th>
                <th>Barcode</th>
                <th className="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingConv && !conversions ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j}><div className="h-4 rounded w-full shimmer"></div></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-16" style={{ color: 'var(--text-muted)' }}>Belum ada konversi UOM</td></tr>
              ) : (
                filtered.map(c => (
                  <tr key={c.Konversi_ID}>
                    <td className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{c.Konversi_ID}</td>
                    <td>
                      <div className="font-medium" style={{ color: 'var(--text-primary)' }}>{getProductName(c.SKU_ID)}</div>
                      <div className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{c.SKU_ID}</div>
                    </td>
                    <td className="text-center">
                      <span className="px-3 py-1 bg-violet-500/10 text-violet-500 border border-violet-500/15 rounded-lg text-xs font-semibold">{c.Nama_UOM_Besar}</span>
                    </td>
                    <td className="text-center">
                      <span className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{c.Rasio_Konversi}</span>
                    </td>
                    <td className="text-center text-xs" style={{ color: 'var(--text-tertiary)' }}>{getBaseUOM(c.SKU_ID)}</td>
                    <td className="font-mono text-xs" style={{ color: 'var(--text-tertiary)' }}>{c.Barcode_UOM || '-'}</td>
                    <td className="text-center">
                      <button onClick={() => handleDelete(c.Konversi_ID)} className="p-2 rounded-lg transition-all hover:scale-110" style={{ color: 'var(--text-muted)' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)'; (e.currentTarget as HTMLElement).style.color = '#EF4444'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 modal-overlay p-4" style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(8px)' }}>
          <div className="rounded-3xl w-full max-w-md p-6 modal-content" style={{ background: 'var(--modal-bg)', border: '1px solid var(--border-secondary)' }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Tambah Konversi UOM</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl transition-all" style={{ color: 'var(--text-muted)' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Pilih Produk <span className="text-red-500">*</span></label>
                <select required value={form.SKU_ID} onChange={e => setForm({...form, SKU_ID: e.target.value})}
                  className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}>
                  <option value="">-- Pilih Produk --</option>
                  {prods.map(p => <option key={p.SKU_ID} value={p.SKU_ID}>{p.Nama_Barang} ({p.Base_UOM})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Nama UOM Besar <span className="text-red-500">*</span></label>
                  <input type="text" required value={form.Nama_UOM_Besar} onChange={e => setForm({...form, Nama_UOM_Besar: e.target.value.toUpperCase()})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} placeholder="SAK, PALET, DUS" />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Rasio Konversi <span className="text-red-500">*</span></label>
                  <input type="number" required min="1" value={form.Rasio_Konversi} onChange={e => setForm({...form, Rasio_Konversi: Number(e.target.value)})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Barcode UOM (Opsional)</label>
                <input type="text" value={form.Barcode_UOM} onChange={e => setForm({...form, Barcode_UOM: e.target.value})}
                  className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} placeholder="Masukkan barcode jika ada" />
              </div>
              {form.SKU_ID && form.Rasio_Konversi > 0 && (
                <div className="bg-violet-500/10 border border-violet-500/15 rounded-xl p-3 text-sm text-violet-500 font-medium">
                  📐 1 <strong>{form.Nama_UOM_Besar || '???'}</strong> = <strong>{form.Rasio_Konversi}</strong> {getBaseUOM(form.SKU_ID)}
                </div>
              )}
              <button type="submit" disabled={isSubmitting}
                className="w-full bg-violet-500 hover:bg-violet-600 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 active:scale-[0.98] btn-ripple">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSubmitting ? 'Menyimpan...' : 'Simpan Konversi'}
              </button>
            </form>
          </div>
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
