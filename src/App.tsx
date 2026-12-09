import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  Flame,
  Info,
  Layers,
  LogOut,
  Menu,
  Moon,
  Package,
  ScanFace,
  ShoppingCart,
  Store,
  Sun,
  Users,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import {
  addEmployeeRequest,
  addExpenseRequest,
  addProductRequest,
  ApiError,
  checkoutPosRequest,
  createKitchenDishRequest,
  createKitchenOrderRequest,
  fetchDemoAccounts,
  loginRequest,
  logoutRequest,
  resetDemoRequest,
  transferWarehouseStockRequest,
  updateKitchenOrderStatusRequest,
  verifyFaceIdRequest,
} from './api/client';
import { AccountingTab } from './components/AccountingTab';
import { DashboardTab } from './components/DashboardTab';
import { EmployeesTab } from './components/EmployeesTab';
import { FaceIdJournalTab } from './components/FaceIdJournalTab';
import { FaceIdLockGate } from './components/FaceIdLockGate';
import { KitchenStockTab } from './components/KitchenStockTab';
import { KitchenTab } from './components/KitchenTab';
import { LoginScreen } from './components/LoginScreen';
import { PosTab } from './components/PosTab';
import { StoreReportTab } from './components/StoreReportTab';
import { ToastContainer, type ToastItem } from './components/ToastContainer';
import { WarehouseTab } from './components/WarehouseTab';
import type {
  BootstrapPayload,
  CartItem,
  DemoAccountChip,
  KitchenOrderStatus,
  PaymentMethod,
  Product,
  ReceiptData,
  TabId,
  UserRole,
} from './types/erp';
import { formatMoney, getNowFullTime, ROLE_CONFIG, TAB_META } from './utils/format';

function renderNavIcon(iconName: string) {
  switch (iconName) {
    case 'bar-chart-3':
      return <BarChart3 className="w-5 h-5 shrink-0" />;
    case 'users':
      return <Users className="w-5 h-5 shrink-0" />;
    case 'scan-face':
      return <ScanFace className="w-5 h-5 shrink-0" />;
    case 'wallet':
      return <Wallet className="w-5 h-5 shrink-0" />;
    case 'package':
      return <Package className="w-5 h-5 shrink-0" />;
    case 'shopping-cart':
      return <ShoppingCart className="w-5 h-5 shrink-0" />;
    case 'flame':
      return <Flame className="w-5 h-5 shrink-0" />;
    case 'store':
      return <Store className="w-5 h-5 shrink-0" />;
    case 'utensils':
      return <Utensils className="w-5 h-5 shrink-0" />;
    default:
      return <Layers className="w-5 h-5 shrink-0" />;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [liveClock, setLiveClock] = useState(() => getNowFullTime());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [demoAccounts, setDemoAccounts] = useState<DemoAccountChip[]>([]);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [workspace, setWorkspace] = useState<BootstrapPayload | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  const [gateOpen, setGateOpen] = useState(false);
  const [gateMode, setGateMode] = useState<'CHECK_IN' | 'CHECK_OUT'>('CHECK_IN');

  const [posCart, setPosCart] = useState<CartItem[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastItem['type'] = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const refreshDemoAccounts = useCallback(async () => {
    try {
      const accounts = await fetchDemoAccounts();
      setDemoAccounts(accounts);
    } catch {
      // Ignore initial load error if server is still starting
    }
  }, []);

  useEffect(() => {
    void refreshDemoAccounts();
  }, [refreshDemoAccounts]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveClock(getNowFullTime());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError) {
        if (err.code === 'FACE_ID_REQUIRED') {
          setGateMode('CHECK_IN');
          setGateOpen(true);
        }
        showToast(err.message, 'error');
      } else {
        showToast("Server bilan bog'lanishda xatolik yuz berdi.", 'error');
      }
    },
    [showToast]
  );

  const handleLogin = async (login: string, password: string) => {
    setLoginLoading(true);
    setLoginError('');
    try {
      const data = await loginRequest(login, password);
      const cfg = ROLE_CONFIG[data.user.role];
      setWorkspace(data);
      setActiveTab(cfg.defaultTab);

      if (data.user.role !== 'ADMIN' && data.user.faceStatus !== 'checked_in') {
        setGateMode('CHECK_IN');
        setGateOpen(true);
      } else {
        setGateOpen(false);
        showToast(`Xush kelibsiz, ${data.user.name}! (${cfg.label})`, 'info');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setLoginError(err.message);
      } else {
        setLoginError("Tizimga kirishda xatolik yuz berdi.");
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutRequest();
    setGateOpen(false);
    setWorkspace(null);
    setPosCart([]);
    setMobileSidebarOpen(false);
    setLoginError('');
    await refreshDemoAccounts();
  };

  const handleResetDemo = async () => {
    try {
      const accounts = await resetDemoRequest();
      setDemoAccounts(accounts);
      showToast("Barcha ma'lumotlar 0 holatiga qaytarildi!", 'info');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleFaceIdVerified = async (
    mode: 'CHECK_IN' | 'CHECK_OUT',
    sourceLabel: string
  ) => {
    try {
      const updated = await verifyFaceIdRequest(mode, sourceLabel);
      setWorkspace(updated);
      const cfg = ROLE_CONFIG[updated.user.role];

      if (mode === 'CHECK_IN') {
        window.setTimeout(() => {
          setGateOpen(false);
          setActiveTab(cfg.defaultTab);
          showToast(`Face ID tasdiqlandi! Ishga kirish: ${updated.user.checkIn}`, 'success');
        }, 700);
      } else {
        window.setTimeout(() => {
          showToast(
            `${updated.user.name} ishdan chiqdi (${updated.user.checkOut}). Panel qulflandi!`,
            'warning'
          );
          setGateMode('CHECK_IN');
          setGateOpen(true);
        }, 800);
      }
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleSwitchTab = (tabId: TabId) => {
    if (!workspace) return;
    const user = workspace.user;
    if (user.role !== 'ADMIN' && user.faceStatus !== 'checked_in') {
      setGateMode('CHECK_IN');
      setGateOpen(true);
      return;
    }
    const allowed = ROLE_CONFIG[user.role].menus.map((m) => m.id);
    setActiveTab(allowed.includes(tabId) ? tabId : ROLE_CONFIG[user.role].defaultTab);
    setMobileSidebarOpen(false);
  };

  const handleAddToCart = (product: Product) => {
    if (product.storeQty <= 0) return;
    setPosCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.qty >= product.storeQty) {
          showToast(`Do'konda faqat ${product.storeQty} ${product.unit} qolgan!`, 'warning');
          return prev;
        }
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { productId: product.id, name: product.name, price: product.price, qty: 1 }];
    });
  };

  const handleUpdateCartQty = (productId: number, delta: number) => {
    if (!workspace) return;
    const product = workspace.products.find((p) => p.id === productId);
    if (!product) return;

    setPosCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty > product.storeQty) {
            showToast(
              `Do'kon vitrinasida ${product.storeQty} ${product.unit} bor!`,
              'warning'
            );
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handlePosCheckout = async (
    items: { productId: number; qty: number }[],
    discountPct: number,
    paymentMethod: PaymentMethod
  ): Promise<ReceiptData | null> => {
    try {
      const res = await checkoutPosRequest(items, discountPct, paymentMethod);
      setWorkspace(res.data);
      setPosCart([]);
      showToast(`Savdo yakunlandi! +${formatMoney(res.receipt.total)}`);
      return res.receipt;
    } catch (err) {
      handleApiError(err);
      return null;
    }
  };

  const handleCreateKitchenDish = async (payload: {
    name: string;
    price: number;
    ingredientId: number | null;
    ingredientUse: number;
  }) => {
    try {
      const data = await createKitchenDishRequest(payload);
      setWorkspace(data);
      showToast(`"${payload.name}" oshxona menyusiga qo'shildi!`);
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleCreateKitchenOrder = async (dishId: string, tableName: string) => {
    try {
      const data = await createKitchenOrderRequest(dishId, tableName);
      setWorkspace(data);
      showToast(`Buyurtma qabul qilindi (${tableName})`, 'info');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleAdvanceKitchenOrder = async (
    orderId: number,
    nextStatus: Extract<KitchenOrderStatus, 'COOKING' | 'READY'>
  ) => {
    try {
      const data = await updateKitchenOrderStatusRequest(orderId, nextStatus);
      setWorkspace(data);
      if (nextStatus === 'READY') {
        showToast("Taom tayyor! Masalliq oshxona omboridan yechildi.");
      } else {
        showToast('Taom tayyorlash boshlandi.', 'info');
      }
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleTransferStock = async (
    productId: number,
    destination: 'STORE' | 'KITCHEN',
    qty: number
  ) => {
    try {
      const data = await transferWarehouseStockRequest(productId, destination, qty);
      setWorkspace(data);
      const label = destination === 'STORE' ? 'Magazinga' : 'Oshxonaga';
      showToast(`Tovar (${qty} birlik) ${label} o'tkazildi!`);
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleAddProduct = async (name: string, price: number, warehouseQty: number) => {
    try {
      const data = await addProductRequest(name, price, warehouseQty);
      setWorkspace(data);
      showToast(`"${name}" skladga qo'shildi!`);
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleAddEmployee = async (payload: {
    name: string;
    role: UserRole;
    salary: number;
    login: string;
    password: string;
  }) => {
    try {
      const data = await addEmployeeRequest(payload);
      setWorkspace(data);
      showToast(`"${payload.name}" qo'shildi! Login: "${payload.login}"`);
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleRecordExpense = async (payload: {
    type: 'ADVANCE' | 'STORE_EXPENSE';
    employeeId?: number;
    amount: number;
    note: string;
  }) => {
    try {
      const data = await addExpenseRequest(payload);
      setWorkspace(data);
      showToast(`Moliya operatsiyasi saqlandi: -${formatMoney(payload.amount)}`);
    } catch (err) {
      handleApiError(err);
    }
  };

  if (!workspace) {
    return (
      <>
        <ToastContainer toasts={toasts} />
        <LoginScreen
          demoAccounts={demoAccounts}
          isDark={isDark}
          isLoading={loginLoading}
          errorMessage={loginError}
          onToggleTheme={toggleTheme}
          onLogin={handleLogin}
          onResetDemo={handleResetDemo}
          onInfoToast={(msg) => showToast(msg, 'info')}
        />
      </>
    );
  }

  const { user, financialSummary, employees, products, kitchenDishes, kitchenOrders, transferHistory, activityLogs } =
    workspace;
  const roleCfg = ROLE_CONFIG[user.role];

  const storeSalesTotal =
    financialSummary.storeSalesCash +
    financialSummary.storeSalesCard +
    financialSummary.storeSalesNasiya;
  const totalIncome = storeSalesTotal + financialSummary.kitchenSalesTotal;
  const totalAdvances = employees.reduce((s, e) => s + e.advance, 0);
  const netCash = totalIncome - financialSummary.storeExpensesTotal - totalAdvances;
  const totalSklad = products.reduce((s, p) => s + p.warehouseQty, 0);
  const activeKitchenOrders = kitchenOrders.filter((o) => o.status !== 'READY').length;

  return (
    <>
      <ToastContainer toasts={toasts} />

      {gateOpen && (
        <FaceIdLockGate
          user={user}
          mode={gateMode}
          onVerified={handleFaceIdVerified}
          onLogout={handleLogout}
        />
      )}

      {showAboutModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg">Ilova Haqida</h3>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  Ilova nomi
                </span>
                <span className="font-extrabold text-base">SmartBiznes ERP</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  Ishlab chiqarilgan sana
                </span>
                <span className="font-bold tabular-nums">2026-yil 9-dekabr</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  Muallif / Yaratuvchi
                </span>
                <span className="font-extrabold block">Abubakr Nigmatullayev</span>
                <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                  abubakrnigmatullayev56@gmail.com
                </span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Ushbu tizim Magazin (POS), Oshxona (KDS), Omborxona, Buxgalteriya, Xodimlar boshqaruvi
                va majburiy Face ID nazorati uchun ishlab chiqilgan.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAboutModal(false)}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
            >
              Yopish
            </button>
          </div>
        </div>
      )}

      <div className="min-h-screen flex flex-col lg:flex-row">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
              ERP
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-sm leading-tight truncate">{user.name}</h1>
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                {roleCfg.label} · Face ID tasdiqlangan
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user.role !== 'ADMIN' && (
              <button
                type="button"
                onClick={() => {
                  setGateMode('CHECK_OUT');
                  setGateOpen(true);
                }}
                className="px-2.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 text-xs font-bold whitespace-nowrap shrink-0"
              >
                Ishdan Chiqish
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((v) => !v)}
              className="p-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transform lg:translate-x-0 lg:static lg:inset-auto transition-transform duration-200 flex flex-col justify-between ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div>
            <div className="hidden lg:flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-600 text-white flex items-center justify-center font-extrabold text-lg">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-extrabold text-base tracking-tight block">SmartBiznes</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                    ERP &amp; POS Tizimi
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                title="Mavzuni o'zgartirish"
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" />
                )}
              </button>
            </div>

            <div className="p-4 mx-4 mt-4 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
              <div className="flex items-center justify-between mb-2 gap-2">
                <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${roleCfg.badgeClass}`}>
                  {roleCfg.label}
                </span>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Face ID tasdiqlangan
                </span>
              </div>
              <p className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                {user.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                Ishga kirdi: {user.checkIn}
              </p>
            </div>

            <div className="px-6 pt-4 pb-1">
              <span className="text-xs font-bold text-slate-400">Ishchi Bo&apos;limlari</span>
            </div>
            <nav className="px-4 py-2 space-y-1.5">
              {roleCfg.menus.map((item) => {
                const isActive = activeTab === item.id;
                const badgeCount = item.badgeFn ? item.badgeFn(workspace) : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSwitchTab(item.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-all gap-2 ${
                      isActive
                        ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {renderNavIcon(item.icon)}
                      <span className="truncate">{item.label}</span>
                    </div>
                    {badgeCount > 0 && (
                      <span className="px-2 py-0.5 text-xs font-extrabold rounded-full bg-rose-500 text-white tabular-nums shrink-0">
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              {user.role === 'ADMIN' && (
                <>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Kassadagi Sof Pul
                  </span>
                  <span className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {formatMoney(netCash)}
                  </span>
                </>
              )}
              {user.role === 'CASHIER' && (
                <>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Bugungi Magazin Kassasi
                  </span>
                  <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatMoney(storeSalesTotal)}
                  </span>
                </>
              )}
              {user.role === 'WAREHOUSE' && (
                <>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Skladdagi Umumiy Qoldiq
                  </span>
                  <span className="text-base font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                    {totalSklad} birlik tovar
                  </span>
                </>
              )}
              {user.role === 'CHEF' && (
                <>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Oshxonadagi Faol Buyurtma
                  </span>
                  <span className="text-base font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                    {activeKitchenOrders} ta buyurtma
                  </span>
                </>
              )}
            </div>

            {user.role !== 'ADMIN' && (
              <button
                type="button"
                onClick={() => {
                  setGateMode('CHECK_OUT');
                  setGateOpen(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-600 text-amber-700 dark:text-amber-400 hover:text-white border border-amber-200/80 dark:border-amber-800/60 text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <ScanFace className="w-4 h-4" />
                <span>Face ID: Ishdan Chiqish</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="w-full py-2 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <Info className="w-4 h-4" />
              <span>Ilova haqida</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-200/70 dark:border-rose-800/60 text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Tizimdan Chiqish</span>
            </button>
          </div>
        </aside>

        {mobileSidebarOpen && (
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden"
          />
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto overflow-x-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {TAB_META[activeTab]?.title}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {TAB_META[activeTab]?.sub}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold font-mono tabular-nums flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>{liveClock}</span>
              </div>
              {user.role !== 'ADMIN' && (
                <button
                  type="button"
                  onClick={() => {
                    setGateMode('CHECK_OUT');
                    setGateOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
                >
                  <ScanFace className="w-4 h-4" />
                  <span>Face ID: Ishdan Chiqish</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600" />
                <span>Chiqish</span>
              </button>
            </div>
          </div>

          {activeTab === 'dashboard' && user.role === 'ADMIN' && (
            <DashboardTab
              financialSummary={financialSummary}
              products={products}
              employees={employees}
              activityLogs={activityLogs}
            />
          )}

          {activeTab === 'pos' && (user.role === 'ADMIN' || user.role === 'CASHIER') && (
            <PosTab
              products={products}
              cart={posCart}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateCartQty}
              onClearCart={() => setPosCart([])}
              onCheckout={handlePosCheckout}
            />
          )}

          {activeTab === 'store-report' && user.role === 'CASHIER' && (
            <StoreReportTab financialSummary={financialSummary} products={products} />
          )}

          {activeTab === 'kitchen' && (user.role === 'ADMIN' || user.role === 'CHEF') && (
            <KitchenTab
              dishes={kitchenDishes}
              orders={kitchenOrders}
              products={products}
              onCreateDish={handleCreateKitchenDish}
              onCreateOrder={handleCreateKitchenOrder}
              onAdvanceOrder={handleAdvanceKitchenOrder}
            />
          )}

          {activeTab === 'kitchen-stock' && user.role === 'CHEF' && (
            <KitchenStockTab products={products} />
          )}

          {activeTab === 'warehouse' && (user.role === 'ADMIN' || user.role === 'WAREHOUSE') && (
            <WarehouseTab
              products={products}
              transferHistory={transferHistory}
              onTransfer={handleTransferStock}
              onAddProduct={handleAddProduct}
            />
          )}

          {activeTab === 'faceid' && (
            <FaceIdJournalTab
              currentUser={user}
              employees={employees}
              onOpenCheckoutGate={() => {
                setGateMode('CHECK_OUT');
                setGateOpen(true);
              }}
            />
          )}

          {activeTab === 'accounting' && user.role === 'ADMIN' && (
            <AccountingTab
              financialSummary={financialSummary}
              employees={employees}
              onRecordExpense={handleRecordExpense}
            />
          )}

          {activeTab === 'employees' && user.role === 'ADMIN' && (
            <EmployeesTab employees={employees} onAddEmployee={handleAddEmployee} />
          )}
        </main>
      </div>
    </>
  );
}
