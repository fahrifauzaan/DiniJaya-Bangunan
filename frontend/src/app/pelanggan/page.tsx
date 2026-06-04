'use client';

import { useState } from 'react';
import { apiPost, formatRupiah } from '@/lib/api';
import { useSWRData } from '@/hooks/useSWRData';
import { Plus, Search, Pencil, Trash2, X, Loader2, Users, CheckCircle2, Save, Phone, MapPin, Building2 } from 'lucide-react';

type Customer = {
  Pelanggan_ID: string;
  Nama_Perusahaan: string;
  Tipe_Pelanggan: string;
  No_WhatsApp: string;
  Alamat_Proyek: string;
  Credit_Limit: number;
};

export default function PelangganPage() {
  const { data: customers, isLoading, refresh } = useSWRData<Customer[]>('getCustomers');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    Nama_Perusahaan: '', Tipe_Pelanggan: 'B2C', No_WhatsApp: '', Alamat_Proyek: '', Credit_Limit: 0
  });

  function openAdd() {
    setEditing(null);
    setForm({ Nama_Perusahaan: '', Tipe_Pelanggan: 'B2C', No_WhatsApp: '', Alamat_Proyek: '', Credit_Limit: 0 });
    setShowModal(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setForm({ Nama_Perusahaan: c.Nama_Perusahaan, Tipe_Pelanggan: c.Tipe_Pelanggan, No_WhatsApp: c.No_WhatsApp, Alamat_Proyek: c.Alamat_Proyek, Credit_Limit: c.Credit_Limit });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editing) {
        await apiPost('updateCustomer', { Pelanggan_ID: editing.Pelanggan_ID, ...form });
        showToast('Pelanggan berhasil diperbarui');
      } else {
        await apiPost('addCustomer', form);
        showToast('Pelanggan baru berhasil ditambahkan');
      }
      setShowModal(false);
      refresh();
    } catch (e: any) { alert(e.message); }
    setIsSubmitting(false);
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus pelanggan "${name}"?`)) return;
    try {
      await apiPost('deleteCustomer', { Pelanggan_ID: id });
      showToast('Pelanggan berhasil dihapus');
      refresh();
    } catch (e: any) { alert(e.message); }
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 3000); }

  const items = customers || [];
  const filtered = items.filter(c => {
    const matchSearch = c.Nama_Perusahaan.toLowerCase().includes(searchQuery.toLowerCase()) || c.Pelanggan_ID.toLowerCase().includes(searchQuery.toLowerCase());
    const matchType = !filterType || c.Tipe_Pelanggan === filterType;
    return matchSearch && matchType;
  });

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto page-enter">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(168,85,247,0.12)' }}>
              <Users className="w-5 h-5 text-purple-500" />
            </div>
            Data Pelanggan
          </h1>
          <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>{items.length} pelanggan terdaftar</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-purple-500 hover:bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 btn-ripple">
          <Plus className="w-4 h-4" /> Tambah Pelanggan
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input type="text" placeholder="Cari nama atau ID pelanggan..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-xl py-3 pl-11 pr-4 text-sm transition-all"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
        </div>
        <select value={filterType} onChange={e => setFilterType(e.target.value)}
          className="rounded-xl px-4 py-3 text-sm min-w-[160px]"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-secondary)' }}>
          <option value="">Semua Tipe</option>
          <option value="B2C">B2C (Eceran)</option>
          <option value="B2B">B2B (Kontraktor)</option>
        </select>
      </div>

      {isLoading && !customers ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card p-5">
              <div className="h-3 w-16 rounded mb-2 shimmer"></div>
              <div className="h-5 w-40 rounded mb-4 shimmer"></div>
              <div className="h-3 w-32 rounded mb-2 shimmer"></div>
              <div className="h-3 w-28 rounded shimmer"></div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>Tidak ada pelanggan ditemukan</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c, i) => (
            <div key={c.Pelanggan_ID} className={`glass-card p-5 group animate-slide-down stagger-${Math.min(i % 6 + 1, 6)}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{c.Pelanggan_ID}</span>
                  <h3 className="font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{c.Nama_Perusahaan}</h3>
                </div>
                <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg ${c.Tipe_Pelanggan === 'B2B' ? 'badge-proses' : 'badge-lunas'}`}>
                  {c.Tipe_Pelanggan}
                </span>
              </div>
              <div className="space-y-2 mb-4">
                {c.No_WhatsApp && <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-tertiary)' }}><Phone className="w-3 h-3" /> {c.No_WhatsApp}</div>}
                {c.Alamat_Proyek && <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-tertiary)' }}><MapPin className="w-3 h-3" /> <span className="truncate">{c.Alamat_Proyek}</span></div>}
                {c.Tipe_Pelanggan === 'B2B' && <div className="flex items-center gap-2 text-xs text-blue-500"><Building2 className="w-3 h-3" /> Limit: {formatRupiah(c.Credit_Limit)}</div>}
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                <button onClick={() => openEdit(c)} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-secondary)' }}>
                  <Pencil className="w-3 h-3" /> Edit
                </button>
                <button onClick={() => handleDelete(c.Pelanggan_ID, c.Nama_Perusahaan)} className="flex items-center justify-center gap-1.5 py-2 px-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl text-xs text-red-500 transition-all">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 modal-overlay p-4" style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(8px)' }}>
          <div className="rounded-3xl w-full max-w-md p-6 modal-content" style={{ background: 'var(--modal-bg)', border: '1px solid var(--border-secondary)' }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{editing ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl transition-all" style={{ color: 'var(--text-muted)' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Nama Perusahaan / Pelanggan <span className="text-red-500">*</span></label>
                <input type="text" required value={form.Nama_Perusahaan} onChange={e => setForm({...form, Nama_Perusahaan: e.target.value})}
                  className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} placeholder="Contoh: CV Maju Jaya" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Tipe Pelanggan</label>
                  <select value={form.Tipe_Pelanggan} onChange={e => setForm({...form, Tipe_Pelanggan: e.target.value})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}>
                    <option value="B2C">B2C (Eceran)</option>
                    <option value="B2B">B2B (Kontraktor)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>No. WhatsApp</label>
                  <input type="text" value={form.No_WhatsApp} onChange={e => setForm({...form, No_WhatsApp: e.target.value})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} placeholder="628123..." />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Alamat Proyek</label>
                <textarea value={form.Alamat_Proyek} onChange={e => setForm({...form, Alamat_Proyek: e.target.value})}
                  className="w-full rounded-xl px-4 py-3 text-sm h-20 resize-none" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} placeholder="Alamat pengiriman default" />
              </div>
              {form.Tipe_Pelanggan === 'B2B' && (
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--text-muted)' }}>Credit Limit (Rp)</label>
                  <input type="number" value={form.Credit_Limit} onChange={e => setForm({...form, Credit_Limit: Number(e.target.value)})}
                    className="w-full rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
                </div>
              )}
              <button type="submit" disabled={isSubmitting}
                className="w-full bg-purple-500 hover:bg-purple-600 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 active:scale-[0.98] btn-ripple">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSubmitting ? 'Menyimpan...' : (editing ? 'Simpan Perubahan' : 'Tambah Pelanggan')}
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
