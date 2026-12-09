import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRightLeft, Plus, Send, X } from 'lucide-react';
import type { Product, TransferRecord } from '../types/erp';
import { formatMoney } from '../utils/format';

interface WarehouseTabProps {
  products: Product[];
  transferHistory: TransferRecord[];
  onTransfer: (productId: number, destination: 'STORE' | 'KITCHEN', qty: number) => Promise<void>;
  onAddProduct: (name: string, price: number, warehouseQty: number) => Promise<void>;
}

export function WarehouseTab({
  products,
  transferHistory,
  onTransfer,
  onAddProduct,
}: WarehouseTabProps) {
  const [selectedProdId, setSelectedProdId] = useState<number>(products[0]?.id ?? 0);
  const [destination, setDestination] = useState<'STORE' | 'KITCHEN'>('STORE');
  const [transferQty, setTransferQty] = useState<number>(10);
  const [isTransferring, setIsTransferring] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState(12000);
  const [prodQty, setProdQty] = useState(50);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (products.length > 0 && !products.some((p) => p.id === selectedProdId)) {
      setSelectedProdId(products[0].id);
    }
  }, [products, selectedProdId]);

  const handleTransferSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProdId || transferQty <= 0 || isTransferring) return;
    setIsTransferring(true);
    try {
      await onTransfer(selectedProdId, destination, transferQty);
    } finally {
      setIsTransferring(false);
    }
  };

  const handleAddProductSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || isAdding) return;
    setIsAdding(true);
    try {
      await onAddProduct(prodName.trim(), prodPrice, prodQty);
      setProdName('');
      setProdPrice(12000);
      setProdQty(50);
      setShowAddModal(false);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
          <ArrowRightLeft className="w-5 h-5 text-amber-600" /> Skladdan Bo&apos;limlarga Tovar
          Chiqarish (Transfer)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Skladdan chiqarilgan tovar avtomatik Magazin yoki Oshxona hisobiga o&apos;tadi
        </p>

        <form
          onSubmit={handleTransferSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1.5">
              Mahsulotni tanlang
            </label>
            <select
              value={selectedProdId}
              disabled={products.length === 0}
              onChange={(e) => setSelectedProdId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold disabled:opacity-60"
            >
              {products.length === 0 ? (
                <option value={0}>Skladda tovar yo&apos;q</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Skladda: {p.warehouseQty} {p.unit})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1.5">
              Qayerga chiqariladi?
            </label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value as 'STORE' | 'KITCHEN')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold"
            >
              <option value="STORE">Magazin Vitrinasiga</option>
              <option value="KITCHEN">Oshxona Omboriga</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1.5">
              Miqdori
            </label>
            <input
              type="number"
              min={1}
              required
              value={transferQty}
              onChange={(e) => setTransferQty(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={isTransferring || products.length === 0}
            className="py-2.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-sm transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{isTransferring ? 'Yuborilmoqda...' : 'Skladdan Chiqarish'}</span>
          </button>
        </form>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-bold text-lg">Sklad, Magazin va Oshxona Qoldiqlari</h3>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-600 hover:opacity-90 text-white text-xs font-bold flex items-center gap-1.5 w-fit whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" /> Skladga Yangi Tovar Kirimi
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3.5 px-4">Tovar Nomi</th>
                <th className="py-3.5 px-4">Narxi</th>
                <th className="py-3.5 px-4">Skladda Bor</th>
                <th className="py-3.5 px-4">Magazinda</th>
                <th className="py-3.5 px-4">Oshxonada</th>
                <th className="py-3.5 px-4">Holati</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-xs text-slate-400">
                    Skladda hozircha mahsulotlar yo&apos;q. &quot;Skladga Yangi Tovar Kirimi&quot; tugmasi orqali
                    mahsulot qo&apos;shing.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const isLow = p.warehouseQty < 20;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4 font-bold">{p.name}</td>
                      <td className="py-3.5 px-4 font-semibold tabular-nums">{formatMoney(p.price)}</td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {p.warehouseQty} {p.unit}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-600 tabular-nums">
                        {p.storeQty} {p.unit}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-amber-600 tabular-nums">
                        {p.kitchenQty} {p.unit}
                      </td>
                      <td className="py-3.5 px-4">
                        {isLow ? (
                          <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                            Kam qoldi!
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            Yetarli
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-base mb-3">Skladdan Chiqimlar Tarixi</h3>
        {transferHistory.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">Hozircha chiqimlar tarixi yo&apos;q.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {transferHistory.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs gap-3"
              >
                <span>
                  <strong className="font-mono tabular-nums">{t.time}</strong> —{' '}
                  <strong>{t.product}</strong> ({t.qty} birlik) →{' '}
                  <span className="text-amber-600 dark:text-amber-400 font-bold">{t.to}</span>
                </span>
                <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                  Mas&apos;ul: {t.by}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-lg">Skladga Yangi Tovar Kirimi</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddProductSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Mahsulot Nomi
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Masalan: Fanta 1.5L"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Sotish Narxi (so&apos;m)
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Math.max(500, Number(e.target.value) || 500))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Sklad Miqdori
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={prodQty}
                    onChange={(e) => setProdQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isAdding}
                className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-sm transition"
              >
                {isAdding ? 'Saqlanmoqda...' : "Skladga Qo'shish"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
