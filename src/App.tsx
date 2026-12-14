import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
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
import firebaseConfig from '../firebase-applet-config.json';
import { AccountingTab } from './components/AccountingTab';
import { DashboardTab } from './components/DashboardTab';
import { EmployeesTab } from './components/EmployeesTab';
import { FaceIdJournalTab } from './components/FaceIdJournalTab';
import { FaceIdLockGate } from './components/FaceIdLockGate';
import { GoogleAuthGate } from './components/GoogleAuthGate';
import { KitchenStockTab } from './components/KitchenStockTab';
import { KitchenTab } from './components/KitchenTab';
import { LoginScreen } from './components/LoginScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PosTab } from './components/PosTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StoreReportTab } from './components/StoreReportTab';
import { ToastContainer, type ToastItem } from './components/ToastContainer';
import { WarehouseTab } from './components/WarehouseTab';
import { auth, googleProvider, testConnection } from './firebase';
import {
  addWarehouseProductFs,
  addWorkspaceEmployeeFs,
  advanceKitchenOrderStatusFs,
  checkoutPosSaleFs,
  createKitchenDishFs,
  createKitchenOrderFs,
  ensureWorkspaceInitialized,
  hashPinSha256,
  recordExpenseOrAdvanceFs,
  resetWorkspaceToZeroFs,
  subscribeWorkspaceData,
  transferWarehouseStockFs,
  verifyEmployeeFaceIdFs,
  type WorkspaceSnapshotData,
} from './services/firestoreErp';
import type {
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

function getFriendlyErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    if (err.message.trim().startsWith('{')) {
      return "Firestore bazasi bilan ishlashda ruxsat yoki ulanish xatoligi yuz berdi.";
    }
    return err.message;
  }
  return "Ma'lumotlarni saqlashda xatolik yuz berdi.";
}

function formatGoogleAuthError(err: unknown): {
  message: string;
  offerRedirect: boolean;
  unauthorizedHost: string | null;
} {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        message: 'Google oynasi yopildi. Davom etish uchun hisobingizni tanlab tasdiqlang.',
        offerRedirect: false,
        unauthorizedHost: null,
      };
    case 'auth/cancelled-popup-request':
      return {
        message: "Oldingi kirish so'rovi bekor qilindi. Qaytadan tugmani bosing.",
        offerRedirect: false,
        unauthorizedHost: null,
      };
    case 'auth/popup-blocked':
      return {
        message:
          'Brauzer qalqib chiquvchi oynani (popup) blokladi. Ruxsat bering yoki pastdagi muqobil usuldan foydalaning.',
        offerRedirect: true,
        unauthorizedHost: null,
      };
    case 'auth/network-request-failed':
      return {
        message:
          "Internet aloqasi uzilgan yoki Google serverlariga ulanib bo'lmadi. Internet/VPN ni tekshirib qayta urinib ko'ring.",
        offerRedirect: false,
        unauthorizedHost: null,
      };
    case 'auth/unauthorized-domain':
      return {
        message: `Ushbu domen (${window.location.hostname}) Firebase ruxsat etilgan domenlar ro'yxatida yo'q.`,
        offerRedirect: false,
        unauthorizedHost: window.location.hostname,
      };
    case 'auth/operation-not-allowed':
      return {
        message: 'Firebase Console da Google bilan kirish usuli yoqilmagan.',
        offerRedirect: false,
        unauthorizedHost: null,
      };
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/internal-error':
      return {
        message:
          'Bu brauzer muhitida popup oyna ishlamadi. Pastdagi muqobil kirish usulini sinab ko‘ring.',
        offerRedirect: true,
        unauthorizedHost: null,
      };
    default:
      return {
        message: code
          ? `Google hisob bilan kirishda xatolik (${code}). Qayta urinib ko'ring.`
          : "Google hisob bilan kirishda xatolik yuz berdi.",
        offerRedirect: true,
        unauthorizedHost: null,
      };
  }
}

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [liveClock, setLiveClock] = useState(() => getNowFullTime());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  const [wsInitializing, setWsInitializing] = useState(false);
  const [wsError, setWsError] = useState<string | null>(null);
  const [wsRetryCount, setWsRetryCount] = useState(0);
  const [wsData, setWsData] = useState<WorkspaceSnapshotData | null>(null);

  const [activeEmployeeId, setActiveEmployeeId] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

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

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      showToast("Internet aloqasi uzildi!", 'warning');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showToast]);

  useEffect(() => {
    void testConnection();
    void getRedirectResult(auth).catch((err) => {
      console.error('Google redirect auth error:', err);
      const parsed = formatGoogleAuthError(err);
      setGoogleError(parsed.message);
    });
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setWsData(null);
        setActiveEmployeeId(null);
        setGateOpen(false);
        setPosCart([]);
      } else {
        setGoogleError('');
        setShowRedirectFallback(false);
        setUnauthorizedDomain(null);
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    let unsubWs: (() => void) | null = null;
    setWsInitializing(true);
    setWsError(null);

    void (async () => {
      try {
        await ensureWorkspaceInitialized(firebaseUser);
        if (!active) return;
        unsubWs = subscribeWorkspaceData(
          firebaseUser.uid,
          (snapshot) => {
            if (!active) return;
            setWsData(snapshot);
            setWsError(null);
            setWsInitializing(false);
          },
          (err) => {
            if (!active) return;
            setWsInitializing(false);
            const code = (err as { code?: string })?.code;
            if (code === 'unavailable') {
              showToast("Bulutli baza bilan aloqa vaqtincha uzildi. Qayta ulanilmoqda...", 'warning');
            } else {
              const msg = getFriendlyErrorMessage(err);
              setWsError(msg);
              showToast(msg, 'error');
            }
          }
        );
      } catch (err) {
        if (!active) return;
        setWsInitializing(false);
        const msg = getFriendlyErrorMessage(err);
        setWsError(msg);
        showToast(msg, 'error');
      }
    })();

    return () => {
      active = false;
      if (unsubWs) unsubWs();
    };
  }, [firebaseUser, wsRetryCount, showToast]);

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

  const handleGoogleSignIn = async () => {
    if (!navigator.onLine) {
      setGoogleError("Internet aloqasi uzilgan. Internetni yoqib qayta urinib ko'ring.");
      return;
    }
    setGoogleSigningIn(true);
    setGoogleError('');
    setUnauthorizedDomain(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In Error:', err);
      const parsed = formatGoogleAuthError(err);
      setGoogleError(parsed.message);
      setUnauthorizedDomain(parsed.unauthorizedHost);
      if (parsed.offerRedirect) {
        setShowRedirectFallback(true);
      }
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleGoogleRedirectSignIn = async () => {
    if (!navigator.onLine) {
      setGoogleError("Internet aloqasi uzilgan. Internetni yoqib qayta urinib ko'ring.");
      return;
    }
    setGoogleSigningIn(true);
    setGoogleError('');
    setUnauthorizedDomain(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      console.error('Google Redirect Error:', err);
      const parsed = formatGoogleAuthError(err);
      setGoogleError(parsed.message);
      setUnauthorizedDomain(parsed.unauthorizedHost);
      setGoogleSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth);
    setActiveEmployeeId(null);
    setGateOpen(false);
    setPosCart([]);
    setLoginError('');
  };

  const activeUser = useMemo(() => {
    if (!wsData || !activeEmployeeId) return null;
    return wsData.employees.find((e) => e.id === activeEmployeeId) ?? null;
  }, [wsData, activeEmployeeId]);

  const demoAccounts: DemoAccountChip[] = useMemo(() => {
    if (!wsData) return [];
    return wsData.employees.map((e) => ({
      id: e.id,
      name: e.name,
      role: e.role,
      login: e.login,
      faceStatus: e.faceStatus,
    }));
  }, [wsData]);

  const ensureFaceIdPassed = useCallback((): boolean => {
    if (!activeUser) return false;
    if (activeUser.role !== 'ADMIN' && activeUser.faceStatus !== 'checked_in') {
      setGateMode('CHECK_IN');
      setGateOpen(true);
      showToast('Avval Face ID orqali ishga kiring!', 'error');
      return false;
    }
    return true;
  }, [activeUser, showToast]);

  const handleLogin = async (login: string, password: string) => {
    if (!wsData) return;
    setLoginLoading(true);
    setLoginError('');
    try {
      const cleanLogin = login.trim().toLowerCase();
      const emp = wsData.employees.find((e) => e.login.toLowerCase() === cleanLogin);
      if (!emp) {
        setLoginError('Login yoki parol noto‘g‘ri!');
        return;
      }
      const enteredHash = await hashPinSha256(password);
      if (!emp.pinHash || emp.pinHash !== enteredHash) {
        setLoginError('Login yoki parol noto‘g‘ri!');
        return;
      }

      const cfg = ROLE_CONFIG[emp.role];
      setActiveEmployeeId(emp.id);
      setActiveTab(cfg.defaultTab);

      if (emp.role !== 'ADMIN' && emp.faceStatus !== 'checked_in') {
        setGateMode('CHECK_IN');
        setGateOpen(true);
      } else {
        setGateOpen(false);
        showToast(`Xush kelibsiz, ${emp.name}! (${cfg.label})`, 'info');
      }
    } catch (err) {
      setLoginError(getFriendlyErrorMessage(err));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    setGateOpen(false);
    setActiveEmployeeId(null);
    setPosCart([]);
    setMobileSidebarOpen(false);
    setLoginError('');
  };

  const handleResetDemo = async () => {
    if (!firebaseUser) return;
    try {
      await resetWorkspaceToZeroFs(firebaseUser.uid);
      setActiveEmployeeId(null);
      setPosCart([]);
      showToast("Barcha ma'lumotlar 0 holatiga qaytarildi!", 'info');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleFaceIdVerified = async (
    mode: 'CHECK_IN' | 'CHECK_OUT',
    sourceLabel: string
  ) => {
    if (!firebaseUser || !activeUser) return;
    try {
      await verifyEmployeeFaceIdFs(firebaseUser.uid, activeUser, mode, sourceLabel);
      const cfg = ROLE_CONFIG[activeUser.role];
      const nowFull = getNowFullTime();

      if (mode === 'CHECK_IN') {
        window.setTimeout(() => {
          setGateOpen(false);
          setActiveTab(cfg.defaultTab);
          showToast(`Face ID tasdiqlandi! Ishga kirish: ${nowFull}`, 'success');
        }, 700);
      } else {
        window.setTimeout(() => {
          showToast(
            `${activeUser.name} ishdan chiqdi (${nowFull}). Panel qulflandi!`,
            'warning'
          );
          setGateMode('CHECK_IN');
          setGateOpen(true);
        }, 800);
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleSwitchTab = (tabId: TabId) => {
    if (!activeUser) return;
    if (activeUser.role !== 'ADMIN' && activeUser.faceStatus !== 'checked_in') {
      setGateMode('CHECK_IN');
      setGateOpen(true);
      return;
    }
    const allowed = ROLE_CONFIG[activeUser.role].menus.map((m) => m.id);
    setActiveTab(allowed.includes(tabId) ? tabId : ROLE_CONFIG[activeUser.role].defaultTab);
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

  const handleUpdateCartQty = (productId: string, delta: number) => {
    if (!wsData) return;
    const product = wsData.products.find((p) => p.id === productId);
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
    items: { productId: string; qty: number }[],
    discountPct: number,
    paymentMethod: PaymentMethod
  ): Promise<ReceiptData | null> => {
    if (!firebaseUser || !wsData || !activeUser || !ensureFaceIdPassed()) return null;
    try {
      const cartItems: CartItem[] = items
        .map((it) => {
          const prod = wsData.products.find((p) => p.id === it.productId);
          return prod
            ? { productId: prod.id, name: prod.name, price: prod.price, qty: it.qty }
            : null;
        })
        .filter((x): x is CartItem => x !== null);

      const receipt = await checkoutPosSaleFs(
        firebaseUser.uid,
        activeUser,
        wsData.products,
        cartItems,
        discountPct,
        paymentMethod
      );
      setPosCart([]);
      showToast(`Savdo yakunlandi! +${formatMoney(receipt.total)}`);
      return receipt;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
      return null;
    }
  };

  const handleCreateKitchenDish = async (payload: {
    name: string;
    price: number;
    ingredientId: string | null;
    ingredientUse: number;
  }) => {
    if (!firebaseUser || !ensureFaceIdPassed()) return;
    try {
      await createKitchenDishFs(firebaseUser.uid, payload);
      showToast(`"${payload.name}" oshxona menyusiga qo'shildi!`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleCreateKitchenOrder = async (dishId: string, tableName: string) => {
    if (!firebaseUser || !wsData || !ensureFaceIdPassed()) return;
    const dish = wsData.kitchenDishes.find((d) => d.id === dishId);
    if (!dish) return;
    try {
      await createKitchenOrderFs(firebaseUser.uid, dish, tableName);
      showToast(`Buyurtma qabul qilindi (${tableName})`, 'info');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleAdvanceKitchenOrder = async (
    orderId: string,
    nextStatus: Extract<KitchenOrderStatus, 'COOKING' | 'READY'>
  ) => {
    if (!firebaseUser || !wsData || !ensureFaceIdPassed()) return;
    const order = wsData.kitchenOrders.find((o) => o.id === orderId);
    if (!order) return;
    try {
      await advanceKitchenOrderStatusFs(firebaseUser.uid, order, nextStatus, wsData.products);
      if (nextStatus === 'READY') {
        showToast("Taom tayyor! Masalliq oshxona omboridan yechildi.");
      } else {
        showToast('Taom tayyorlash boshlandi.', 'info');
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleTransferStock = async (
    productId: string,
    destination: 'STORE' | 'KITCHEN',
    qty: number
  ) => {
    if (!firebaseUser || !wsData || !activeUser || !ensureFaceIdPassed()) return;
    const product = wsData.products.find((p) => p.id === productId);
    if (!product) return;
    try {
      await transferWarehouseStockFs(firebaseUser.uid, activeUser, product, destination, qty);
      const label = destination === 'STORE' ? 'Magazinga' : 'Oshxonaga';
      showToast(`Tovar (${qty} birlik) ${label} o'tkazildi!`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleAddProduct = async (name: string, price: number, warehouseQty: number) => {
    if (!firebaseUser || !ensureFaceIdPassed()) return;
    try {
      await addWarehouseProductFs(firebaseUser.uid, name, price, warehouseQty);
      showToast(`"${name}" skladga qo'shildi!`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleAddEmployee = async (payload: {
    name: string;
    role: UserRole;
    salary: number;
    login: string;
    password: string;
  }) => {
    if (!firebaseUser || !wsData || !ensureFaceIdPassed()) return;
    try {
      await addWorkspaceEmployeeFs(firebaseUser.uid, payload, wsData.employees);
      showToast(`"${payload.name}" qo'shildi! Login: "${payload.login}"`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleRecordExpense = async (payload: {
    type: 'ADVANCE' | 'STORE_EXPENSE';
    employeeId?: string;
    amount: number;
    note: string;
  }) => {
    if (!firebaseUser || !wsData || !ensureFaceIdPassed()) return;
    try {
      await recordExpenseOrAdvanceFs(firebaseUser.uid, payload, wsData.employees);
      showToast(`Moliya operatsiyasi saqlandi: -${formatMoney(payload.amount)}`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  if (!authReady || (firebaseUser && wsInitializing && !wsData)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-emerald-600 flex items-center justify-center animate-pulse">
            <Layers className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold">SmartBiznes ERP yuklanmoqda...</p>
          <p className="text-xs text-slate-400">Bulutli baza bilan aloqa o&apos;rnatilmoqda</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <>
        <ToastContainer toasts={toasts} />
        <OfflineIndicator />
        <GoogleAuthGate
          isDark={isDark}
          isSigningIn={googleSigningIn}
          isOnline={isOnline}
          errorMessage={googleError}
          showRedirectFallback={showRedirectFallback}
          unauthorizedDomain={unauthorizedDomain}
          firebaseProjectId={firebaseConfig.projectId}
          onToggleTheme={toggleTheme}
          onSignIn={handleGoogleSignIn}
          onSignInRedirect={handleGoogleRedirectSignIn}
        />
      </>
    );
  }

  if (firebaseUser && wsError && !wsData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <ToastContainer toasts={toasts} />
        <OfflineIndicator />
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold">Bulutli bazaga ulanib bo&apos;lmadi</h2>
          <p className="text-xs text-slate-400 leading-relaxed">{wsError}</p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setWsRetryCount((c) => c + 1)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
            >
              Qayta urinish
            </button>
            <button
              type="button"
              onClick={() => void handleGoogleSignOut()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
            >
              Google hisobdan chiqish
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!wsData || !activeUser) {
    return (
      <>
        <ToastContainer toasts={toasts} />
        <OfflineIndicator />
        <LoginScreen
          demoAccounts={demoAccounts}
          isDark={isDark}
          isLoading={loginLoading}
          errorMessage={loginError}
          googleEmail={firebaseUser.email}
          onToggleTheme={toggleTheme}
          onLogin={handleLogin}
          onResetDemo={handleResetDemo}
          onGoogleSignOut={handleGoogleSignOut}
          onInfoToast={(msg) => showToast(msg, 'info')}
        />
      </>
    );
  }

  const {
    financialSummary,
    employees,
    products,
    kitchenDishes,
    kitchenOrders,
    transferHistory,
    activityLogs,
  } = wsData;
  const roleCfg = ROLE_CONFIG[activeUser.role];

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
      <OfflineIndicator />

      {gateOpen && (
        <FaceIdLockGate
          user={activeUser}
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
                va majburiy Face ID nazorati uchun ishlab chiqilgan. Ma&apos;lumotlar bulutli bazada
                doimiy saqlanadi.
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
              <h1 className="font-bold text-sm leading-tight truncate">{activeUser.name}</h1>
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                {roleCfg.label} · Face ID tasdiqlangan
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeUser.role !== 'ADMIN' && (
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
                {activeUser.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                Ishga kirdi: {activeUser.checkIn}
              </p>
            </div>

            <div className="px-6 pt-4 pb-1">
              <span className="text-xs font-bold text-slate-400">Ishchi Bo&apos;limlari</span>
            </div>
            <nav className="px-4 py-2 space-y-1.5">
              {roleCfg.menus.map((item) => {
                const isActive = activeTab === item.id;
                const badgeCount = item.badgeFn ? item.badgeFn(wsData) : 0;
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
              {activeUser.role === 'ADMIN' && (
                <>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Kassadagi Sof Pul
                  </span>
                  <span className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {formatMoney(netCash)}
                  </span>
                </>
              )}
              {activeUser.role === 'CASHIER' && (
                <>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Bugungi Magazin Kassasi
                  </span>
                  <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatMoney(storeSalesTotal)}
                  </span>
                </>
              )}
              {activeUser.role === 'WAREHOUSE' && (
                <>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                    Skladdagi Umumiy Qoldiq
                  </span>
                  <span className="text-base font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                    {totalSklad} birlik tovar
                  </span>
                </>
              )}
              {activeUser.role === 'CHEF' && (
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

            {activeUser.role !== 'ADMIN' && (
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

            <PWAInstallButton className="w-full" />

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
              {activeUser.role !== 'ADMIN' && (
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

          {activeTab === 'dashboard' && activeUser.role === 'ADMIN' && (
            <DashboardTab
              financialSummary={financialSummary}
              products={products}
              employees={employees}
              activityLogs={activityLogs}
            />
          )}

          {activeTab === 'pos' && (activeUser.role === 'ADMIN' || activeUser.role === 'CASHIER') && (
            <PosTab
              products={products}
              cart={posCart}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateCartQty}
              onClearCart={() => setPosCart([])}
              onCheckout={handlePosCheckout}
            />
          )}

          {activeTab === 'store-report' && activeUser.role === 'CASHIER' && (
            <StoreReportTab financialSummary={financialSummary} products={products} />
          )}

          {activeTab === 'kitchen' && (activeUser.role === 'ADMIN' || activeUser.role === 'CHEF') && (
            <KitchenTab
              dishes={kitchenDishes}
              orders={kitchenOrders}
              products={products}
              onCreateDish={handleCreateKitchenDish}
              onCreateOrder={handleCreateKitchenOrder}
              onAdvanceOrder={handleAdvanceKitchenOrder}
            />
          )}

          {activeTab === 'kitchen-stock' && activeUser.role === 'CHEF' && (
            <KitchenStockTab products={products} />
          )}

          {activeTab === 'warehouse' &&
            (activeUser.role === 'ADMIN' || activeUser.role === 'WAREHOUSE') && (
              <WarehouseTab
                products={products}
                transferHistory={transferHistory}
                onTransfer={handleTransferStock}
                onAddProduct={handleAddProduct}
              />
            )}

          {activeTab === 'faceid' && (
            <FaceIdJournalTab
              currentUser={activeUser}
              employees={employees}
              onOpenCheckoutGate={() => {
                setGateMode('CHECK_OUT');
                setGateOpen(true);
              }}
            />
          )}

          {activeTab === 'accounting' && activeUser.role === 'ADMIN' && (
            <AccountingTab
              financialSummary={financialSummary}
              employees={employees}
              onRecordExpense={handleRecordExpense}
            />
          )}

          {activeTab === 'employees' && activeUser.role === 'ADMIN' && (
            <EmployeesTab employees={employees} onAddEmployee={handleAddEmployee} />
          )}
        </main>
      </div>
    </>
  );
}
