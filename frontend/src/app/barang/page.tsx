'use client';

import { useState } from 'react';
import { apiPost, formatRupiah } from '@/lib/api';
import { useSWRData } from '@/hooks/useSWRData';
import { 
  Plus, Search, Pencil, Trash2, X, Loader2, Package, 
  AlertTriangle, CheckCircle2, Save
} from 'lucide-react';

type Product = {
  SKU_ID: string;
  Nama_Barang: string;
  Kategori: string;
  Base_UOM: string;
  Harga_Beli_Dasar: number;
  Harga_Jual_Eceran: number;
  Harga_Jual_Grosir: number;
  Stok_Aktual_Base: number;
  Min_Stock_Alert: number;
};

const CATEGORIES = ['Material Dasar', 'Perekat', 'Sanitasi', 'Atap', 'Finishing', 'Listrik', 'Besi & Baja', 'Kayu', 'Cat', 'Alat Kerja'];
const UOM_OPTIONS = ['KG', 'PCS', 'SAK', 'PAIL', 'BATANG', 'LEMBAR', 'DUS', 'M3', 'ROLL', 'METER', 'LITER', 'SET'];

export default function BarangPage() {
  const { data: products, isLoading, refresh } = useSWRData<Product[]>('getProducts');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    Nama_Barang: '', Kategori: '', Base_UOM: 'PCS',
    Harga_Beli_Dasar: 0, Harga_Jual_Eceran: 0, Harga_Jual_Grosir: 0,
    Stok_Aktual_Base: 0, Min_Stock_Alert: 0
  });

  function openAdd() {
    setEditingProduct(null);
    setForm({ Nama_Barang: '', Kategori: '', Base_UOM: 'PCS', Harga_Beli_Dasar: 0, Harga_Jual_Eceran: 0, Harga_Jual_Grosir: 0, Stok_Aktual_Base: 0, Min_Stock_Alert: 0 });
    setShowModal(true);
  }

  function openEdit(p: Product) {
    setEditingProduct(p);
    setForm({
      Nama_Barang: p.Nama_Barang, Kategori: p.Kategori, Base_UOM: p.Base_UOM,
      Harga_Beli_Dasar: p.Harga_Beli_Dasar, Harga_Jual_Eceran: p.Harga_Jual_Eceran,
      Harga_Jual_Grosir: p.Harga_Jual_Grosir, Stok_Aktual_Base: p.Stok_Aktual_Base,
      Min_Stock_Alert: p.Min_Stock_Alert
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingProduct) {
        await apiPost('updateProduct', { SKU_ID: editingProduct.SKU_ID, ...form });
        showToast('Barang berhasil diperbarui');
      } else {
        await apiPost('addProduct', form);
        showToast('Barang baru berhasil ditambahkan');
      }
      setShowModal(false);
      refresh();
    } catch (e: any) { alert(e.message); }
    setIsSubmitting(false);
  }

  async function handleDelete(skuId: string, name: string) {
    if (!confirm(`Hapus barang "${name}"?`)) return;
    try {
      await apiPost('deleteProduct', { SKU_ID: skuId });
      showToast('Barang berhasil dihapus');
      refresh();
    } catch (e: any) { alert(e.message); }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  const items = products || [];
  const filtered = items.filter(p => {
    const matchSearch = p.Nama_Barang.toLowerCase().includes(searchQuery.toLowerCase()) || p.SKU_ID.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = !filterCategory || p.Kategori === filterCategory;
    return matchSearch && matchCat;
  });

  const categories = [...new Set(items.map(p => p.Kategori))].filter(Boolean);

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto page-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(59,130,246,0.12)' }}>
              <Package className="w-5 h-5 text-blue-500" />
            </div>
            Master Barang
          </h1>
          <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>{items.length} produk terdaftar</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 btn-ripple">
          <Plus className="w-4 h-4" /> Tambah Barang
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input 
            type="text" placeholder="Cari SKU atau Nama Barang..."
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-xl py-3 pl-11 pr-4 text-sm transition-all"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}
          />
        </div>
        <select 
          value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
          className="rounded-xl px-4 py-3 text-sm min-w-[180px]"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-secondary)' }}
        >
          <option value="">Semua Kategori</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Nama Barang</th>
                <th>Kategori</th>
                <th>UOM</th>
                <th className="text-right">HPP</th>
                <th className="text-right">Eceran</th>
                <th className="text-right">Grosir</th>
                <th className="text-right">Stok</th>
                <th className="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && !products ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j}><div className="h-4 rounded w-full shimmer"></div></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-16" style={{ color: 'var(--text-muted)' }}>Tidak ada data ditemukan</td></tr>
              ) : (
                filtered.map(p => (
                  <tr key={p.SKU_ID}>
                    <td className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{p.SKU_ID}</td>
                    <td className="font-medium" style={{ color: 'var(--text-primary)' }}>{p.Nama_Barang}</td>
                    <td style={{ color: 'var(--text-tertiary)' }}>{p.Kategori}</td>
                    <td><span className="px-2 py-0.5 rounded-lg text-xs font-medium" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-tertiary)' }}>{p.Base_UOM}</span></td>
                    <td className="text-right font-mono text-xs" style={{ color: 'var(--text-tertiary)' }}>{formatRupiah(p.Harga_Beli_Dasar)}</td>
                    <td className="text-right font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>{formatRupiah(p.Harga_Jual_Eceran)}</td>
                    <td className="text-right font-mono text-xs text-blue-500">{formatRupiah(p.Harga_Jual_Grosir)}</td>
                    <td className="text-right">
                      <span className={`font-semibold font-mono text-xs ${p.Stok_Aktual_Base <= p.Min_Stock_Alert ? 'text-red-500' : 'text-emerald-500'}`}>
                        {p.Stok_Aktual_Base}
                      </span>
                      {p.Stok_Aktual_Base <= p.Min_Stock_Alert && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 inline ml-1.5" />}
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openEdit(p)} className="p-2 rounded-lg transition-all hover:scale-110" style={{ color: 'var(--text-muted)' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; (e.currentTarget as HTMLElement).style.color = '#3B82F6'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(p.SKU_ID, p.Nama_Barang)} className="p-2 rounded-lg transition-all hover:scale-110" style={{ color: 'var(--text-muted)' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)'; (e.currentTarget as HTMLElement).style.color = '#EF4444'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 modal-overlay p-4" style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(8px)' }}>
          <div className="rounded-3xl w-full max-w-lg p-6 modal-content max-h-[90vh] overflow-y-auto no-scrollbar" style={{ background: 'var(--modal-bg)', border: '1px solid var(--border-secondary)' }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingProduct ? `Edit: ${editingProduct.Nama_Barang}` : 'Tambah Barang Baru'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl transition-all" style={{ color: 'var(--text-muted)' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Nama Barang" required>
                <input type="text" required value={form.Nama_Barang} onChange={e => setForm({...form, Nama_Barang: e.target.value})}
                  className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} placeholder="Contoh: Semen Tiga Roda 50kg" />
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Kategori">
                  <select value={form.Kategori} onChange={e => setForm({...form, Kategori: e.target.value})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}>
                    <option value="">Pilih Kategori</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormField>
                <FormField label="Satuan Dasar (UOM)">
                  <select value={form.Base_UOM} onChange={e => setForm({...form, Base_UOM: e.target.value})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}>
                    {UOM_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </FormField>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <FormField label="Harga Beli (HPP)">
                  <input type="number" value={form.Harga_Beli_Dasar} onChange={e => setForm({...form, Harga_Beli_Dasar: Number(e.target.value)})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
                </FormField>
                <FormField label="Harga Eceran">
                  <input type="number" value={form.Harga_Jual_Eceran} onChange={e => setForm({...form, Harga_Jual_Eceran: Number(e.target.value)})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
                </FormField>
                <FormField label="Harga Grosir">
                  <input type="number" value={form.Harga_Jual_Grosir} onChange={e => setForm({...form, Harga_Jual_Grosir: Number(e.target.value)})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Stok Awal">
                  <input type="number" value={form.Stok_Aktual_Base} onChange={e => setForm({...form, Stok_Aktual_Base: Number(e.target.value)})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
                </FormField>
                <FormField label="Min. Stok Alert">
                  <input type="number" value={form.Min_Stock_Alert} onChange={e => setForm({...form, Min_Stock_Alert: Number(e.target.value)})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
                </FormField>
              </div>
              <button type="submit" disabled={isSubmitting}
                className="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 active:scale-[0.98] btn-ripple">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSubmitting ? 'Menyimpan...' : (editingProduct ? 'Simpan Perubahan' : 'Tambah Barang')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-5 py-3 rounded-2xl flex items-center gap-2 z-50 toast-notification">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}
    </div>
  );
}

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
