import type { Product } from '../types/erp';

interface KitchenStockTabProps {
  products: Product[];
}

export function KitchenStockTab({ products }: KitchenStockTabProps) {
  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-lg">Oshxona Omboridagi Masalliqlar Qoldig&apos;i</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Skladdan oshxonaga berilgan mahsulotlar va pishirilgan taomlar sarfi
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3.5 px-4">Masalliq Nomi</th>
                <th className="py-3.5 px-4">Oshxonada Qolgan</th>
                <th className="py-3.5 px-4">Holati</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-400">
                    Oshxona omborida hozircha masalliqlar yo&apos;q.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-bold">{p.name}</td>
                    <td className="py-3.5 px-4 font-extrabold text-amber-600 tabular-nums">
                      {p.kitchenQty} {p.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      {p.kitchenQty <= 5 ? (
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                          Skladdan so&apos;rash kerak
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          Yetarli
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
