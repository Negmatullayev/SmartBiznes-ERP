import { useState } from 'react';
import { Check, CheckCircle2, Receipt, Search, Store } from 'lucide-react';
import type { CartItem, PaymentMethod, Product, ReceiptData } from '../types/erp';
import { formatMoney } from '../utils/format';

interface PosTabProps {
  products: Product[];
  cart: CartItem[];
  onAddToCart: (product: Product) => void;
  onUpdateQty: (productId: number, delta: number) => void;
  onClearCart: () => void;
  onCheckout: (
    items: { productId: number; qty: number }[],
    discountPct: number,
    paymentMethod: PaymentMethod
  ) => Promise<ReceiptData | null>;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'Naqd', label: 'Naqd' },
  { value: 'Karta', label: 'Karta' },
  { value: 'Nasiya', label: 'Nasiya' },
];

export function PosTab({
  products,
  cart,
  onAddToCart,
  onUpdateQty,
  onClearCart,
  onCheckout,
}: PosTabProps) {
  const [search, setSearch] = useState('');
  const [discountPct, setDiscountPct] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Naqd');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receiptModal, setReceiptModal] = useState<ReceiptData | null>(null);

  const query = search.trim().toLowerCase();
  const filteredProducts = products.filter(
    (p) => p.name.toLowerCase().includes(query) || p.barcode.includes(query)
  );

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const rawTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const finalAmount = Math.round(rawTotal * (1 - Math.min(50, Math.max(0, discountPct)) / 100));

  const handleCompleteSale = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const receipt = await onCheckout(
        cart.map((c) => ({ productId: c.productId, qty: c.qty })),
        discountPct,
        paymentMethod
      );
      if (receipt) {
        setReceiptModal(receipt);
        setDiscountPct(0);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tovar nomi yoki shtrix-kodni yozing..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0">
              <Store className="w-4 h-4" />
              <span>Do&apos;kon vitrinasidagi tovarlar</span>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-10 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
              Qidiruv bo&apos;yicha mahsulot topilmadi.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((p) => {
                const outOfStock = p.storeQty <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onAddToCart(p)}
                    className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border text-left transition flex flex-col justify-between ${
                      outOfStock
                        ? 'border-rose-200 dark:border-rose-900/50 opacity-60 cursor-not-allowed'
                        : 'border-slate-200 dark:border-slate-800 hover:border-emerald-500 cursor-pointer active:scale-[0.98]'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 mb-1 font-mono tabular-nums">
                        <span>#{p.barcode}</span>
                        <span
                          className={
                            p.storeQty <= 5
                              ? 'text-rose-500 font-bold'
                              : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          }
                        >
                          Qoldiq: {p.storeQty} {p.unit}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm leading-snug mb-3 text-slate-900 dark:text-white">
                        {p.name}
                      </h4>
                    </div>
                    <div className="w-full flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatMoney(p.price)}
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                        +
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between h-fit sticky top-6">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" /> Mijoz Cheki
              </h3>
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-semibold text-rose-600 hover:underline whitespace-nowrap shrink-0"
              >
                Tozalash
              </button>
            </div>

            <div className="my-4 space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  Chek bo&apos;sh. Tovarlarni tanlang.
                </div>
              ) : (
                cart.map((item) => {
                  const sub = item.price * item.qty;
                  return (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatMoney(item.price)} × {item.qty} ={' '}
                          <strong className="text-slate-800 dark:text-slate-200">{formatMoney(sub)}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, -1)}
                          className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-bold text-xs"
                        >
                          -
                        </button>
                        <span className="text-xs font-extrabold w-5 text-center tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, 1)}
                          className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Chegirma (%):
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={discountPct}
                onChange={(e) => setDiscountPct(Math.min(50, Math.max(0, Number(e.target.value) || 0)))}
                className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-right tabular-nums"
              />
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Tovarlar soni:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {totalItems} ta
                </span>
              </div>
              <div className="flex justify-between text-lg font-extrabold pt-1">
                <span>Jami To&apos;lov:</span>
                <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatMoney(finalAmount)}
                </span>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                To&apos;lov Turi
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map((pm) => {
                  const active = paymentMethod === pm.value;
                  return (
                    <button
                      key={pm.value}
                      type="button"
                      onClick={() => setPaymentMethod(pm.value)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {pm.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={isSubmitting || cart.length === 0}
              onClick={() => void handleCompleteSale()}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{isSubmitting ? 'Saqlanmoqda...' : "To'lovni Tasdiqlash & Chek"}</span>
            </button>
          </div>
        </div>
      </div>

      {receiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="text-center border-b border-dashed border-slate-300 dark:border-slate-700 pb-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                <Check className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-lg">SAVDO CHEKI</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chek {receiptModal.receiptNumber} · Kassir: {receiptModal.cashierName}
              </p>
            </div>
            <div className="py-4 space-y-2 text-xs border-b border-dashed border-slate-300 dark:border-slate-700">
              {receiptModal.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-3">
                  <span>
                    {item.name} ({item.qty}x)
                  </span>
                  <span className="font-bold tabular-nums">{formatMoney(item.subtotal)}</span>
                </div>
              ))}
            </div>
            <div className="py-3 space-y-1 text-sm">
              <div className="flex justify-between font-extrabold text-base">
                <span>JAMI TO&apos;LOV:</span>
                <span className="tabular-nums">{formatMoney(receiptModal.total)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>To&apos;lov turi:</span>
                <span className="font-bold">{receiptModal.paymentMethod}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReceiptModal(null)}
              className="mt-3 w-full py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
