import { Banknote, Boxes, TrendingUp, UserCheck } from 'lucide-react';
import type { ActivityLog, Employee, FinancialSummary, Product } from '../types/erp';
import { formatMoney } from '../utils/format';
import { WeeklySalesChart } from './WeeklySalesChart';

interface DashboardTabProps {
  financialSummary: FinancialSummary;
  products: Product[];
  employees: Employee[];
  activityLogs: ActivityLog[];
}

export function DashboardTab({
  financialSummary,
  products,
  employees,
  activityLogs,
}: DashboardTabProps) {
  const storeSalesTotal =
    financialSummary.storeSalesCash +
    financialSummary.storeSalesCard +
    financialSummary.storeSalesNasiya;
  const totalIncome = storeSalesTotal + financialSummary.kitchenSalesTotal;
  const totalAdvances = employees.reduce((sum, e) => sum + e.advance, 0);
  const netCash = totalIncome - financialSummary.storeExpensesTotal - totalAdvances;
  const warehouseValue = products.reduce(
    (sum, p) => sum + (p.warehouseQty + p.storeQty + p.kitchenQty) * p.price,
    0
  );
  const activeStaff = employees.filter((e) => e.faceStatus === 'checked_in').length;
  const topSelling = [...products].filter((p) => p.soldQty > 0).sort((a, b) => b.soldQty - a.soldQty).slice(0, 4);

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Bugungi Jami Savdo
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold tabular-nums">{formatMoney(totalIncome)}</div>
          <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
            Magazin: {(storeSalesTotal / 1e6).toFixed(2)} mln · Oshxona:{' '}
            {(financialSummary.kitchenSalesTotal / 1e6).toFixed(2)} mln
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Kassadagi Sof Pul
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
              <Banknote className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold tabular-nums">{formatMoney(netCash)}</div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Xarajat va avanslar chegirilgan
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Umumiy Tovar Qiymati
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold tabular-nums">{formatMoney(warehouseValue)}</div>
          <div className="mt-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
            Sklad · Magazin · Oshxona
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Ishdagi Xodimlar (Face ID)
            </span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold tabular-nums">
            {activeStaff} / {employees.length} xodim
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Face ID orqali ishga kirganlar
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-lg">Haftalik Savdo Dinamikasi</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Magazin POS va Oshxona buyurtmalari (mln so&apos;m)
              </p>
            </div>
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Jonli</span>
          </div>
          <WeeklySalesChart
            todayStoreMillions={+(storeSalesTotal / 1e6).toFixed(2)}
            todayKitchenMillions={+(financialSummary.kitchenSalesTotal / 1e6).toFixed(2)}
          />
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-lg mb-1">Eng Ko&apos;p Sotilganlar</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Top mahsulotlar reytingi</p>
          {topSelling.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Hozircha sotilgan mahsulotlar yo&apos;q.
            </p>
          ) : (
            <div className="space-y-3">
              {topSelling.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{p.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatMoney(p.price)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                    {p.soldQty} {p.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-lg mb-4">Tizimdagi So&apos;nggi Harakatlar</h3>
        {activityLogs.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">Hozircha harakatlar qayd etilmagan.</p>
        ) : (
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-2">
            {activityLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono font-bold text-slate-400 tabular-nums shrink-0">
                    {log.time}
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {log.text}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                  {log.badge}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
