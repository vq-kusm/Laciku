import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LogIn,
  ShieldCheck,
  Store,
  UserCheck,
} from 'lucide-react';
import { StoreProfile, UserAccount } from '../types/pos';
import { downloadUserGuidePdf } from '../utils/pdfGuide';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginViewProps {
  storeProfile: StoreProfile;
  accounts: UserAccount[];
  onLoginSuccess: (account: UserAccount) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  storeProfile,
  accounts,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    const cleanPin = pin.trim();

    if (!cleanUser || !cleanPin) {
      setError('Masukkan username dan PIN terlebih dahulu.');
      return;
    }

    const matched = accounts.find(
      (acc) =>
        acc.username.toLowerCase() === cleanUser && acc.pin === cleanPin
    );

    if (!matched) {
      setError('Username atau PIN salah. Periksa kembali data masuk Anda.');
      return;
    }

    setError(null);
    onLoginSuccess(matched);
  };

  const handleQuickFill = (role: 'owner' | 'kasir') => {
    const sample = accounts.find((a) => a.role === role);
    if (!sample) return;
    setUsername(sample.username);
    setPin(sample.pin);
    setError(null);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-100 px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <div className="h-20 w-full overflow-hidden rounded-xl bg-white flex items-center justify-center">
              <img
                src="./assets/aistudio/Gemini_Generated_Image_t8y1klt8y1klt8y1_dfa1df04.jpeg"
                alt="Laciku POS & Retail"
                className="h-24 w-auto max-w-none scale-125 object-contain"
              />
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              <Store className="h-3.5 w-3.5 text-amber-600" />
              <span className="truncate max-w-[260px]">{storeProfile.name}</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold text-slate-700"
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: owner atau kasir"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="login-pin"
                className="block text-xs font-semibold text-slate-700"
              >
                PIN / Kata Sandi
              </label>
              <div className="relative mt-1">
                <input
                  id="login-pin"
                  type={showPin ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Masukkan PIN"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                >
                  {showPin ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-amber-700"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk ke Aplikasi</span>
            </button>
          </form>

          {/* Quick Role Fill Helpers */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <KeyRound className="h-3.5 w-3.5 text-amber-600" />
              <span>Akses Cepat Demo (Klik untuk isi otomatis)</span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleQuickFill('owner')}
                className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-amber-400 hover:bg-amber-50/50"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    Masuk sebagai Owner
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    owner · PIN 123456
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('kasir')}
                className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-amber-400 hover:bg-amber-50/50"
              >
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    Masuk sebagai Kasir
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    kasir · PIN 112233
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => downloadUserGuidePdf(storeProfile)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5 text-amber-600" />
              <span>Download Panduan (PDF)</span>
            </button>

            <PWAInstallButton variant="light" />
          </div>
        </div>
      </div>
    </div>
  );
};
