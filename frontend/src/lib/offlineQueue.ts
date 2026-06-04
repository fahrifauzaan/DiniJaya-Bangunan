import { apiPost } from './api';

const QUEUE_KEY = 'dj_offline_queue';

interface QueuedTransaction {
  id: string;
  payload: any;
  timestamp: number;
}

export function saveToOfflineQueue(payload: any): void {
  if (typeof window === 'undefined') return;
  
  const queue: QueuedTransaction[] = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  queue.push({
    id: `queue_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    payload,
    timestamp: Date.now()
  });
  
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  
  // Dispatch custom event to notify UI
  window.dispatchEvent(new CustomEvent('offlineQueueUpdated', { detail: queue.length }));
}

export function getOfflineQueueCount(): number {
  if (typeof window === 'undefined') return 0;
  const queue: QueuedTransaction[] = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  return queue.length;
}

export async function processOfflineQueue(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!navigator.onLine) return; // Still offline

  const queue: QueuedTransaction[] = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  if (queue.length === 0) return;

  // Process sequentially to avoid race conditions in Google Apps Script (concurrency limits)
  const remainingQueue: QueuedTransaction[] = [...queue];

  for (const item of queue) {
    try {
      await apiPost('processTransaction', item.payload);
      // Remove from queue upon success
      const index = remainingQueue.findIndex(q => q.id === item.id);
      if (index > -1) remainingQueue.splice(index, 1);
    } catch (error) {
      console.error('Failed to sync offline transaction:', error);
      // If it's a structural error, maybe we shouldn't retry infinitely.
      // But for network issues, we keep it in queue.
      break; 
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remainingQueue));
  window.dispatchEvent(new CustomEvent('offlineQueueUpdated', { detail: remainingQueue.length }));
}

// Auto-sync listener
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    console.log('App is online. Attempting to sync offline queue...');
    processOfflineQueue();
  });
}
