const API_URL = 'https://script.google.com/macros/s/AKfycbz5CySqkvdDwle9bk9bc9sBr4QLzhjKfBBPtUXBhDBQgIgeoR1lSv1ajikvqsAa_vLRCg/exec';

// =====================================================
// CACHE LAYER (Stale-While-Revalidate)
// =====================================================
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface CacheEntry {
  data: any;
  timestamp: number;
}

function getCacheKey(action: string, params?: Record<string, string>): string {
  const p = params ? JSON.stringify(params) : '';
  return `dj_cache_${action}_${p}`;
}

function getFromCache(key: string): CacheEntry | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setCache(key: string, data: any): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {
    // Storage full — clear old entries
    clearOldCache();
  }
}

function clearOldCache(): void {
  if (typeof window === 'undefined') return;
  const keys = Object.keys(localStorage).filter(k => k.startsWith('dj_cache_'));
  keys.forEach(k => localStorage.removeItem(k));
}

// Invalidate cache for specific actions after write operations
export function invalidateCache(...actions: string[]): void {
  if (typeof window === 'undefined') return;
  const keys = Object.keys(localStorage).filter(k => k.startsWith('dj_cache_'));
  keys.forEach(k => {
    if (actions.some(a => k.includes(a))) {
      localStorage.removeItem(k);
    }
  });
}

// Invalidate ALL cache (used after write operations that affect multiple views)
export function invalidateAllCache(): void {
  clearOldCache();
}

// =====================================================
// API FUNCTIONS WITH CACHING
// =====================================================

/**
 * Fetch data with Stale-While-Revalidate strategy.
 * Returns cached data instantly if available, then refreshes in background.
 * 
 * @param action - API action name
 * @param params - Optional query parameters
 * @param onFreshData - Callback when fresh data arrives (for background updates)
 */
export async function apiGet(
  action: string, 
  params?: Record<string, string>,
  onFreshData?: (data: any) => void,
  force = false
): Promise<any> {
  const cacheKey = getCacheKey(action, params);
  const cached = force ? null : getFromCache(cacheKey);

  // If we have fresh cache (< TTL), return it immediately (unless forced)
  if (!force && cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
    // Still revalidate in background if callback provided
    if (onFreshData) {
      fetchFresh(action, params).then(data => {
        setCache(cacheKey, data);
        onFreshData(data);
      }).catch(() => {}); // Silent fail on background refresh
    }
    return cached.data;
  }

  // If we have stale cache, return it but also fetch fresh (unless forced)
  if (!force && cached) {
    fetchFresh(action, params).then(data => {
      setCache(cacheKey, data);
      if (onFreshData) onFreshData(data);
    }).catch(() => {});
    return cached.data;
  }

  // No cache at all or forced — fetch fresh (will show loading state)
  const data = await fetchFresh(action, params);
  setCache(cacheKey, data);
  return data;
}

async function fetchFresh(action: string, params?: Record<string, string>): Promise<any> {
  const url = new URL(API_URL);
  url.searchParams.set('action', action);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  const res = await fetch(url.toString(), { cache: 'no-store' });
  const json = await res.json();
  if (json.status !== 'success') throw new Error(json.message || 'API Error');
  return json.data;
}

/**
 * POST data to API (write operations). Automatically invalidates related caches.
 */
export async function apiPost(action: string, payload: any): Promise<any> {
  const url = new URL(API_URL);
  url.searchParams.set('action', action);
  const res = await fetch(url.toString(), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (json.status !== 'success') throw new Error(json.message || 'API Error');

  // Smart cache invalidation based on action
  const invalidationMap: Record<string, string[]> = {
    processTransaction: ['getProducts', 'getTransactions', 'getPiutang', 'getDeliveries', 'getDashboardStats'],
    addProduct: ['getProducts', 'getDashboardStats'],
    updateProduct: ['getProducts', 'getDashboardStats'],
    deleteProduct: ['getProducts', 'getDashboardStats'],
    addCustomer: ['getCustomers'],
    updateCustomer: ['getCustomers'],
    deleteCustomer: ['getCustomers'],
    addPiutangPayment: ['getPiutang', 'getTransactions', 'getDashboardStats'],
    updateDeliveryStatus: ['getDeliveries', 'getTransactions', 'getDashboardStats'],
    addUOMConversion: ['getUOMConversions'],
    deleteUOMConversion: ['getUOMConversions'],
  };

  const toInvalidate = invalidationMap[action];
  if (toInvalidate) {
    invalidateCache(...toInvalidate);
  }

  return json.data;
}

// =====================================================
// FORMATTING UTILITIES
// =====================================================

export function formatRupiah(num: number): string {
  return 'Rp ' + num.toLocaleString('id-ID');
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', { 
      day: '2-digit', month: 'short', year: 'numeric' 
    });
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', { 
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
}
