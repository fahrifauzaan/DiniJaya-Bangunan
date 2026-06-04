'use client';

import { useState, useRef } from 'react';
import { apiGet, formatRupiah, formatDateTime } from '@/lib/api';
import { useSWRData } from '@/hooks/useSWRData';
import { FileText, Search, Loader2, Eye, X, Printer, MessageCircle, Send, RefreshCcw } from 'lucide-react';

type Transaction = {
  Transaksi_ID: string;
  Tanggal_Waktu: string;
  Pelanggan_ID: string;
  Kasir_ID: string;
  Total_Tagihan: number;
  Metode_Bayar: string;
  Status_Lunas: string;
  Status_Kirim: string;
};

type TransactionDetail = {
  Detail_ID: string;
  Transaksi_ID: string;
  SKU_ID: string;
  UOM_Terjual: string;
  Qty_Terjual: number;
  Qty_Potong_Stok: number;
  Harga_Satuan: number;
  Subtotal: number;
};

type Product = {
  SKU_ID: string;
  Nama_Barang: string;
};

export default function TransaksiPage() {
  const { data: transactions, isLoading, refresh, isRefreshing } = useSWRData<Transaction[]>('getTransactions');
  const { data: products } = useSWRData<Product[]>('getProducts'); // for resolving SKU to Name
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [details, setDetails] = useState<TransactionDetail[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  
  // WA Share state
  const [showWaInput, setShowWaInput] = useState(false);
  const [waNumber, setWaNumber] = useState('');

  const getProductName = (sku: string) => {
    return products?.find(p => p.SKU_ID === sku)?.Nama_Barang || sku;
  };

  async function viewDetails(tx: Transaction) {
    setSelectedTx(tx);
    setShowWaInput(false);
    setWaNumber('');
    setLoadingDetails(true);
    try {
      setDetails(await apiGet('getTransactionDetails', { transaksiId: tx.Transaksi_ID }));
    } catch (e) { console.error(e); }
    setLoadingDetails(false);
  }

  const handlePrint = () => {
    window.print();
  };

  const handleShareWA = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx || !waNumber) return;

    let phone = waNumber.replace(/\D/g, '');
    if (phone.startsWith('0')) phone = '62' + phone.substring(1);
    
    let msg = `*INVOICE - TOKO BANGUNAN DINI JAYA*\n\n`;
    msg += `*No Invoice:* ${selectedTx.Transaksi_ID}\n`;
    msg += `*Tanggal:* ${formatDateTime(selectedTx.Tanggal_Waktu)}\n`;
    msg += `*Pelanggan:* ${selectedTx.Pelanggan_ID || 'Walk-in Customer'}\n`;
    msg += `*Status Bayar:* ${selectedTx.Status_Lunas}\n\n`;
    
    msg += `*Rincian Barang:*\n`;
    details.forEach((d, i) => {
      msg += `${i+1}. ${getProductName(d.SKU_ID)}\n   ${d.Qty_Terjual} ${d.UOM_Terjual} x Rp ${formatRupiah(d.Harga_Satuan)} = Rp ${formatRupiah(d.Subtotal)}\n`;
    });
    
    msg += `\n*TOTAL TAGIHAN: Rp ${formatRupiah(selectedTx.Total_Tagihan)}*\n\n`;
    msg += `Terima kasih telah berbelanja di Dini Jaya!`;

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
    setShowWaInput(false);
  };

  const items = transactions || [];
  const filtered = items.filter(t => {
    const matchSearch = t.Transaksi_ID.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.Pelanggan_ID || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = !filterStatus || t.Status_Lunas === filterStatus;
    return matchSearch && matchStatus;
  }).sort((a, b) => new Date(b.Tanggal_Waktu).getTime() - new Date(a.Tanggal_Waktu).getTime());

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto page-enter print:p-0 print:m-0">
      
      <div className="mb-8 print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.12)' }}>
              <FileText className="w-5 h-5 text-amber-500" />
            </div>
            Riwayat Transaksi
          </h1>
          <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>{items.length} transaksi tercatat</p>
        </div>

        <button onClick={refresh} disabled={isRefreshing}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 disabled:opacity-50 btn-ripple"
          style={{ 
            background: 'var(--bg-input)', 
            border: '1px solid var(--border-secondary)', 
            color: 'var(--text-secondary)' 
          }}>
          <RefreshCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} /> 
          {isRefreshing ? 'Memperbarui...' : 'Refresh Data'}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6 print:hidden">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input type="text" placeholder="Cari Invoice ID atau Pelanggan..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-xl py-3 pl-11 pr-4 text-sm transition-all"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }} />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="rounded-xl px-4 py-3 text-sm min-w-[160px]"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-secondary)' }}>
          <option value="">Semua Status</option>
          <option value="LUNAS">Lunas</option>
          <option value="PIUTANG">Piutang</option>
        </select>
      </div>

      <div className="glass-card overflow-hidden print:hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Waktu</th>
                <th>Pelanggan</th>
                <th>Kasir</th>
                <th className="text-right">Total</th>
                <th className="text-center">Bayar</th>
                <th className="text-center">Status</th>
                <th className="text-center">Kirim</th>
                <th className="text-center">Detail</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && !transactions ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j}><div className="h-4 rounded w-full shimmer"></div></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-16" style={{ color: 'var(--text-muted)' }}>Tidak ada transaksi ditemukan</td></tr>
              ) : (
                filtered.map(t => (
                  <tr key={t.Transaksi_ID}>
                    <td className="font-mono text-xs text-blue-500 font-semibold">{t.Transaksi_ID}</td>
                    <td className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{formatDateTime(t.Tanggal_Waktu)}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{t.Pelanggan_ID || <span style={{ color: 'var(--text-muted)' }}>Walk-in</span>}</td>
                    <td className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{t.Kasir_ID}</td>
                    <td className="text-right font-semibold font-mono text-xs" style={{ color: 'var(--text-primary)' }}>{formatRupiah(t.Total_Tagihan)}</td>
                    <td className="text-center"><span className="text-xs px-2 py-0.5 rounded-lg" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-tertiary)' }}>{t.Metode_Bayar}</span></td>
                    <td className="text-center">
                      <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg ${t.Status_Lunas === 'LUNAS' ? 'badge-lunas' : 'badge-piutang'}`}>
                        {t.Status_Lunas}
                      </span>
                    </td>
                    <td className="text-center">
                      <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg ${
                        t.Status_Kirim === 'SELESAI_DIKIRIM' ? 'badge-lunas' : t.Status_Kirim === 'PROSES_KIRIM' ? 'badge-proses' : 'badge-belum'
                      }`}>{t.Status_Kirim.replace(/_/g, ' ')}</span>
                    </td>
                    <td className="text-center">
                      <button onClick={() => viewDetails(t)} className="p-2 rounded-lg transition-all hover:scale-110" style={{ color: 'var(--text-muted)' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTx && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 print:static print:block print:p-0 print:bg-white print:text-black" style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(8px)' }}>
          {/* Modal Overlay / Backdrop - Hidden during print */}
          <div className="absolute inset-0 print:hidden" onClick={() => setSelectedTx(null)}></div>

          {/* Modal Content - Designed as A4 Invoice for printing */}
          <div className="relative rounded-3xl w-full max-w-3xl p-8 max-h-[90vh] overflow-y-auto custom-scrollbar print:rounded-none print:max-w-full print:h-auto print:max-h-none print:p-0 print:overflow-visible print:border-none print:shadow-none bg-white text-slate-900 shadow-2xl invoice-modal-content">
            
            {/* Header: Actions (Hidden on print) */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200 print:hidden">
              <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">Invoice Preview</h2>
              <div className="flex items-center gap-3">
                
                {/* WA Share Toggle */}
                {showWaInput ? (
                  <form onSubmit={handleShareWA} className="flex items-center gap-2 animate-slide-right">
                    <input 
                      type="text" required placeholder="0812345..." value={waNumber} onChange={e => setWaNumber(e.target.value)}
                      className="rounded-lg px-3 py-2 text-sm border border-slate-300 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      autoFocus
                    />
                    <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-lg transition-all active:scale-95">
                      <Send className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setShowWaInput(false)} className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-lg transition-all">
                      <X className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <button onClick={() => setShowWaInput(true)} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all active:scale-95 shadow-lg shadow-emerald-500/20">
                    <MessageCircle className="w-4 h-4" /> Share WA
                  </button>
                )}

                <button onClick={handlePrint} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all active:scale-95 shadow-lg shadow-blue-500/20">
                  <Printer className="w-4 h-4" /> Print PDF
                </button>
                <button onClick={() => setSelectedTx(null)} className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all ml-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* A4 INVOICE CONTENT */}
            <div className="bg-white print:w-full print:m-0 print:p-0">
              
              {/* Invoice Header */}
              <div className="flex justify-between items-start mb-10 break-inside-avoid">
                <div>
                  <h1 className="text-3xl font-black text-blue-600 tracking-tight mb-1">INVOICE</h1>
                  <p className="font-mono text-sm font-bold text-slate-500">{selectedTx.Transaksi_ID}</p>
                </div>
                <div className="text-right">
                  <h2 className="text-xl font-bold text-slate-800">Toko Bangunan Dini Jaya</h2>
                  <p className="text-sm text-slate-500 mt-1">Griyo Pabean 1 Kavling 2, Pabean, Sedati</p>
                  <p className="text-sm text-slate-500">Sidoarjo, Jawa Timur 61253</p>
                  <p className="text-sm text-slate-500">Telp: 0812-3456-7890</p>
                </div>
              </div>

              {/* Invoice Meta */}
              <div className="flex justify-between items-end mb-8 p-5 bg-slate-50 rounded-2xl print:bg-transparent print:p-0 print:mb-6 print:border-b print:border-slate-200 print:rounded-none print:pb-6 break-inside-avoid">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tagihan Kepada</p>
                  <p className="font-bold text-lg text-slate-800">{selectedTx.Pelanggan_ID || 'Walk-in Customer'}</p>
                  <p className="text-sm text-slate-500">Metode Bayar: <span className="font-semibold text-slate-700">{selectedTx.Metode_Bayar}</span></p>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tanggal Transaksi</p>
                  <p className="font-bold text-slate-800">{formatDateTime(selectedTx.Tanggal_Waktu)}</p>
                  <div className="mt-2">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${selectedTx.Status_Lunas === 'LUNAS' ? 'bg-emerald-100 text-emerald-700 border-emerald-200 print:border-none print:p-0' : 'bg-red-100 text-red-700 border-red-200 print:border-none print:p-0'}`}>
                      STATUS: {selectedTx.Status_Lunas}
                    </span>
                  </div>
                </div>
              </div>

              {/* Details Table */}
              <div className="mb-8 min-h-[250px] print:min-h-0">
                {loadingDetails ? (
                  <div className="flex justify-center items-center h-32"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="print:table-header-group">
                      <tr className="border-b-2 border-slate-200">
                        <th className="py-3 text-left font-bold text-slate-600 w-12">No</th>
                        <th className="py-3 text-left font-bold text-slate-600">Deskripsi Barang</th>
                        <th className="py-3 text-right font-bold text-slate-600 w-24">Qty</th>
                        <th className="py-3 text-right font-bold text-slate-600 w-32">Harga Satuan</th>
                        <th className="py-3 text-right font-bold text-slate-600 w-36">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.map((d, i) => (
                        <tr key={d.Detail_ID} className="border-b border-slate-100 break-inside-avoid">
                          <td className="py-4 text-slate-500">{i + 1}</td>
                          <td className="py-4">
                            <p className="font-bold text-slate-800">{getProductName(d.SKU_ID)}</p>
                            <p className="text-xs font-mono text-slate-400 mt-0.5">{d.SKU_ID}</p>
                          </td>
                          <td className="py-4 text-right font-medium text-slate-700">{d.Qty_Terjual} <span className="text-xs text-slate-400">{d.UOM_Terjual}</span></td>
                          <td className="py-4 text-right font-mono text-slate-600">{formatRupiah(d.Harga_Satuan)}</td>
                          <td className="py-4 text-right font-mono font-bold text-slate-800">{formatRupiah(d.Subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Footer Totals */}
              <div className="flex justify-end pt-4 border-t-2 border-slate-200 break-inside-avoid">
                <div className="w-64 space-y-3 print:w-72">
                  <div className="flex justify-between text-sm text-slate-500">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatRupiah(selectedTx.Total_Tagihan)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-slate-500">
                    <span>Pajak (0%)</span>
                    <span className="font-mono">Rp 0</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                    <span className="font-bold text-slate-800">Total Akhir</span>
                    <span className="text-xl font-black font-mono text-blue-600">{formatRupiah(selectedTx.Total_Tagihan)}</span>
                  </div>
                </div>
              </div>
              
              <div className="mt-16 pt-8 border-t border-slate-200 text-center text-xs text-slate-400 print:mt-12 print:pt-4 break-inside-avoid">
                <p>Terima kasih atas kepercayaan Anda berbelanja di Dini Jaya.</p>
                <p>Barang yang sudah dibeli tidak dapat ditukar/dikembalikan kecuali ada perjanjian tertulis.</p>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
