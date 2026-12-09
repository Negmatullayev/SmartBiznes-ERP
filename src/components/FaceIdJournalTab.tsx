import { ScanFace } from 'lucide-react';
import type { Employee } from '../types/erp';

interface FaceIdJournalTabProps {
  currentUser: Employee;
  employees: Employee[];
  onOpenCheckoutGate: () => void;
}

export function FaceIdJournalTab({
  currentUser,
  employees,
  onOpenCheckoutGate,
}: FaceIdJournalTabProps) {
  const visibleEmployees =
    currentUser.role === 'ADMIN'
      ? employees
      : employees.filter((e) => e.id === currentUser.id);

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="font-bold text-lg">
              {currentUser.role === 'ADMIN'
                ? 'Barcha Xodimlar Face ID Davomat Jurnali'
                : 'Mening Shaxsiy Face ID Davomatim'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Xodimlarning Face ID kameradan o&apos;tgan aniq vaqtlari va ish holati
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCheckoutGate}
            className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-2 w-fit whitespace-nowrap shrink-0"
          >
            <ScanFace className="w-4 h-4" />
            <span>Face ID Skanerini Ochish (Ishdan Chiqish)</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3.5 px-4">Xodim</th>
                <th className="py-3.5 px-4">Ishga Kirgan (Check-in)</th>
                <th className="py-3.5 px-4">Ishdan Chiqqan (Check-out)</th>
                <th className="py-3.5 px-4">Ishlagan Kun</th>
                <th className="py-3.5 px-4">Face ID Holati</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {visibleEmployees.map((emp) => {
                let statusText = "Face ID o'tmagan";
                let statusColor = 'text-rose-600 dark:text-rose-400';

                if (emp.faceStatus === 'checked_in') {
                  statusText = 'Ishda (Face ID tasdiqlangan)';
                  statusColor = 'text-emerald-600 dark:text-emerald-400';
                } else if (emp.faceStatus === 'checked_out') {
                  statusText = 'Ishdan chiqqan';
                  statusColor = 'text-amber-600 dark:text-amber-400';
                }

                return (
                  <tr key={emp.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-bold">{emp.name}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 tabular-nums">
                      {emp.checkIn}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {emp.checkOut}
                    </td>
                    <td className="py-3.5 px-4 font-bold tabular-nums">{emp.workedDays} kun</td>
                    <td className={`py-3.5 px-4 text-xs font-bold ${statusColor}`}>
                      {statusText}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
