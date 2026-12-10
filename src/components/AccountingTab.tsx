import { useEffect, useState, type FormEvent } from 'react';
import { MinusCircle, X } from 'lucide-react';
import type { Employee, FinancialSummary } from '../types/erp';
import { formatMoney, ROLE_CONFIG } from '../utils/format';

interface AccountingTabProps {
  financialSummary: FinancialSummary;
  employees: Employee[];
  onRecordExpense: (payload: {
    type: 'ADVANCE' | 'STORE_EXPENSE';
    employeeId?: string;
    amount: number;
    note: string;
  }) => Promise<void>;
}

export function AccountingTab({
  financialSummary,
  employees,
  onRecordExpense,
}: AccountingTabProps) {
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expType, setExpType] = useState<'ADVANCE' | 'STORE_EXPENSE'>('ADVANCE');
  const [expEmpId, setExpEmpId] = useState<string>(employees[0]?.id ?? '');
  const [expAmount, setExpAmount] = useState(500000);
  const [expNote, setExpNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (employees.length > 0 && !employees.some((e) => e.id === expEmpId)) {
      setExpEmpId(employees[0].id);
    }
  }, [employees, expEmpId]);

  const storeSalesTotal =
    financialSummary.storeSalesCash +
    financialSummary.storeSalesCard +
    financialSummary.storeSalesNasiya;
  const totalIncome = storeSalesTotal + financialSummary.kitchenSalesTotal;
  const totalAdvances = employees.reduce((sum, e) => sum + e.advance, 0);
  const totalExpenses = totalAdvances + financialSummary.storeExpensesTotal;
  const netCash = totalIncome - totalExpenses;

  const handleQuickAdvance = async (emp: Employee) => {
    await onRecordExpense({
      type: 'ADVANCE',
      employeeId: emp.id,
      amount: 200000,
      note: 'Tezkor avans',
    });
  };

  const handleExpenseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!expNote.trim() || expAmount <= 0 || isSaving) return;
    setIsSaving(true);
    try {
      await onRecordExpense({
        type: expType,
        employeeId: expType === 'ADVANCE' ? expEmpId : undefined,
        amount: expAmount,
        note: expNote.trim(),
      });
      setExpNote('');
      setExpAmount(500000);
      setShowExpenseModal(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Jami Savdo Tushumi
          </span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
            {formatMoney(totalIncome)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Xarajatlar &amp; Avanslar
          </span>
          <div className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">
            {formatMoney(totalExpenses)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Kassadagi Sof Qoldiq
          </span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1 tabular-nums">
            {formatMoney(netCash)}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-lg">Avtomatik Oylik Hisob-Kitob Jadvali</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Formula: (Belgilangan Oylik / 26 ish kuni) × Ishlagan kunlar − Avans
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setExpEmpId(employees[0]?.id ?? '');
              setShowExpenseModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 w-fit whitespace-nowrap shrink-0"
          >
            <MinusCircle className="w-4 h-4" /> Xarajat / Avans Yozish
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3.5 px-4">Xodim F.I.SH</th>
                <th className="py-3.5 px-4">Oylik Stavka</th>
                <th className="py-3.5 px-4">Kelgan Kun</th>
                <th className="py-3.5 px-4">Kelmagan</th>
                <th className="py-3.5 px-4">Avans</th>
                <th className="py-3.5 px-4">Qo&apos;liga Tegadigan Oylik</th>
                <th className="py-3.5 px-4">Amal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {employees.map((emp) => {
                const earned = (emp.salary / 26) * emp.workedDays;
                const netPay = Math.max(0, earned - emp.advance);
                const cfg = ROLE_CONFIG[emp.role];
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-bold">
                      {emp.name}
                      <span className="block text-[11px] font-normal text-slate-400">
                        {cfg.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold tabular-nums">
                      {formatMoney(emp.salary)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-600 tabular-nums">
                      {emp.workedDays} kun
                    </td>
                    <td className="py-3.5 px-4 font-bold text-rose-500 tabular-nums">
                      {emp.absentDays} kun
                    </td>
                    <td className="py-3.5 px-4 text-amber-600 font-semibold tabular-nums">
                      {formatMoney(emp.advance)}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-base text-slate-900 dark:text-white tabular-nums">
                      {formatMoney(netPay)}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => void handleQuickAdvance(emp)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-xs font-bold transition whitespace-nowrap shrink-0"
                      >
                        +200k Avans
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-lg">Xarajat yoki Avans Yozish</h3>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleExpenseSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Turi
                </label>
                <select
                  value={expType}
                  onChange={(e) => setExpType(e.target.value as 'ADVANCE' | 'STORE_EXPENSE')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                >
                  <option value="ADVANCE">Xodimga Avans Berish</option>
                  <option value="STORE_EXPENSE">Magazin / Oshxona Xarajati</option>
                </select>
              </div>

              {expType === 'ADVANCE' && (
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Xodimni tanlang
                  </label>
                  <select
                    value={expEmpId}
                    onChange={(e) => setExpEmpId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({ROLE_CONFIG[e.role].label})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Summa (so&apos;m)
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={expAmount}
                  onChange={(e) => setExpAmount(Math.max(1000, Number(e.target.value) || 1000))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Izoh
                </label>
                <input
                  type="text"
                  required
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder="Masalan: Oylik hisobidan avans"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-sm transition"
              >
                {isSaving ? 'Saqlanmoqda...' : 'Tasdiqlash'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
