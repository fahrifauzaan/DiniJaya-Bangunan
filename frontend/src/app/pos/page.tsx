'use client';

import React, { useState, useEffect } from 'react';
import { Search, Plus, Minus, X, CreditCard, ChevronLeft, Loader2, CheckCircle2, ShoppingBag, Users, Truck, Banknote, Building2, RefreshCcw } from 'lucide-react';
import Link from 'next/link';
import { apiGet, apiPost, invalidateAllCache } from '@/lib/api';
import { formatRupiah } from '@/lib/api';
import { saveToOfflineQueue, getOfflineQueueCount, processOfflineQueue } from '@/lib/offlineQueue';

type Product = {
  SKU_ID: string;
  Nama_Barang: string;
  Kategori: string;
  Base_UOM: string;
  Harga_Jual_Eceran: number;
  Harga_Jual_Grosir: number;
  Stok_Aktual_Base: number;
};

type Customer = {
  Pelanggan_ID: string;
  Nama_Perusahaan: string;
  Tipe_Pelanggan: string;
  Credit_Limit: number;
};

type CartItem = Product & { qty: number; priceUsed: number; };

type PiutangItem = {
  Transaksi_ID: string;
  Nominal_Tagihan: number;
  Status_Bayar: string;
};

export default function POSPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [piutangData, setPiutangData] = useState<PiutangItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [offlineCount, setOfflineCount] = useState(0);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Checkout settings
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [pricingMode, setPricingMode] = useState<'eceran' | 'grosir'>('eceran');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [deliveryMode, setDeliveryMode] = useState('AMBIL_DITEMPAT');

  const loadData = async (force = false) => {
    if (force) {
      invalidateAllCache();
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    
    try {
      const [prods, custs, piutang, transactions] = await Promise.all([
        apiGet('getProducts', undefined, undefined, force),
        apiGet('getCustomers', undefined, undefined, force),
        apiGet('getPiutang', undefined, undefined, force),
        apiGet('getTransactions', undefined, undefined, force)
      ]);
      
      setProducts(prods);
      setCustomers(custs);
      
      const outstanding = piutang
        .filter((p: any) => p.Status_Bayar === 'BELUM_BAYAR')
        .map((p: any) => {
          const trans = transactions.find((t: any) => t.Transaksi_ID === p.Transaksi_ID);
          return {
            ...p,
            Pelanggan_ID: trans ? trans.Pelanggan_ID : null
          };
        });
      setPiutangData(outstanding);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setOfflineCount(getOfflineQueueCount());
    
    const handleOfflineUpdate = (e: any) => setOfflineCount(e.detail);
    window.addEventListener('offlineQueueUpdated', handleOfflineUpdate);
    
    if (navigator.onLine) processOfflineQueue();

    loadData();

    return () => {
      window.removeEventListener('offlineQueueUpdated', handleOfflineUpdate);
    };
  }, []);

  const filteredProducts = products.filter(p =>
    p.Nama_Barang.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.SKU_ID.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = (product: Product) => {
    const price = pricingMode === 'grosir' ? product.Harga_Jual_Grosir : product.Harga_Jual_Eceran;
    setCart(prev => {
      const existing = prev.find(item => item.SKU_ID === product.SKU_ID);
      if (existing) {
        return prev.map(item =>
          item.SKU_ID === product.SKU_ID ? { ...item, qty: item.qty + 1, priceUsed: price } : item
        );
      }
      return [...prev, { ...product, qty: 1, priceUsed: price }];
    });
  };

  const updateQty = (skuId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.SKU_ID === skuId) {
        const newQty = Math.max(1, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (skuId: string) => {
    setCart(prev => prev.filter(item => item.SKU_ID !== skuId));
  };

  // Recalculate when pricing mode changes
  useEffect(() => {
    setCart(prev => prev.map(item => {
      const price = pricingMode === 'grosir' ? item.Harga_Jual_Grosir : item.Harga_Jual_Eceran;
      return { ...item, priceUsed: price };
    }));
  }, [pricingMode]);

  const totalAmount = cart.reduce((sum, item) => sum + (item.priceUsed * item.qty), 0);
  const statusLunas = paymentMethod === 'TERMIN' ? 'PIUTANG' : 'LUNAS';

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    // Validate termin requires customer
    if (paymentMethod === 'TERMIN') {
      if (!selectedCustomer) {
        alert('Metode TERMIN membutuhkan pelanggan B2B. Silakan pilih pelanggan.');
        return;
      }
      
      // Credit Limit Validation
      const cust = customers.find(c => c.Pelanggan_ID === selectedCustomer);
      if (cust && cust.Tipe_Pelanggan === 'B2B') {
        const outstanding = piutangData
          .filter(p => (p as any).Pelanggan_ID === selectedCustomer)
          .reduce((sum, p) => sum + p.Nominal_Tagihan, 0);
        
        if (outstanding + totalAmount > cust.Credit_Limit) {
          alert(`Transaksi diblokir! Plafon kredit tidak mencukupi.\n\nSisa Plafon: Rp ${formatRupiah(cust.Credit_Limit - outstanding)}\nTagihan Saat Ini: Rp ${formatRupiah(totalAmount)}`);
          return;
        }
      }
    }

    setIsSubmitting(true);

    const payload: any = {
      pelangganId: selectedCustomer,
      kasirId: 'KASIR-01',
      totalTagihan: totalAmount,
      metodeBayar: paymentMethod,
      statusLunas,
      statusKirim: deliveryMode,
      items: cart.map(item => ({
        skuId: item.SKU_ID,
        uomTerjual: item.Base_UOM,
        qtyTerjual: item.qty,
        qtyPotongStok: item.qty,
        hargaSatuan: item.priceUsed,
        subtotal: item.priceUsed * item.qty
      }))
    };

    // Add termin data if TERMIN payment
    if (paymentMethod === 'TERMIN') {
      const now = new Date();
      payload.termin = [
        {
          terminKe: 1,
          tglJatuhTempo: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          nominalTagihan: Math.round(totalAmount * 0.5)
        },
        {
          terminKe: 2,
          tglJatuhTempo: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          nominalTagihan: totalAmount - Math.round(totalAmount * 0.5)
        }
      ];
    }

    try {
      if (!navigator.onLine) {
        throw new Error('OFFLINE_MODE');
      }

      const result = await apiPost('processTransaction', payload);
      setSuccessMsg(`Transaksi ${result.transaksiId} Berhasil!`);
      setCart([]);
      setSelectedCustomer('');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error(err);
      
      // Auto-fallback to Offline Queue if network error
      if (err.message === 'Failed to fetch' || err.message === 'OFFLINE_MODE' || !navigator.onLine) {
        saveToOfflineQueue(payload);
        setSuccessMsg('Tersimpan Offline! Akan disinkronisasi saat jaringan stabil.');
        setCart([]);
        setSelectedCustomer('');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        alert('Gagal memproses: ' + err.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCust = customers.find(c => c.Pelanggan_ID === selectedCustomer);

  return (
    <div className="h-full lg:h-screen flex flex-col lg:flex-row overflow-hidden" style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>

      {/* LEFT: PRODUCTS */}
      <div className="flex-1 flex flex-col p-4 lg:p-6 overflow-hidden relative">

        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2.5 rounded-xl transition-all active:scale-90" style={{ background: 'var(--bg-hover)' }}>
              <ChevronLeft className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
            </Link>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>Kasir POS</h1>
              <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Point of Sale — Dini Jaya</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {offlineCount > 0 && (
              <div className="bg-orange-500/15 text-orange-600 dark:text-orange-400 px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 border border-orange-500/20 whitespace-nowrap">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
                </span>
                {offlineCount} Antre Offline
              </div>
            )}
            <button 
              onClick={() => loadData(true)} 
              disabled={isRefreshing || isLoading}
              className="p-2.5 rounded-xl transition-all border active:scale-[0.97] disabled:opacity-50"
              style={{ background: 'var(--bg-input)', borderColor: 'var(--border-secondary)', color: 'var(--text-secondary)' }}
              title="Refresh Data"
            >
              <RefreshCcw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Pricing Mode Toggle */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setPricingMode('eceran')} 
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all border active:scale-[0.97] ${pricingMode === 'eceran' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : ''}`}
            style={pricingMode !== 'eceran' ? { background: 'var(--bg-input)', color: 'var(--text-muted)', borderColor: 'var(--border-secondary)' } : {}}>
            <Banknote className="w-3.5 h-3.5 inline mr-1.5" /> Harga Eceran
          </button>
          <button onClick={() => setPricingMode('grosir')} 
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all border active:scale-[0.97] ${pricingMode === 'grosir' ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20' : ''}`}
            style={pricingMode !== 'grosir' ? { background: 'var(--bg-input)', color: 'var(--text-muted)', borderColor: 'var(--border-secondary)' } : {}}>
            <Building2 className="w-3.5 h-3.5 inline mr-1.5" /> Harga Grosir
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text" placeholder="Cari SKU atau Nama Barang..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl py-3 pl-11 pr-4 text-sm transition-all"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}
          />
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full" style={{ color: 'var(--text-muted)' }}>
              <Loader2 className="w-6 h-6 animate-spin mb-3" />
              <p className="text-sm">Memuat katalog...</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredProducts.map(product => {
                const price = pricingMode === 'grosir' ? product.Harga_Jual_Grosir : product.Harga_Jual_Eceran;
                const inCart = cart.find(i => i.SKU_ID === product.SKU_ID);
                return (
                  <button
                    key={product.SKU_ID}
                    onClick={() => addToCart(product)}
                    disabled={product.Stok_Aktual_Base <= 0}
                    className={`border rounded-2xl p-4 text-left transition-all flex flex-col justify-between min-h-[130px] relative
                      ${inCart ? 'border-blue-500/30 bg-blue-500/[0.05]' : ''}
                      ${product.Stok_Aktual_Base <= 0 ? 'opacity-40 cursor-not-allowed' : 'active:scale-[0.97] hover:shadow-lg'}
                    `}
                    style={!inCart ? { background: 'var(--bg-card)', borderColor: 'var(--border-secondary)' } : {}}
                    onMouseEnter={e => { if (product.Stok_Aktual_Base > 0 && !inCart) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-hover)'; }}
                    onMouseLeave={e => { if (!inCart) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-secondary)'; }}
                  >
                    {inCart && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center animate-scale-in">
                        {inCart.qty}
                      </div>
                    )}
                    <div>
                      <div className="text-[10px] font-mono mb-0.5" style={{ color: 'var(--text-muted)' }}>{product.SKU_ID}</div>
                      <div className="font-semibold text-sm leading-tight line-clamp-2" style={{ color: 'var(--text-primary)' }}>{product.Nama_Barang}</div>
                    </div>
                    <div className="mt-3 flex items-end justify-between">
                      <div className={`text-base font-bold ${pricingMode === 'grosir' ? 'text-blue-500' : 'text-emerald-500'}`}>
                        {formatRupiah(price)}
                      </div>
                      <div className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>
                        {product.Stok_Aktual_Base} {product.Base_UOM}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Mobile Floating Cart Button */}
        <div className="lg:hidden absolute bottom-0 left-0 right-0 p-4 pt-12 bg-gradient-to-t from-[var(--bg-primary)] via-[var(--bg-primary)] to-transparent z-30 pointer-events-none">
          <button 
            onClick={() => setIsCartOpen(true)}
            className="w-full py-4 rounded-2xl font-bold text-sm flex items-center justify-between px-6 pointer-events-auto transition-all active:scale-[0.98]"
            style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              <span>{cart.reduce((sum, item) => sum + item.qty, 0)} Item</span>
            </div>
            <div className="flex items-center gap-2">
              <span>{formatRupiah(totalAmount)}</span>
              <ChevronLeft className="w-4 h-4 rotate-180" />
            </div>
          </button>
        </div>
      </div>

      {/* RIGHT: CART / MOBILE DRAWER */}
      {/* Mobile Backdrop */}
      {isCartOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity"
          onClick={() => setIsCartOpen(false)}
        />
      )}

      <div 
        className={`fixed lg:static inset-x-0 bottom-0 z-50 w-full lg:w-[380px] h-[85vh] lg:h-screen flex flex-col transition-transform duration-300 ease-out transform lg:translate-y-0 rounded-t-3xl lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.15)] lg:shadow-none
          ${isCartOpen ? 'translate-y-0' : 'translate-y-full'}
        `} 
        style={{ background: 'var(--bg-tertiary)', borderLeft: '1px solid var(--border-secondary)' }}
      >
        {/* Drawer Handle (Mobile) */}
        <div className="lg:hidden flex justify-center pt-3 pb-1" onClick={() => setIsCartOpen(false)}>
          <div className="w-12 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700"></div>
        </div>

        {/* Cart Header - Pinned top */}
        <div className="flex-shrink-0 px-4 lg:px-6 pt-2 lg:pt-6 pb-3 flex justify-between items-center">
          <h2 className="text-lg font-bold flex items-center gap-2 tracking-tight" style={{ color: 'var(--text-primary)' }}>
            <ShoppingBag className="w-5 h-5 text-blue-500" />
            Keranjang
            {cart.length > 0 && <span className="text-xs bg-blue-500/15 text-blue-500 px-2 py-0.5 rounded-full font-bold">{cart.length}</span>}
          </h2>
          <button onClick={() => setIsCartOpen(false)} className="lg:hidden p-2 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-95 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cart Items - Scrollable middle */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-4 lg:px-6 flex flex-col gap-2 pb-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-1" style={{ color: 'var(--text-muted)' }}>
              <ShoppingBag className="w-10 h-10 mb-2 opacity-30" />
              <p className="text-sm">Belum ada barang</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.SKU_ID} className="rounded-xl p-3 flex items-center gap-3 flex-shrink-0 animate-slide-right" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-secondary)' }}>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{item.Nama_Barang}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatRupiah(item.priceUsed)} × {item.qty}</div>
                </div>
                <div className="text-sm font-bold whitespace-nowrap mr-1" style={{ color: 'var(--text-primary)' }}>
                  {formatRupiah(item.priceUsed * item.qty)}
                </div>
                <div className="flex items-center rounded-lg" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)' }}>
                  <button onClick={() => updateQty(item.SKU_ID, -1)} className="p-1.5 transition-colors" style={{ color: 'var(--text-muted)' }}><Minus className="w-3 h-3" /></button>
                  <span className="w-6 text-center text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{item.qty}</span>
                  <button onClick={() => updateQty(item.SKU_ID, 1)} className="p-1.5 transition-colors" style={{ color: 'var(--text-muted)' }}><Plus className="w-3 h-3" /></button>
                </div>
                <button onClick={() => removeFromCart(item.SKU_ID)} className="p-1.5 transition-colors hover:text-red-500" style={{ color: 'var(--text-faint)' }}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Checkout Options - Pinned bottom */}
        <div className="flex-shrink-0 px-4 lg:px-6 pb-4 lg:pb-6 pt-3 space-y-2.5" style={{ borderTop: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)' }}>

          {/* Customer + Payment + Delivery in compact layout */}
          <div className="flex gap-2">
            <select value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}
              className="flex-1 rounded-lg px-2.5 py-2 text-[11px] transition-all min-w-0"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}>
              <option value="">Walk-in (Umum)</option>
              {customers.map(c => <option key={c.Pelanggan_ID} value={c.Pelanggan_ID}>{c.Nama_Perusahaan} ({c.Tipe_Pelanggan})</option>)}
            </select>
          </div>

          {/* Payment Method */}
          <div className="grid grid-cols-3 gap-1.5">
            {['CASH', 'TRANSFER', 'TERMIN'].map(m => (
              <button key={m} onClick={() => setPaymentMethod(m)}
                className="py-1.5 rounded-lg text-[10px] font-bold transition-all active:scale-95"
                style={paymentMethod === m 
                  ? { background: 'var(--text-primary)', color: 'var(--bg-primary)' } 
                  : { background: 'var(--bg-input)', color: 'var(--text-muted)', border: '1px solid var(--border-secondary)' }}>
                {m}
              </button>
            ))}
          </div>

          {/* Delivery Mode */}
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={() => setDeliveryMode('AMBIL_DITEMPAT')}
              className="py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 active:scale-95"
              style={deliveryMode === 'AMBIL_DITEMPAT' 
                ? { background: 'var(--text-primary)', color: 'var(--bg-primary)' } 
                : { background: 'var(--bg-input)', color: 'var(--text-muted)', border: '1px solid var(--border-secondary)' }}>
              <ShoppingBag className="w-3 h-3" /> Ambil
            </button>
            <button onClick={() => setDeliveryMode('PROSES_KIRIM')}
              className={`py-1.5 rounded-lg text-[10px] font-bold border transition-all flex items-center justify-center gap-1 active:scale-95 ${deliveryMode === 'PROSES_KIRIM' ? 'bg-blue-500/15 text-blue-500 border-blue-500/20' : ''}`}
              style={deliveryMode !== 'PROSES_KIRIM' 
                ? { background: 'var(--bg-input)', color: 'var(--text-muted)', border: '1px solid var(--border-secondary)' } 
                : {}}>
              <Truck className="w-3 h-3" /> Kirim
            </button>
          </div>

          {/* B2B Credit Info */}
          {selectedCust && selectedCust.Tipe_Pelanggan === 'B2B' && (
            <div className="bg-blue-500/10 border border-blue-500/15 rounded-lg p-2.5 text-[11px] text-blue-600 dark:text-blue-300 space-y-0.5 animate-slide-down">
              <div className="flex justify-between font-semibold">
                <span>Plafon:</span>
                <span>{formatRupiah(selectedCust.Credit_Limit)}</span>
              </div>
              <div className="flex justify-between text-red-500">
                <span>Piutang:</span>
                <span>{formatRupiah(piutangData.filter(p => (p as any).Pelanggan_ID === selectedCustomer).reduce((sum, p) => sum + p.Nominal_Tagihan, 0))}</span>
              </div>
              <div className="flex justify-between font-bold pt-0.5 border-t border-blue-500/15">
                <span>Sisa:</span>
                <span>{formatRupiah(selectedCust.Credit_Limit - piutangData.filter(p => (p as any).Pelanggan_ID === selectedCustomer).reduce((sum, p) => sum + p.Nominal_Tagihan, 0))}</span>
              </div>
            </div>
          )}

          {/* Termin Info */}
          {paymentMethod === 'TERMIN' && (
            <div className="bg-amber-500/10 border border-amber-500/15 rounded-lg p-2.5 text-[11px] text-amber-600 dark:text-amber-300 animate-slide-down">
              <div className="font-bold mb-0.5">📋 Auto-Split Termin:</div>
              <div>• T1 (50%): {formatRupiah(Math.round(totalAmount * 0.5))} — 30 hari</div>
              <div>• T2 (50%): {formatRupiah(totalAmount - Math.round(totalAmount * 0.5))} — 60 hari</div>
            </div>
          )}

          {/* Total & Checkout */}
          <div className="pt-2.5" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>Total</span>
              <span className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>{formatRupiah(totalAmount)}</span>
            </div>

            {successMsg ? (
              <div className="w-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 py-3 rounded-2xl font-semibold flex items-center justify-center gap-2 border border-emerald-500/20 text-sm animate-scale-in">
                <CheckCircle2 className="w-5 h-5" /> {successMsg}
              </div>
            ) : (
              <button
                onClick={handleCheckout}
                disabled={cart.length === 0 || isSubmitting || (paymentMethod === 'TERMIN' && selectedCust && (piutangData.filter(p => (p as any).Pelanggan_ID === selectedCustomer).reduce((sum, p) => sum + p.Nominal_Tagihan, 0) + totalAmount) > selectedCust.Credit_Limit)}
                className="w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.97] disabled:opacity-30 disabled:active:scale-100 disabled:cursor-not-allowed btn-ripple"
                style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', boxShadow: 'var(--shadow-glow)' }}
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                {isSubmitting ? 'Memproses...' : statusLunas === 'PIUTANG' ? 'Buat Invoice Termin' : 'Bayar Sekarang'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
