'use client';

import { useRouter } from 'next/navigation';

export default function RefreshButton() {
  const router = useRouter();

  return (
    <button 
      onClick={() => router.refresh()}
      className="bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/10 px-4 py-2 rounded-xl text-sm font-medium transition-all text-slate-100"
    >
      Refresh Data
    </button>
  );
}
