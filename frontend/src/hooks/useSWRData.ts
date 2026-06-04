'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiGet } from '@/lib/api';

/**
 * Custom hook for Stale-While-Revalidate data fetching.
 * Shows cached data instantly, then refreshes from API in background.
 */
export function useSWRData<T>(action: string, params?: Record<string, string>) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setIsRefreshing(true);

      const result = await apiGet(action, params, (freshData) => {
        // Background update callback
        setData(freshData);
        setIsRefreshing(false);
      }, forceRefresh);

      setData(result);
      setError('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [action, params ? JSON.stringify(params) : '']);

  useEffect(() => { load(); }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return { data, isLoading, isRefreshing, error, refresh, setData };
}
