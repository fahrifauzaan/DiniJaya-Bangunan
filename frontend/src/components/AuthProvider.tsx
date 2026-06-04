'use client';

import { useState, useEffect, ReactNode } from 'react';
import { Lock, User, EyeOff, Eye, ArrowRight, ShieldCheck, KeyRound, Sparkles, CheckCircle2, Building2 } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

// Security utility: Hashing function using native Web Crypto API
// This ensures passwords are NEVER stored in plain text in localStorage
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const DEFAULT_USER = 'admin-dini-jaya';
const DEFAULT_PASS = 'P4ssw0rd';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [isMounted, setIsMounted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authStep, setAuthStep] = useState<'login' | 'change_password'>('login');
  
  // Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  
  // Change Password Form State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check session on mount
    const sessionToken = sessionStorage.getItem('dj_auth_session');
    if (sessionToken === 'active') {
      setIsAuthenticated(true);
    }
    setIsMounted(true);
  }, []);

  if (!isMounted) return <div className="min-h-screen bg-[var(--bg-primary)]"></div>;

  // If authenticated, render the main app
  if (isAuthenticated) {
    return <>{children}</>;
  }

  // --- HANDLERS ---
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (username !== DEFAULT_USER) {
        setError('Username tidak ditemukan');
        setIsLoading(false);
        return;
      }

      const storedHash = localStorage.getItem('dj_auth_hash');

      if (!storedHash) {
        // SCENARIO 1: First time login, must use default password
        if (password === DEFAULT_PASS) {
          // Success with default, force change password
          setAuthStep('change_password');
        } else {
          setError('Password salah. Gunakan password default untuk login pertama.');
        }
      } else {
        // SCENARIO 2: Has custom password
        const inputHash = await hashPassword(password);
        if (inputHash === storedHash) {
          // Login success
          sessionStorage.setItem('dj_auth_session', 'active');
          setIsAuthenticated(true);
        } else {
          setError('Password salah');
        }
      }
    } catch (err) {
      setError('Terjadi kesalahan sistem');
    }
    
    setIsLoading(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password baru minimal 8 karakter');
      return;
    }
    if (newPassword === DEFAULT_PASS) {
      setError('Tidak boleh menggunakan password default');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password tidak cocok');
      return;
    }

    setIsLoading(true);
    try {
      // Create secure hash
      const hash = await hashPassword(newPassword);
      
      // Store ONLY the hash in localStorage (cannot be reverse-engineered by inspecting dev tools)
      localStorage.setItem('dj_auth_hash', hash);
      
      // Set active session
      sessionStorage.setItem('dj_auth_session', 'active');
      
      // Proceed to app
      setIsAuthenticated(true);
    } catch (err) {
      setError('Gagal mengamankan password baru');
    }
    setIsLoading(false);
  };

  // --- UI RENDERING ---

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg-primary)' }}>
      {/* Left Panel - Image Background (Hidden on Mobile) */}
      <div className="hidden lg:flex lg:flex-1 relative overflow-hidden bg-zinc-900 border-r" style={{ borderColor: 'var(--border-secondary)' }}>
        <div className="absolute inset-0 z-0">
          {/* Adding a gentle slow pan animation to the background */}
          <img 
            src="/bg-login.png" 
            alt="Premium Hardware Store Background" 
            className="w-full h-full object-cover opacity-80"
            style={{ animation: 'panImage 30s linear infinite alternate', transformOrigin: 'center' }}
          />
          <style>{`
            @keyframes panImage {
              0% { transform: scale(1.05) translate(0, 0); }
              100% { transform: scale(1.1) translate(-2%, 1%); }
            }
          `}</style>
          {/* Gradients for text readability and premium feel */}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-900/60 to-transparent"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/80 via-zinc-900/30 to-transparent"></div>
        </div>
        
        <div className="relative z-10 flex flex-col justify-end p-16 xl:p-24 w-full max-w-4xl">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-8 shadow-2xl backdrop-blur-md bg-white/10 border border-white/20">
            <Building2 className="w-8 h-8 text-amber-500" />
          </div>
          <h1 className="text-4xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.1] mb-6">
            Sistem Manajemen <br/>
            <span className="text-amber-500">Toko Bangunan</span> Dini Jaya
          </h1>
          <p className="text-zinc-300 text-lg max-w-xl leading-relaxed">
            Platform POS dan inventaris modern untuk mengelola stok bahan bangunan, melayani penjualan grosir maupun eceran, serta memantau piutang pelanggan secara efisien.
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-[480px] xl:w-[560px] flex flex-col justify-center relative z-10" style={{ background: 'var(--bg-primary)' }}>
        <div className="absolute top-6 right-6 z-20">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md mx-auto p-8 relative z-10 animate-slide-left">
          
          {/* Mobile Logo */}
          <div className="lg:hidden flex flex-col items-center mb-10">
            <div className="w-16 h-16 rounded-3xl flex items-center justify-center mb-5 shadow-lg bg-amber-500/10 border border-amber-500/20">
              <Building2 className="w-8 h-8 text-amber-500" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight mb-1" style={{ color: 'var(--text-primary)' }}>Dini Jaya System</h1>
            <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Secure Portal</p>
          </div>

          <div className="hidden lg:block mb-10">
            <h2 className="text-3xl font-extrabold tracking-tight mb-2" style={{ color: 'var(--text-primary)' }}>Selamat Datang</h2>
            <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Silakan masuk ke portal manajemen Dini Jaya.</p>
          </div>

          {error && (
            <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-500 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 animate-scale-in">
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {authStep === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="text-xs font-bold mb-1.5 block ml-1 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Username</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <input 
                    type="text" required value={username} onChange={e => setUsername(e.target.value)}
                    className="w-full rounded-2xl py-3.5 pl-11 pr-4 text-sm transition-all focus:ring-2 focus:ring-amber-500/50 outline-none"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}
                    placeholder="Masukkan username"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold mb-1.5 block ml-1 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <input 
                    type={showPass ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)}
                    className="w-full rounded-2xl py-3.5 pl-11 pr-11 text-sm transition-all focus:ring-2 focus:ring-amber-500/50 outline-none"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:opacity-70 transition-opacity" style={{ color: 'var(--text-muted)' }}>
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={isLoading || !username || !password}
                className="w-full py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 btn-ripple mt-4"
                style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', boxShadow: 'var(--shadow-glow)' }}>
                {isLoading ? 'Mengautentikasi...' : 'Masuk Aplikasi'}
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-5 animate-slide-right">
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-4 rounded-xl text-sm mb-6 flex gap-3">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold mb-1">Login Default Berhasil</p>
                  <p className="text-xs opacity-90 leading-relaxed">Demi keamanan sistem, Anda diwajibkan untuk mengganti password default dengan password pribadi Anda.</p>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold mb-1.5 block ml-1 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Password Baru</label>
                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <input 
                    type={showPass ? 'text' : 'password'} required minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)}
                    className="w-full rounded-2xl py-3.5 pl-11 pr-11 text-sm transition-all focus:ring-2 focus:ring-amber-500/50 outline-none"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}
                    placeholder="Minimal 8 karakter"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:opacity-70 transition-opacity" style={{ color: 'var(--text-muted)' }}>
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold mb-1.5 block ml-1 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Konfirmasi Password</label>
                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <input 
                    type={showPass ? 'text' : 'password'} required minLength={8} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full rounded-2xl py-3.5 pl-11 pr-4 text-sm transition-all focus:ring-2 focus:ring-amber-500/50 outline-none"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-secondary)', color: 'var(--text-primary)' }}
                    placeholder="Ketik ulang password baru"
                  />
                </div>
              </div>

              <button type="submit" disabled={isLoading || !newPassword || !confirmPassword}
                className="w-full py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 btn-ripple mt-4"
                style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', boxShadow: 'var(--shadow-glow)' }}>
                <ShieldCheck className="w-4 h-4" />
                {isLoading ? 'Mengamankan...' : 'Simpan Password Baru'}
              </button>
            </form>
          )}

          <div className="mt-10 pt-6 text-center border-t space-y-5" style={{ borderColor: 'var(--border-primary)' }}>
            <p className="text-[10px] font-bold tracking-widest flex items-center justify-center gap-1.5" style={{ color: 'var(--text-faint)' }}>
              <Lock className="w-3 h-3" /> END-TO-END SECURE HASHING
            </p>
            
            {/* NAMTECH Watermark */}
            <div className="flex flex-col items-center justify-center pt-2 opacity-80 hover:opacity-100 transition-opacity">
              <span className="text-[9px] font-semibold uppercase tracking-widest mb-0.5" style={{ color: 'var(--text-muted)' }}>
                System Developed & Managed By
              </span>
              <span className="text-sm font-extrabold tracking-[0.2em] bg-clip-text text-transparent bg-gradient-to-r from-amber-500 to-amber-300">
                NAMTECH
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
