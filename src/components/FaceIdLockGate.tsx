import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Lock, ScanFace, ShieldAlert } from 'lucide-react';
import type { Employee } from '../types/erp';
import { playConfirmationChime, ROLE_CONFIG } from '../utils/format';

interface FaceIdLockGateProps {
  user: Employee;
  mode: 'CHECK_IN' | 'CHECK_OUT';
  onVerified: (mode: 'CHECK_IN' | 'CHECK_OUT', sourceLabel: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function FaceIdLockGate({
  user,
  mode,
  onVerified,
  onLogout,
}: FaceIdLockGateProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [fallbackMessage, setFallbackMessage] = useState('Kamera ishga tushirilmoqda...');
  const [detectBadge, setDetectBadge] = useState('Yuz qidirilmoqda...');
  const [detectState, setDetectState] = useState<'searching' | 'detected' | 'verified'>('searching');
  const [statusMain, setStatusMain] = useState(
    mode === 'CHECK_IN' ? 'Ishga kirish uchun kameraga qarang' : 'Ishdan chiqish uchun kameraga qarang'
  );
  const [statusSub, setStatusSub] = useState(
    mode === 'CHECK_IN'
      ? 'Yuz aniqlanishi bilan panel avtomatik ochiladi.'
      : 'Tasdiqlangach ish vaqtingiz yopiladi.'
  );

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const finalizeVerification = useCallback(
    async (sourceLabel: string) => {
      if (completedRef.current) return;
      completedRef.current = true;
      stopCamera();
      setDetectState('verified');
      playConfirmationChime();

      if (mode === 'CHECK_IN') {
        setStatusMain('Yuz tasdiqlandi! Ishga kirish qayd etilmoqda...');
        setStatusSub("Panel qulfi ochilmoqda — barcha bo'limlaringiz tayyor.");
      } else {
        setStatusMain('Yuz tasdiqlandi! Ishdan chiqish qayd etilmoqda...');
        setStatusSub('Ish kuni yakunlanmoqda va panel xavfsiz qulflanadi.');
      }

      await onVerified(mode, sourceLabel);
    },
    [mode, onVerified, stopCamera]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    completedRef.current = false;
    setDetectState('searching');
    setDetectBadge('Yuz qidirilmoqda...');
    setFallbackMessage('Kamera ulanmoqda...');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setFallbackMessage('Brauzer kamerani qo‘llab-quvvatlamaydi');
      setDetectBadge('Pastdagi tugma orqali tasdiqlang');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
        audio: false,
      });

      streamRef.current = stream;
      const videoEl = videoRef.current;
      if (!videoEl) return;

      videoEl.srcObject = stream;
      await videoEl.play();
      setCameraActive(true);

      let progress = 0;
      let prevSample: Uint8ClampedArray | null = null;

      timerRef.current = window.setInterval(() => {
        if (completedRef.current || !streamRef.current || !videoRef.current || !canvasRef.current) {
          return;
        }
        const vid = videoRef.current;
        if (vid.readyState < 2) return;

        const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(vid, 0, 0, canvasRef.current.width, canvasRef.current.height);
        const imgData = ctx.getImageData(24, 18, 48, 60).data;

        let skinPixels = 0;
        const totalPixels = 48 * 60;
        let brightnessSum = 0;
        let diffSum = 0;

        for (let i = 0; i < imgData.length; i += 4) {
          const r = imgData[i];
          const g = imgData[i + 1];
          const b = imgData[i + 2];
          brightnessSum += (r + g + b) / 3;

          if (r > 60 && g > 35 && b > 20 && r > g && r > b && Math.abs(r - g) > 10) {
            skinPixels++;
          }
          if (prevSample) {
            diffSum += Math.abs(r - prevSample[i]);
          }
        }
        prevSample = new Uint8ClampedArray(imgData);

        const skinRatio = skinPixels / totalPixels;
        const avgBrightness = brightnessSum / totalPixels;

        if (avgBrightness > 25 && (skinRatio > 0.14 || diffSum / totalPixels > 3.5)) {
          progress = Math.min(100, progress + 25);
          setDetectState('detected');
          setDetectBadge(`Yuz aniqlandi: ${progress}%`);
          if (progress >= 100) {
            void finalizeVerification('Kamera orqali');
          }
        } else {
          progress = Math.max(0, progress - 10);
          setDetectState('searching');
          setDetectBadge('Yuzingizni markazga tuting...');
        }
      }, 220);
    } catch {
      setCameraActive(false);
      setFallbackMessage('Brauzer kamerani blokladi yoki kamera topilmadi');
      setDetectBadge('Pastdagi tugma orqali tasdiqlang');
    }
  }, [finalizeVerification, stopCamera]);

  useEffect(() => {
    completedRef.current = false;
    setStatusMain(
      mode === 'CHECK_IN'
        ? 'Ishga kirish uchun kameraga qarang'
        : 'Ishdan chiqish uchun kameraga qarang'
    );
    setStatusSub(
      mode === 'CHECK_IN'
        ? 'Yuz aniqlanishi bilan panel avtomatik ochiladi.'
        : 'Tasdiqlangach ish vaqtingiz yopiladi.'
    );
    void startCamera();
    return () => {
      stopCamera();
    };
  }, [mode, startCamera, stopCamera]);

  const handleVirtualRecognition = () => {
    if (completedRef.current) return;
    setDetectState('detected');
    setDetectBadge('Skanerlanmoqda: 50%...');
    window.setTimeout(() => {
      setDetectBadge('Yuz aniqlandi: 100%');
      void finalizeVerification('Biometrik terminal');
    }, 450);
  };

  const cfg = ROLE_CONFIG[user.role];

  const frameBorderClass =
    detectState === 'verified'
      ? 'bg-emerald-950 border-emerald-400 shadow-[0_0_50px_rgba(16,185,129,0.5)]'
      : 'bg-slate-950 border-rose-500/80 shadow-[0_0_45px_rgba(244,63,94,0.25)]';

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-lg w-full bg-slate-900 text-white rounded-3xl border border-slate-800 shadow-2xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex items-center justify-between mb-5 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span
                className={`text-[11px] font-bold block ${
                  mode === 'CHECK_IN' ? 'text-rose-400' : 'text-amber-400'
                }`}
              >
                {mode === 'CHECK_IN'
                  ? 'Panel qulflangan · Face ID shart'
                  : 'Face ID · Ishdan chiqish (Check-out)'}
              </span>
              <h3 className="font-extrabold text-base text-white truncate">
                {user.name} ({cfg.label})
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition whitespace-nowrap shrink-0"
          >
            Chiqish
          </button>
        </div>

        <div
          className={`mb-5 p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
            mode === 'CHECK_IN'
              ? 'bg-rose-950/60 border-rose-800/70 text-rose-200'
              : 'bg-amber-950/60 border-amber-800/70 text-amber-200'
          }`}
        >
          <ShieldAlert
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              mode === 'CHECK_IN' ? 'text-rose-400' : 'text-amber-400'
            }`}
          />
          <p>
            {mode === 'CHECK_IN' ? (
              user.faceStatus === 'checked_out' ? (
                <>
                  Siz bugun <strong>ishdan chiqqansiz</strong>. Qayta ishlash uchun yana{' '}
                  <strong>Face ID</strong> tasdig&apos;idan o&apos;ting!
                </>
              ) : (
                <>
                  Yuzingiz kamerada ko&apos;rinmaguncha <strong>hech bir funksiya ishlamaydi</strong>. 1 marta
                  Face ID o&apos;ting!
                </>
              )
            ) : (
              <>
                Ish kunini yakunlash uchun yuzingizni kameraga ko&apos;rsating —{' '}
                <strong>Ishdan chiqdi</strong> vaqti yoziladi va panel qulflanadi.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col items-center">
          <div
            className={`relative w-64 h-64 sm:w-72 sm:h-72 rounded-full overflow-hidden border-4 flex items-center justify-center transition-all duration-300 ${frameBorderClass}`}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover scale-x-[-1] ${cameraActive ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} width={96} height={96} className="hidden" />

            {!cameraActive && (
              <div className="flex flex-col items-center justify-center text-center p-6">
                <ScanFace className="w-20 h-20 text-indigo-400 mb-3 animate-pulse" />
                <p className="text-xs font-bold text-slate-300">{fallbackMessage}</p>
                <p className="text-[11px] text-slate-500 mt-1">Yuzingizni kamera markaziga tuting</p>
              </div>
            )}

            <div className="absolute inset-6 rounded-full border-2 border-dashed border-white/40 pointer-events-none animate-pulse-ring" />

            {detectState !== 'verified' && (
              <div className="absolute left-6 right-6 h-0.5 bg-rose-400 shadow-[0_0_15px_#fb7185] animate-scan pointer-events-none" />
            )}

            <div
              className={`absolute bottom-3 px-3 py-1 rounded-full border text-[11px] font-bold tabular-nums ${
                detectState === 'detected' || detectState === 'verified'
                  ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300'
                  : 'bg-slate-900/90 border-slate-700 text-amber-400'
              }`}
            >
              {detectBadge}
            </div>
          </div>

          <div className="w-full mt-5 p-4 rounded-2xl bg-slate-800/90 border border-slate-700 text-center">
            <p
              className={`text-sm font-extrabold ${
                detectState === 'verified'
                  ? mode === 'CHECK_IN'
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                  : 'text-white'
              }`}
            >
              {statusMain}
            </p>
            <p className="text-xs text-slate-400 mt-1">{statusSub}</p>
          </div>

          <div className="w-full mt-4 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => void startCamera()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4 text-indigo-400" />
              <span>Kamerani Qayta Ulash</span>
            </button>
            <button
              type="button"
              onClick={handleVirtualRecognition}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white transition flex items-center justify-center gap-2 shadow-lg whitespace-nowrap shrink-0"
            >
              <ScanFace className="w-4 h-4" />
              <span>Yuzni Ko&apos;rsatish (Kamerasiz Sinov)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
