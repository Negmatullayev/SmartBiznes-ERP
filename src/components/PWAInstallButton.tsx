import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Package, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
}

export function PWAInstallButton({ className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const currentUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://smartbiznes-erp.vercel.app';
  const productionUrl = 'https://smartbiznes-erp.vercel.app';
  const targetShareUrl = isInIframe ? productionUrl : currentUrl;

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async (urlToCopy: string) => {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Ilovani telefonga o&apos;rnatish</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold">Telefonga o&apos;rnatish / APK</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInIframe && (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                Hozir ilova ichki ko&apos;rib chiqish oynasida ochilgan. Telefonga o&apos;rnatish tugmasi
                to&apos;g&apos;ridan-to&apos;g&apos;ri brauzerda (alohida sahifada) ochilganda ishlaydi.
              </div>
            )}

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isIOS ? (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    1. iPhone / iPad (Safari):
                  </p>
                  <p>
                    Pastki paneldagi <strong>Share (Ulashish)</strong> belgisini bosing va{' '}
                    <strong>Add to Home Screen (Bosh ekranga qo&apos;shish)</strong> bandini tanlang.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    1. Android / Kompyuter (Chrome):
                  </p>
                  <p>
                    Brauzerning o&apos;ng yuqori qismidagi <strong>⋮ (uch nuqta)</strong> menyusini
                    ochib, <strong>Ilovani o&apos;rnatish (Add to Home screen)</strong> ni bosing.
                  </p>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>2. Boshqalarga yuboriladigan .APK fayl yasash:</span>
                </p>
                <p>
                  Saytingizni Vercel&apos;ga yangilab yuklaganingizdan so&apos;ng,{' '}
                  <strong>PWABuilder</strong> orqali tayyor Android <code>.apk</code> fayl olishingiz
                  mumkin:
                </p>
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <code className="text-[11px] font-mono font-bold truncate">{targetShareUrl}</code>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl(targetShareUrl)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white font-bold flex items-center gap-1 shrink-0"
                  >
                    {copiedUrl ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedUrl ? 'Nusxalandi' : 'Nusxalash'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition"
                  >
                    <span>Alohida oynada ochish</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="https://www.pwabuilder.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-white font-bold transition"
                  >
                    <span>PWABuilder (.APK)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
            >
              Tushunarli
            </button>
          </div>
        </div>
      )}
    </>
  );
}
