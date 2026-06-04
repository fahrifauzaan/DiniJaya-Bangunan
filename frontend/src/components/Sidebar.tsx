'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  CreditCard, 
  Package, 
  Users, 
  FileText, 
  Wallet, 
  Truck,
  Layers,
  X,
  Menu,
  Sparkles,
  LogOut
} from 'lucide-react';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, color: '#6366F1' },
  { href: '/pos', label: 'Kasir POS', icon: CreditCard, color: '#10B981' },
  { href: '/barang', label: 'Master Barang', icon: Package, color: '#3B82F6' },
  { href: '/pelanggan', label: 'Pelanggan', icon: Users, color: '#A855F7' },
  { href: '/transaksi', label: 'Riwayat Transaksi', icon: FileText, color: '#F59E0B' },
  { href: '/piutang', label: 'Piutang & Termin', icon: Wallet, color: '#EF4444' },
  { href: '/pengiriman', label: 'Pengiriman', icon: Truck, color: '#06B6D4' },
  { href: '/uom', label: 'Konversi UOM', icon: Layers, color: '#8B5CF6' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    sessionStorage.removeItem('dj_auth_session');
    window.location.reload();
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-5 left-5 z-50 p-2.5 backdrop-blur-xl rounded-2xl transition-all active:scale-90 print:hidden"
        style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)' }}
      >
        <Menu className="w-5 h-5" style={{ color: 'var(--text-tertiary)' }} />
      </button>

      {/* Mobile Overlay */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 backdrop-blur-sm z-40 modal-overlay print:hidden"
          style={{ background: 'var(--overlay-bg)' }}
          onClick={() => setIsOpen(false)} 
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 left-0 z-50 lg:z-auto
        h-screen w-[260px] flex-shrink-0
        backdrop-blur-2xl
        flex flex-col py-6 px-4
        transition-transform duration-300 ease-out print:hidden
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}
        style={{ 
          background: 'var(--bg-secondary)', 
          borderRight: '1px solid var(--border-primary)' 
        }}
      >
        {/* Close button mobile */}
        <button 
          onClick={() => setIsOpen(false)}
          className="lg:hidden absolute top-4 right-4 p-1.5 hover:opacity-70 transition-all active:scale-90"
          style={{ color: 'var(--text-muted)' }}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Logo */}
        <div className="px-3 mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center animate-pulse-glow"
              style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold gradient-text tracking-tight leading-tight">
                Dini Jaya
              </h1>
              <p className="text-[10px] tracking-[0.15em] uppercase font-medium" style={{ color: 'var(--text-muted)' }}>
                Inventory System
              </p>
            </div>
          </div>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 flex flex-col gap-0.5 overflow-y-auto no-scrollbar">
          {navItems.map((item, index) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 group ${isActive ? 'active' : ''}`}
                style={{
                  background: isActive ? 'var(--bg-active)' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  animationDelay: `${index * 0.05}s`,
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)';
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                  }
                }}
              >
                <div 
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110"
                  style={{
                    background: isActive ? `${item.color}20` : 'transparent',
                  }}
                >
                  <item.icon 
                    className="w-[16px] h-[16px] transition-all duration-300"
                    style={{ color: isActive ? item.color : 'inherit' }}
                  />
                </div>
                <span className="flex-1">{item.label}</span>
                {isActive && (
                  <div className="w-1.5 h-1.5 rounded-full animate-scale-in" style={{ background: item.color }} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Theme Toggle */}
        <div className="px-1 pt-4 pb-3" style={{ borderTop: '1px solid var(--border-primary)' }}>
          <ThemeToggle />
        </div>

        {/* Footer */}
        <div className="px-3 pt-3" style={{ borderTop: '1px solid var(--border-primary)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl p-[1.5px] animate-gradient-x"
                style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6, #06B6D4, #6366F1)' }}>
                <div className="h-full w-full rounded-[10px] flex items-center justify-center"
                  style={{ background: 'var(--bg-secondary)' }}>
                  <span className="text-[10px] font-bold" style={{ color: 'var(--text-primary)' }}>DJ</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Admin Kasir</div>
                <div className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>Dini Jaya Store</div>
              </div>
            </div>
            
            <button 
              onClick={handleLogout}
              className="p-2 rounded-lg transition-all text-red-500 hover:bg-red-500/10 active:scale-90"
              title="Keluar (Logout)"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
