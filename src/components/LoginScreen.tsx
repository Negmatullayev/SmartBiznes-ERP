import { useState, type FormEvent } from 'react';
import { Layers, Lock, LogIn, Moon, ScanFace, Sun, User } from 'lucide-react';
import type { DemoAccountChip } from '../types/erp';
import { ROLE_CONFIG } from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  demoAccounts: DemoAccountChip[];
  isDark: boolean;
  isLoading: boolean;
  errorMessage: string;
  googleEmail?: string | null;
  onToggleTheme: () => void;
  onLogin: (login: string, password: string) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onGoogleSignOut?: () => Promise<void>;
  onInfoToast: (msg: string) => void;
}

export function LoginScreen({
  demoAccounts,
  isDark,
  isLoading,
  errorMessage,
  googleEmail,
  onToggleTheme,
  onLogin,
  onResetDemo,
  onGoogleSignOut,
  onInfoToast,
}: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onLogin(username, password);
  };

  const handleChipSelect = (acc: DemoAccountChip) => {
    setUsername(acc.login);
    setPassword('1234');
    onInfoToast(`"${acc.login}" logini kiritildi — endi "Tizimga Kirish"ni bosing`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 bg-slate-900/95 rounded-3xl shadow-2xl border border-slate-800 overflow-hidden">
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
          <div>
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-emerald-600 text-white flex items-center justify-center shadow-lg shrink-0">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-extrabold text-lg tracking-tight">SmartBiznes ERP</h1>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Magazin · Oshxona · Ombor · Face ID
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                title="Mavzu"
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition shrink-0"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <h2 className="text-2xl font-extrabold mb-1">Tizimga Kirish</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Shaxsiy <strong>Login</strong> va <strong>Parol</strong>ingizni kiriting. Ishchilar kirgandan so&apos;ng{' '}
              <strong>Face ID</strong> tasdig&apos;idan o&apos;tishi shart.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1.5">
                  Login
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masalan: kassir"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1.5">
                  Parol
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>{isLoading ? 'Tekshirilmoqda...' : 'Tizimga Kirish'}</span>
              </button>
            </form>

            <div className="mt-3">
              <PWAInstallButton className="w-full" />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>Muallif: Abubakr Nigmatullayev · 2026-12-09</span>
              <button
                type="button"
                onClick={onResetDemo}
                className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
              >
                Ma&apos;lumotlarni 0 ga tiklash
              </button>
            </div>
            {googleEmail && onGoogleSignOut && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <span className="truncate">Cloud baza: {googleEmail}</span>
                <button
                  type="button"
                  onClick={() => void onGoogleSignOut()}
                  className="text-rose-600 dark:text-rose-400 font-bold hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
                >
                  Google hisobdan chiqish
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-slate-900/90 text-white p-6 sm:p-10 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-slate-800">
          <div>
            <span className="text-xs font-bold text-emerald-400">Tizim Rollari</span>
            <h3 className="text-xl font-extrabold mt-2 mb-1">Xodim Kirish Hisoblari</h3>
            <p className="text-xs text-slate-400 mb-5">
              Rolni tanlang — login va boshlang&apos;ich PIN (1234) avtomatik to&apos;ldiriladi, so&apos;ng{' '}
              <strong>&quot;Tizimga Kirish&quot;</strong> tugmasini bosing:
            </p>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {demoAccounts.map((emp) => {
                const cfg = ROLE_CONFIG[emp.role];
                const statusLabel =
                  emp.faceStatus === 'checked_in'
                    ? 'Ishda (Face ID tasdiqlangan)'
                    : emp.faceStatus === 'checked_out'
                      ? 'Ishdan chiqqan'
                      : 'Face ID kutilmoqda';
                const statusColor =
                  emp.faceStatus === 'checked_in'
                    ? 'text-emerald-400'
                    : emp.faceStatus === 'checked_out'
                      ? 'text-amber-400'
                      : 'text-rose-400';

                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => handleChipSelect(emp)}
                    className="w-full p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-indigo-500 transition flex items-center justify-between text-left group gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-white group-hover:text-indigo-300 transition truncate">
                          {emp.name}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">· {cfg.label}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 font-mono">
                        <span>
                          Login: <strong className="text-slate-200">{emp.login}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-sans font-semibold ${statusColor}`}>{statusLabel}</span>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-slate-700/90 group-hover:bg-indigo-600 text-xs font-bold text-white transition whitespace-nowrap shrink-0">
                      Tanlash
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 space-y-1.5">
            <p className="font-bold text-amber-400 flex items-center gap-1.5">
              <ScanFace className="w-4 h-4" /> Qanday Ishlaydi?
            </p>
            <p className="text-slate-400 leading-relaxed">
              Ishchi login-parol bilan kirishi bilan <strong>Face ID Qulfi</strong> chiqadi. Kamera yuzni
              ko&apos;rmaguncha tizim API va bo&apos;limlari yopiq turadi. 1 marta Face ID o&apos;tgach, ishchi
              paneli to&apos;liq ochiladi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
