import { Bell } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'warning' | 'error' | 'info';
}

interface ToastContainerProps {
  toasts: ToastItem[];
}

const COLOR_MAP: Record<ToastItem['type'], string> = {
  success: 'bg-emerald-600 text-white',
  warning: 'bg-amber-600 text-white',
  error: 'bg-rose-600 text-white',
  info: 'bg-indigo-600 text-white',
};

export function ToastContainer({ toasts }: ToastContainerProps) {
  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`${COLOR_MAP[toast.type]} px-4 py-3 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2.5 pointer-events-auto transition-all duration-200`}
        >
          <Bell className="w-4 h-4 shrink-0" />
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
