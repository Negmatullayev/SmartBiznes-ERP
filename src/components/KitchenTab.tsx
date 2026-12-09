import { useState, type FormEvent } from 'react';
import { CheckCircle, Flame, Plus, Utensils, X } from 'lucide-react';
import type { KitchenDish, KitchenOrder, KitchenOrderStatus, Product } from '../types/erp';
import { formatMoney } from '../utils/format';

interface KitchenTabProps {
  dishes: KitchenDish[];
  orders: KitchenOrder[];
  products: Product[];
  onCreateDish: (payload: {
    name: string;
    price: number;
    ingredientId: number | null;
    ingredientUse: number;
  }) => Promise<void>;
  onCreateOrder: (dishId: string, tableName: string) => Promise<void>;
  onAdvanceOrder: (
    orderId: number,
    nextStatus: Extract<KitchenOrderStatus, 'COOKING' | 'READY'>
  ) => Promise<void>;
}

const TABLES = ['Stol #1', 'Stol #2', 'Stol #3', 'Stol #4', 'Saboy (Olib ketish)'];

export function KitchenTab({
  dishes,
  orders,
  products,
  onCreateDish,
  onCreateOrder,
  onAdvanceOrder,
}: KitchenTabProps) {
  const [selectedTable, setSelectedTable] = useState(TABLES[0]);
  const [busyId, setBusyId] = useState<string | number | null>(null);

  const [showDishModal, setShowDishModal] = useState(false);
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState(25000);
  const [ingredientId, setIngredientId] = useState<string>('');
  const [ingredientUse, setIngredientUse] = useState<number>(0);
  const [isAddingDish, setIsAddingDish] = useState(false);

  const pending = orders.filter((o) => o.status === 'PENDING');
  const cooking = orders.filter((o) => o.status === 'COOKING');
  const ready = orders.filter((o) => o.status === 'READY');

  const handleCreate = async (dishId: string) => {
    setBusyId(dishId);
    try {
      await onCreateOrder(dishId, selectedTable);
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvance = async (
    orderId: number,
    nextStatus: Extract<KitchenOrderStatus, 'COOKING' | 'READY'>
  ) => {
    setBusyId(orderId);
    try {
      await onAdvanceOrder(orderId, nextStatus);
    } finally {
      setBusyId(null);
    }
  };

  const handleDishSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dishName.trim() || dishPrice < 500 || isAddingDish) return;
    setIsAddingDish(true);
    try {
      await onCreateDish({
        name: dishName.trim(),
        price: dishPrice,
        ingredientId: ingredientId ? Number(ingredientId) : null,
        ingredientUse: ingredientId ? ingredientUse : 0,
      });
      setDishName('');
      setDishPrice(25000);
      setIngredientId('');
      setIngredientUse(0);
      setShowDishModal(false);
    } finally {
      setIsAddingDish(false);
    }
  };

  const renderCard = (
    order: KitchenOrder,
    nextActionLabel: string,
    nextStatus: Extract<KitchenOrderStatus, 'COOKING' | 'READY'> | null,
    btnColor: string
  ) => (
    <div
      key={order.id}
      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-extrabold">
          {order.table}
        </span>
        <span className="text-xs font-mono text-slate-400 tabular-nums">
          #{order.id} · {order.time}
        </span>
      </div>
      <div>
        <h4 className="font-bold text-sm">{order.dishName}</h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
          Miqdor: <strong>{order.qty} porsiya</strong> · {formatMoney(order.total)}
        </p>
      </div>
      {nextStatus ? (
        <button
          type="button"
          disabled={busyId === order.id}
          onClick={() => void handleAdvance(order.id, nextStatus)}
          className={`w-full py-2 px-3 rounded-xl ${btnColor} disabled:opacity-50 text-white text-xs font-bold transition whitespace-nowrap shrink-0`}
        >
          {nextActionLabel}
        </button>
      ) : (
        <div className="text-center py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
          Tayyor Bo&apos;ldi
        </div>
      )}
    </div>
  );

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Utensils className="w-5 h-5 text-rose-500" /> Yangi Taom Buyurtmasi Qabul Qilish
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Buyurtma oshxona ekraniga tushadi va tayyor bo&apos;lganda masalliq qoldig&apos;i avtomatik
              kamayadi
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Stol:</label>
              <select
                value={selectedTable}
                onChange={(e) => setSelectedTable(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold"
              >
                {TABLES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowDishModal(true)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" /> Taom Qo&apos;shish
            </button>
          </div>
        </div>

        {dishes.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-400">
            Menyu bo&apos;sh. &quot;Taom Qo&apos;shish&quot; tugmasi orqali birinchi taomni kiriting.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {dishes.map((dish) => (
              <button
                key={dish.id}
                type="button"
                disabled={busyId === dish.id}
                onClick={() => void handleCreate(dish.id)}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 hover:border-rose-500 text-left transition flex items-center justify-between group gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-sm group-hover:text-rose-600 truncate">{dish.name}</p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {formatMoney(dish.price)}
                  </p>
                </div>
                <span className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold shrink-0">
                  +1
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-100/80 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold text-sm text-rose-600 dark:text-rose-400">
              Yangi Buyurtmalar
            </span>
            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
              {pending.length} ta
            </span>
          </div>
          <div className="space-y-3">
            {pending.length > 0 ? (
              pending.map((o) =>
                renderCard(o, 'Tayyorlashni Boshlash', 'COOKING', 'bg-amber-500 hover:bg-amber-600')
              )
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Yangi buyurtmalar yo&apos;q</p>
            )}
          </div>
        </div>

        <div className="bg-slate-100/80 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold text-sm flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <Flame className="w-4 h-4" /> Tayyorlanmoqda
            </span>
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
              {cooking.length} ta
            </span>
          </div>
          <div className="space-y-3">
            {cooking.length > 0 ? (
              cooking.map((o) =>
                renderCard(o, "Tayyor Bo'ldi (Yakunlash)", 'READY', 'bg-emerald-600 hover:bg-emerald-700')
              )
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">
                Hozir pishirilayotgan taom yo&apos;q
              </p>
            )}
          </div>
        </div>

        <div className="bg-slate-100/80 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold text-sm flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="w-4 h-4" /> Tayyor Bo&apos;ldi
            </span>
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {ready.length} ta
            </span>
          </div>
          <div className="space-y-3">
            {ready.length > 0 ? (
              ready.map((o) => renderCard(o, '', null, ''))
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Tayyor buyurtmalar ro&apos;yxati</p>
            )}
          </div>
        </div>
      </div>

      {showDishModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-lg">Oshxona Menyusiga Taom Qo&apos;shish</h3>
              <button
                type="button"
                onClick={() => setShowDishModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleDishSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Taom Nomi
                </label>
                <input
                  type="text"
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="Masalan: Osh (1 porsiya)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Narxi (so&apos;m)
                </label>
                <input
                  type="number"
                  required
                  min={500}
                  step={500}
                  value={dishPrice}
                  onChange={(e) => setDishPrice(Math.max(500, Number(e.target.value) || 500))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
                />
              </div>

              {products.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                      Masalliq (ixtiyoriy)
                    </label>
                    <select
                      value={ingredientId}
                      onChange={(e) => setIngredientId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    >
                      <option value="">Bog&apos;lanmagan</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                      Sarfi (birlik)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.05}
                      disabled={!ingredientId}
                      value={ingredientUse}
                      onChange={(e) => setIngredientUse(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums disabled:opacity-50"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isAddingDish}
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-sm transition"
              >
                {isAddingDish ? 'Saqlanmoqda...' : "Menyuga Qo'shish"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
