import type { FinancialSummary, Product } from '../types/erp';
import { formatMoney } from '../utils/format';

interface StoreReportTabProps {
  financialSummary: FinancialSummary;
  products: Product[];
}

export function StoreReportTab({ financialSummary, products }: StoreReportTabProps) {
  const storeSalesTotal =
    financialSummary.storeSalesCash +
    financialSummary.storeSalesCard +
    financialSummary.storeSalesNasiya;
  const totalStoreItems = products.reduce((sum, p) => sum + p.storeQty, 0);

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Bugungi Magazin Savdosi
          </span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
            {formatMoney(storeSalesTotal)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Naqd / Karta / Nasiya
          </span>
          <div className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-2 tabular-nums">
            Naqd: {(financialSummary.storeSalesCash / 1e6).toFixed(2)}m · Karta:{' '}
            {(financialSummary.storeSalesCard / 1e6).toFixed(2)}m · Nasiya:{' '}
            {(financialSummary.storeSalesNasiya / 1e6).toFixed(2)}m
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Do&apos;kondagi Tovarlar Soni
          </span>
          <div className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">
            {totalStoreItems} birlik
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-lg">Do&apos;kon Vitrinasi Qoldig&apos;i (Sotilgan / Qolgan)</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Skladdan do&apos;konga chiqarilgan tovarlar harakati
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3.5 px-4">Tovar Nomi</th>
                <th className="py-3.5 px-4">Sotish Narxi</th>
                <th className="py-3.5 px-4">Jami Sotilgan</th>
                <th className="py-3.5 px-4">Do&apos;konda Qolgan</th>
                <th className="py-3.5 px-4">Holati</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-xs text-slate-400">
                    Do&apos;konda hozircha mahsulot yo&apos;q.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-bold">{p.name}</td>
                    <td className="py-3.5 px-4 font-semibold tabular-nums">{formatMoney(p.price)}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 tabular-nums">
                      {p.soldQty} {p.unit}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-emerald-600 tabular-nums">
                      {p.storeQty} {p.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      {p.storeQty <= 5 ? (
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                          Skladdan so&apos;rang!
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          Sotuvda bor
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
