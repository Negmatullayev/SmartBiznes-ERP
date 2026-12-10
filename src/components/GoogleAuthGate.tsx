import { Cloud, Layers, LogIn, Moon, RefreshCw, ShieldCheck, Sun, WifiOff } from 'lucide-react';

interface GoogleAuthGateProps {
  isDark: boolean;
  isSigningIn: boolean;
  isOnline: boolean;
  errorMessage: string;
  showRedirectFallback: boolean;
  onToggleTheme: () => void;
  onSignIn: () => Promise<void>;
  onSignInRedirect: () => Promise<void>;
}

export function GoogleAuthGate({
  isDark,
  isSigningIn,
  isOnline,
  errorMessage,
  showRedirectFallback,
  onToggleTheme,
  onSignIn,
  onSignInRedirect,
}: GoogleAuthGateProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-emerald-600 text-white flex items-center justify-center shadow-lg shrink-0">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight">SmartBiznes ERP</h1>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Cloud Firestore bilan doimiy saqlash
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

        <div className="space-y-2">
          <h2 className="text-2xl font-extrabold">Bulutli Bazaga Ulanish</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Barcha savdo, ombor, oshxona, xodimlar va Face ID davomat ma&apos;lumotlari{' '}
            <strong>Firebase Firestore</strong> bazasida xavfsiz saqlanadi. Davom etish uchun
            Google hisobingiz bilan kiring.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
            <Cloud className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Doimiy saqlash</p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Sahifa yangilansa ham ma&apos;lumotlar o&apos;chmaydi.
              </p>
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Xavfsiz himoya</p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Faqat sizning Google hisobingiz ma&apos;lumotlarni boshqaradi.
              </p>
            </div>
          </div>
        </div>

        {!isOnline && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Internet aloqasi uzilgan. Ulanishni tekshiring.</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400 leading-relaxed">
            {errorMessage}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={isSigningIn || !isOnline}
            onClick={() => void onSignIn()}
            className="w-full py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span>{isSigningIn ? 'Ulanmoqda...' : 'Google hisob bilan kirish'}</span>
          </button>

          {showRedirectFallback && (
            <button
              type="button"
              disabled={isSigningIn || !isOnline}
              onClick={() => void onSignInRedirect()}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-700 dark:text-slate-200 font-bold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muqobil usul (Redirect orqali kirish)</span>
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>Muallif: Abubakr Nigmatullayev</span>
          <span>2026-yil 9-dekabr</span>
        </div>
      </div>
    </div>
  );
}
