import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ActivityLog,
  CartItem,
  Employee,
  FinancialSummary,
  KitchenDish,
  KitchenOrder,
  KitchenOrderStatus,
  PaymentMethod,
  Product,
  ReceiptData,
  TransferRecord,
  UserRole,
} from '../types/erp';

export interface WorkspaceSnapshotData {
  financialSummary: FinancialSummary;
  employees: Employee[];
  products: Product[];
  kitchenDishes: KitchenDish[];
  kitchenOrders: KitchenOrder[];
  transferHistory: TransferRecord[];
  activityLogs: ActivityLog[];
}

export async function hashPinSha256(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(pin.trim());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getNowShortTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

function getNowFullTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

function formatMoneyText(num: number): string {
  return `${Math.round(num).toLocaleString('uz-UZ')} so'm`;
}

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function ensureWorkspaceInitialized(user: User): Promise<void> {
  const uid = user.uid;
  const profileRef = doc(db, 'users', uid, 'private', 'info');
  let profileExists = false;
  try {
    const profileSnap = await getDoc(profileRef);
    profileExists = profileSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/info`);
  }

  if (!profileExists) {
    const resolvedEmail = (
      user.email ||
      user.providerData?.find((p) => p.email)?.email ||
      'no-email@example.com'
    ).slice(0, 160);
    try {
      await setDoc(profileRef, {
        ownerUid: uid,
        displayName: (user.displayName || 'Foydalanuvchi').slice(0, 120),
        email: resolvedEmail,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
    }
  }

  const wsRef = doc(db, 'workspaces', uid);
  try {
    const wsSnap = await getDoc(wsRef);
    if (wsSnap.exists()) return;

    const defaultPinHash = await hashPinSha256('1234');
    const batch = writeBatch(db);

    batch.set(wsRef, {
      ownerUid: uid,
      name: 'SmartBiznes ERP',
      storeSalesCash: 0,
      storeSalesCard: 0,
      storeSalesNasiya: 0,
      kitchenSalesTotal: 0,
      storeExpensesTotal: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const initialRoles: { id: string; name: string; role: UserRole; login: string; faceStatus: 'checked_in' | 'not_checked_in' }[] = [
      { id: 'emp_1', name: 'Admin', role: 'ADMIN', login: 'admin', faceStatus: 'checked_in' },
      { id: 'emp_2', name: 'Kassir', role: 'CASHIER', login: 'kassir', faceStatus: 'not_checked_in' },
      { id: 'emp_3', name: 'Omborxonachi', role: 'WAREHOUSE', login: 'ombor', faceStatus: 'not_checked_in' },
      { id: 'emp_4', name: 'Oshpaz', role: 'CHEF', login: 'oshpaz', faceStatus: 'not_checked_in' },
    ];

    for (const r of initialRoles) {
      const empRef = doc(db, 'workspaces', uid, 'employees', r.id);
      batch.set(empRef, {
        ownerUid: uid,
        name: r.name,
        role: r.role,
        login: r.login,
        pinHash: defaultPinHash,
        salary: 0,
        workedDays: 0,
        absentDays: 0,
        advance: 0,
        faceStatus: r.faceStatus,
        checkIn: '—',
        checkOut: '—',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}`);
  }
}

export function subscribeWorkspaceData(
  uid: string,
  onUpdate: (data: WorkspaceSnapshotData) => void,
  onError: (err: unknown) => void
): () => void {
  const current: WorkspaceSnapshotData = {
    financialSummary: {
      storeSalesCash: 0,
      storeSalesCard: 0,
      storeSalesNasiya: 0,
      kitchenSalesTotal: 0,
      storeExpensesTotal: 0,
    },
    employees: [],
    products: [],
    kitchenDishes: [],
    kitchenOrders: [],
    transferHistory: [],
    activityLogs: [],
  };

  let gotWs = false;
  let gotEmps = false;
  const markReady = () => {
    if (gotWs && gotEmps) {
      onUpdate({
        financialSummary: { ...current.financialSummary },
        employees: [...current.employees],
        products: [...current.products],
        kitchenDishes: [...current.kitchenDishes],
        kitchenOrders: [...current.kitchenOrders],
        transferHistory: [...current.transferHistory],
        activityLogs: [...current.activityLogs],
      });
    }
  };

  const handleSnapshotErr = (err: unknown, op: OperationType, path: string) => {
    onError(err);
    const code = (err as { code?: string })?.code;
    if (code === 'unavailable' || code === 'cancelled') {
      return;
    }
    handleFirestoreError(err, op, path);
  };

  const unsubWs = onSnapshot(
    doc(db, 'workspaces', uid),
    (snap) => {
      gotWs = true;
      if (snap.exists()) {
        const d = snap.data();
        current.financialSummary = {
          storeSalesCash: Number(d.storeSalesCash ?? 0),
          storeSalesCard: Number(d.storeSalesCard ?? 0),
          storeSalesNasiya: Number(d.storeSalesNasiya ?? 0),
          kitchenSalesTotal: Number(d.kitchenSalesTotal ?? 0),
          storeExpensesTotal: Number(d.storeExpensesTotal ?? 0),
        };
      }
      markReady();
    },
    (err) => {
      handleSnapshotErr(err, OperationType.GET, `workspaces/${uid}`);
    }
  );

  const empPath = `workspaces/${uid}/employees`;
  const unsubEmps = onSnapshot(
    query(collection(db, empPath), where('ownerUid', '==', uid), limit(50)),
    (snap) => {
      gotEmps = true;
      const items = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          name: String(x.name),
          role: x.role as UserRole,
          login: String(x.login),
          pinHash: String(x.pinHash || ''),
          salary: Number(x.salary ?? 0),
          workedDays: Number(x.workedDays ?? 0),
          absentDays: Number(x.absentDays ?? 0),
          advance: Number(x.advance ?? 0),
          faceStatus: x.faceStatus as Employee['faceStatus'],
          checkIn: String(x.checkIn ?? '—'),
          checkOut: String(x.checkOut ?? '—'),
          _ts: toMillis(x.createdAt),
        };
      });
      items.sort((a, b) => a._ts - b._ts || a.id.localeCompare(b.id));
      current.employees = items.map(({ _ts: _unused, ...rest }) => rest);
      markReady();
    },
    (err) => {
      handleSnapshotErr(err, OperationType.LIST, empPath);
    }
  );

  const prodPath = `workspaces/${uid}/products`;
  const unsubProds = onSnapshot(
    query(collection(db, prodPath), where('ownerUid', '==', uid), limit(100)),
    (snap) => {
      const items = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          name: String(x.name),
          barcode: String(x.barcode),
          price: Number(x.price ?? 0),
          warehouseQty: Number(x.warehouseQty ?? 0),
          storeQty: Number(x.storeQty ?? 0),
          kitchenQty: Number(x.kitchenQty ?? 0),
          soldQty: Number(x.soldQty ?? 0),
          unit: String(x.unit ?? 'dona'),
          _ts: toMillis(x.createdAt),
        };
      });
      items.sort((a, b) => b._ts - a._ts);
      current.products = items.map(({ _ts: _unused, ...rest }) => rest);
      markReady();
    },
    (err) => {
      handleSnapshotErr(err, OperationType.LIST, prodPath);
    }
  );

  const dishPath = `workspaces/${uid}/kitchenDishes`;
  const unsubDishes = onSnapshot(
    query(collection(db, dishPath), where('ownerUid', '==', uid), limit(50)),
    (snap) => {
      const items = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          name: String(x.name),
          price: Number(x.price ?? 0),
          ingredientId: x.ingredientId ? String(x.ingredientId) : null,
          ingredientUse: Number(x.ingredientUse ?? 0),
          _ts: toMillis(x.createdAt),
        };
      });
      items.sort((a, b) => b._ts - a._ts);
      current.kitchenDishes = items.map(({ _ts: _unused, ...rest }) => rest);
      markReady();
    },
    (err) => {
      handleSnapshotErr(err, OperationType.LIST, dishPath);
    }
  );

  const orderPath = `workspaces/${uid}/kitchenOrders`;
  const unsubOrders = onSnapshot(
    query(collection(db, orderPath), where('ownerUid', '==', uid), limit(50)),
    (snap) => {
      const items = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          orderNumber: Number(x.orderNumber ?? 1),
          table: String(x.table),
          dishName: String(x.dishName),
          qty: Number(x.qty ?? 1),
          total: Number(x.total ?? 0),
          status: x.status as KitchenOrderStatus,
          time: String(x.time),
          ingredientId: x.ingredientId ? String(x.ingredientId) : null,
          ingredientUse: Number(x.ingredientUse ?? 0),
          _ts: toMillis(x.createdAt),
        };
      });
      items.sort((a, b) => b._ts - a._ts);
      current.kitchenOrders = items.map(({ _ts: _unused, ...rest }) => rest);
      markReady();
    },
    (err) => {
      handleSnapshotErr(err, OperationType.LIST, orderPath);
    }
  );

  const transferPath = `workspaces/${uid}/transfers`;
  const unsubTransfers = onSnapshot(
    query(collection(db, transferPath), where('ownerUid', '==', uid), limit(30)),
    (snap) => {
      const items = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          time: String(x.time),
          product: String(x.product),
          qty: Number(x.qty ?? 0),
          to: x.to as 'Magazin' | 'Oshxona',
          by: String(x.by),
          _ts: toMillis(x.createdAt),
        };
      });
      items.sort((a, b) => b._ts - a._ts);
      current.transferHistory = items.map(({ _ts: _unused, ...rest }) => rest);
      markReady();
    },
    (err) => {
      handleSnapshotErr(err, OperationType.LIST, transferPath);
    }
  );

  const logPath = `workspaces/${uid}/activityLogs`;
  const unsubLogs = onSnapshot(
    query(collection(db, logPath), where('ownerUid', '==', uid), limit(25)),
    (snap) => {
      const items = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          time: String(x.time),
          text: String(x.text),
          badge: String(x.badge),
          _ts: toMillis(x.createdAt),
        };
      });
      items.sort((a, b) => b._ts - a._ts);
      current.activityLogs = items.map(({ _ts: _unused, ...rest }) => rest);
      markReady();
    },
    (err) => {
      handleSnapshotErr(err, OperationType.LIST, logPath);
    }
  );

  return () => {
    unsubWs();
    unsubEmps();
    unsubProds();
    unsubDishes();
    unsubOrders();
    unsubTransfers();
    unsubLogs();
  };
}

export async function verifyEmployeeFaceIdFs(
  uid: string,
  employee: Employee,
  mode: 'CHECK_IN' | 'CHECK_OUT',
  sourceLabel: string
): Promise<void> {
  const nowFull = getNowFullTime();
  const nowShort = getNowShortTime();
  const empRef = doc(db, 'workspaces', uid, 'employees', employee.id);
  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));

  const batch = writeBatch(db);
  if (mode === 'CHECK_IN') {
    batch.update(empRef, {
      faceStatus: 'checked_in',
      checkIn: nowFull,
      checkOut: '—',
      workedDays: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.set(logRef, {
      ownerUid: uid,
      time: nowShort,
      text: `${employee.name} Face ID (${sourceLabel}) orqali ishga kirdi (${nowFull})`.slice(0, 300),
      badge: 'Face ID',
      createdAt: serverTimestamp(),
    });
  } else {
    batch.update(empRef, {
      faceStatus: 'checked_out',
      checkOut: nowFull,
      updatedAt: serverTimestamp(),
    });
    batch.set(logRef, {
      ownerUid: uid,
      time: nowShort,
      text: `${employee.name} Face ID (${sourceLabel}) orqali ishdan chiqdi (${nowFull})`.slice(0, 300),
      badge: 'Face ID',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/employees/${employee.id}`);
  }
}

export async function checkoutPosSaleFs(
  uid: string,
  cashier: Employee,
  products: Product[],
  cartItems: CartItem[],
  discountPct: number,
  paymentMethod: PaymentMethod
): Promise<ReceiptData> {
  const cleanDiscount = Math.min(50, Math.max(0, Math.round(discountPct)));
  const batch = writeBatch(db);

  let rawTotal = 0;
  const receiptItems: { name: string; qty: number; price: number; subtotal: number }[] = [];

  for (const item of cartItems) {
    const prod = products.find((p) => p.id === item.productId);
    if (!prod) {
      throw new Error('Mahsulot topilmadi.');
    }
    if (prod.storeQty < item.qty) {
      throw new Error(`Do'konda "${prod.name}" dan faqat ${prod.storeQty} ${prod.unit} qolgan!`);
    }

    const prodRef = doc(db, 'workspaces', uid, 'products', prod.id);
    batch.update(prodRef, {
      storeQty: increment(-item.qty),
      soldQty: increment(item.qty),
      updatedAt: serverTimestamp(),
    });

    const subtotal = prod.price * item.qty;
    rawTotal += subtotal;
    receiptItems.push({ name: prod.name, qty: item.qty, price: prod.price, subtotal });
  }

  const finalTotal = Math.round(rawTotal * (1 - cleanDiscount / 100));
  const wsRef = doc(db, 'workspaces', uid);

  if (paymentMethod === 'Naqd') {
    batch.update(wsRef, {
      storeSalesCash: increment(finalTotal),
      updatedAt: serverTimestamp(),
    });
  } else if (paymentMethod === 'Karta') {
    batch.update(wsRef, {
      storeSalesCard: increment(finalTotal),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(wsRef, {
      storeSalesNasiya: increment(finalTotal),
      updatedAt: serverTimestamp(),
    });
  }

  const receiptNumber = `#${Math.floor(1000 + Math.random() * 9000)}`;
  const summaryText = receiptItems
    .map((i) => `${i.name} (${i.qty}x)`)
    .join(', ')
    .slice(0, 1000);

  const receiptRef = doc(collection(db, 'workspaces', uid, 'receipts'));
  batch.set(receiptRef, {
    ownerUid: uid,
    receiptNumber,
    cashierName: cashier.name.slice(0, 120),
    paymentMethod,
    discountPct: cleanDiscount,
    total: finalTotal,
    itemCount: receiptItems.reduce((s, i) => s + i.qty, 0),
    summaryText: summaryText || 'Savdo',
    createdAt: serverTimestamp(),
  });

  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));
  batch.set(logRef, {
    ownerUid: uid,
    time: getNowShortTime(),
    text: `${cashier.name} (Kassa): ${formatMoneyText(finalTotal)} (${paymentMethod})`.slice(0, 300),
    badge: 'Kassa',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/receipts`);
  }

  return {
    receiptNumber,
    cashierName: cashier.name,
    paymentMethod,
    discountPct: cleanDiscount,
    total: finalTotal,
    items: receiptItems,
    createdAt: getNowFullTime(),
  };
}

export async function createKitchenDishFs(
  uid: string,
  payload: {
    name: string;
    price: number;
    ingredientId: string | null;
    ingredientUse: number;
  }
): Promise<void> {
  const dishRef = doc(collection(db, 'workspaces', uid, 'kitchenDishes'));
  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));
  const batch = writeBatch(db);

  batch.set(dishRef, {
    ownerUid: uid,
    name: payload.name.trim().slice(0, 120),
    price: Math.max(500, Math.round(payload.price)),
    ingredientId: payload.ingredientId ? payload.ingredientId.slice(0, 128) : '',
    ingredientUse: payload.ingredientId ? Math.max(0, payload.ingredientUse) : 0,
    createdAt: serverTimestamp(),
  });

  batch.set(logRef, {
    ownerUid: uid,
    time: getNowShortTime(),
    text: `Oshxona menyusiga yangi taom qo'shildi: ${payload.name.trim()}`.slice(0, 300),
    badge: 'Oshxona',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/kitchenDishes`);
  }
}

export async function createKitchenOrderFs(
  uid: string,
  dish: KitchenDish,
  tableName: string
): Promise<void> {
  const orderRef = doc(collection(db, 'workspaces', uid, 'kitchenOrders'));
  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));
  const nowShort = getNowShortTime();
  const orderNumber = Math.floor(100 + Math.random() * 899);

  const batch = writeBatch(db);
  batch.set(orderRef, {
    ownerUid: uid,
    orderNumber,
    table: tableName.trim().slice(0, 64),
    dishName: dish.name.slice(0, 120),
    qty: 1,
    total: dish.price,
    status: 'PENDING',
    time: nowShort,
    ingredientId: dish.ingredientId ? dish.ingredientId.slice(0, 128) : '',
    ingredientUse: dish.ingredientUse,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    ownerUid: uid,
    time: nowShort,
    text: `Oshxonaga buyurtma: ${tableName} — ${dish.name}`.slice(0, 300),
    badge: 'Oshxona',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/kitchenOrders`);
  }
}

export async function advanceKitchenOrderStatusFs(
  uid: string,
  order: KitchenOrder,
  nextStatus: Extract<KitchenOrderStatus, 'COOKING' | 'READY'>,
  products: Product[]
): Promise<void> {
  const orderRef = doc(db, 'workspaces', uid, 'kitchenOrders', order.id);
  const batch = writeBatch(db);

  batch.update(orderRef, {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });

  if (nextStatus === 'READY') {
    const wsRef = doc(db, 'workspaces', uid);
    batch.update(wsRef, {
      kitchenSalesTotal: increment(order.total),
      updatedAt: serverTimestamp(),
    });

    if (order.ingredientId && order.ingredientUse > 0) {
      const prod = products.find((p) => p.id === order.ingredientId);
      if (prod) {
        const nextKitchenQty = Math.max(0, +(prod.kitchenQty - order.ingredientUse).toFixed(2));
        const nextSoldQty = +(prod.soldQty + order.ingredientUse).toFixed(2);
        batch.update(doc(db, 'workspaces', uid, 'products', prod.id), {
          kitchenQty: nextKitchenQty,
          soldQty: nextSoldQty,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));
    batch.set(logRef, {
      ownerUid: uid,
      time: getNowShortTime(),
      text: `Taom tayyor: ${order.dishName} (+${formatMoneyText(order.total)})`.slice(0, 300),
      badge: 'Oshxona',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${uid}/kitchenOrders/${order.id}`);
  }
}

export async function transferWarehouseStockFs(
  uid: string,
  user: Employee,
  product: Product,
  destination: 'STORE' | 'KITCHEN',
  qty: number
): Promise<void> {
  if (product.warehouseQty < qty) {
    throw new Error(`Xatolik! Skladda faqat ${product.warehouseQty} ${product.unit} bor.`);
  }

  const prodRef = doc(db, 'workspaces', uid, 'products', product.id);
  const transferRef = doc(collection(db, 'workspaces', uid, 'transfers'));
  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));
  const destLabel = destination === 'STORE' ? 'Magazin' : 'Oshxona';
  const nowShort = getNowShortTime();

  const batch = writeBatch(db);
  if (destination === 'STORE') {
    batch.update(prodRef, {
      warehouseQty: increment(-qty),
      storeQty: increment(qty),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(prodRef, {
      warehouseQty: increment(-qty),
      kitchenQty: increment(qty),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(transferRef, {
    ownerUid: uid,
    time: nowShort,
    product: product.name.slice(0, 120),
    qty,
    to: destLabel,
    by: user.name.slice(0, 120),
    createdAt: serverTimestamp(),
  });

  batch.set(logRef, {
    ownerUid: uid,
    time: nowShort,
    text: `Skladdan ${destLabel}ga ${qty} ${product.unit} ${product.name} chiqarildi`.slice(0, 300),
    badge: 'Ombor',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/transfers`);
  }
}

export async function addWarehouseProductFs(
  uid: string,
  name: string,
  price: number,
  warehouseQty: number
): Promise<void> {
  const prodRef = doc(collection(db, 'workspaces', uid, 'products'));
  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));
  const barcode = String(Math.floor(478010 + Math.random() * 89999));

  const batch = writeBatch(db);
  batch.set(prodRef, {
    ownerUid: uid,
    name: name.trim().slice(0, 120),
    barcode,
    price: Math.max(100, Math.round(price)),
    warehouseQty,
    storeQty: 0,
    kitchenQty: 0,
    soldQty: 0,
    unit: 'dona',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    ownerUid: uid,
    time: getNowShortTime(),
    text: `Skladga yangi kirim: ${name.trim()} (${warehouseQty} dona)`.slice(0, 300),
    badge: 'Ombor',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/products`);
  }
}

export async function addWorkspaceEmployeeFs(
  uid: string,
  payload: {
    name: string;
    role: UserRole;
    salary: number;
    login: string;
    password: string;
  },
  existingEmployees: Employee[]
): Promise<void> {
  const cleanName = payload.name.trim();
  const cleanLogin = payload.login.trim().toLowerCase();
  const cleanPass = payload.password.trim();
  if (!cleanName) {
    throw new Error('Xodim ismini kiriting.');
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(cleanLogin)) {
    throw new Error("Login faqat lotin harflari, raqamlar, nuqta va chiziqchadan (-, _) iborat bo'lishi kerak.");
  }
  if (cleanPass.length < 3) {
    throw new Error("Parol kamida 3 ta belgidan iborat bo'lishi kerak.");
  }
  if (existingEmployees.some((e) => e.login.toLowerCase() === cleanLogin)) {
    throw new Error('Bu login band! Boshqa login yozing.');
  }

  const pinHash = await hashPinSha256(cleanPass);
  const empRef = doc(collection(db, 'workspaces', uid, 'employees'));
  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));

  const batch = writeBatch(db);
  batch.set(empRef, {
    ownerUid: uid,
    name: payload.name.trim().slice(0, 120),
    role: payload.role,
    login: cleanLogin.slice(0, 64),
    pinHash,
    salary: Math.max(0, Math.round(payload.salary)),
    workedDays: 0,
    absentDays: 0,
    advance: 0,
    faceStatus: payload.role === 'ADMIN' ? 'checked_in' : 'not_checked_in',
    checkIn: payload.role === 'ADMIN' ? getNowFullTime() : '—',
    checkOut: '—',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    ownerUid: uid,
    time: getNowShortTime(),
    text: `Yangi xodim qo'shildi: ${payload.name.trim()} (${payload.role})`.slice(0, 300),
    badge: 'Admin HR',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/employees`);
  }
}

export async function recordExpenseOrAdvanceFs(
  uid: string,
  payload: {
    type: 'ADVANCE' | 'STORE_EXPENSE';
    employeeId?: string;
    amount: number;
    note: string;
  },
  employees: Employee[]
): Promise<void> {
  if (!payload.note.trim()) {
    throw new Error('Izoh kiriting.');
  }
  const roundedAmount = Math.max(1000, Math.round(payload.amount));
  const expenseRef = doc(collection(db, 'workspaces', uid, 'expenses'));
  const logRef = doc(collection(db, 'workspaces', uid, 'activityLogs'));
  const batch = writeBatch(db);

  if (payload.type === 'ADVANCE') {
    const emp = employees.find((e) => e.id === payload.employeeId);
    if (!emp) {
      throw new Error('Xodim topilmadi.');
    }
    batch.update(doc(db, 'workspaces', uid, 'employees', emp.id), {
      advance: increment(roundedAmount),
      updatedAt: serverTimestamp(),
    });
    batch.set(expenseRef, {
      ownerUid: uid,
      type: 'ADVANCE',
      employeeId: emp.id,
      amount: roundedAmount,
      note: payload.note.trim().slice(0, 240),
      createdAt: serverTimestamp(),
    });
    batch.set(logRef, {
      ownerUid: uid,
      time: getNowShortTime(),
      text: `${emp.name}ga avans: ${formatMoneyText(roundedAmount)} (${payload.note.trim()})`.slice(0, 300),
      badge: 'Buxgalteriya',
      createdAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'workspaces', uid), {
      storeExpensesTotal: increment(roundedAmount),
      updatedAt: serverTimestamp(),
    });
    batch.set(expenseRef, {
      ownerUid: uid,
      type: 'STORE_EXPENSE',
      employeeId: '',
      amount: roundedAmount,
      note: payload.note.trim().slice(0, 240),
      createdAt: serverTimestamp(),
    });
    batch.set(logRef, {
      ownerUid: uid,
      time: getNowShortTime(),
      text: `Xarajat: ${formatMoneyText(roundedAmount)} — ${payload.note.trim()}`.slice(0, 300),
      badge: 'Buxgalteriya',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}/expenses`);
  }
}

export async function resetWorkspaceToZeroFs(uid: string): Promise<void> {
  const subcollections = [
    'employees',
    'products',
    'kitchenDishes',
    'kitchenOrders',
    'transfers',
    'receipts',
    'expenses',
    'activityLogs',
  ];

  try {
    const deleteRefs = [];
    for (const sub of subcollections) {
      const snap = await getDocs(
        query(collection(db, 'workspaces', uid, sub), where('ownerUid', '==', uid), limit(100))
      );
      for (const d of snap.docs) {
        deleteRefs.push(d.ref);
      }
    }

    for (let i = 0; i < deleteRefs.length; i += 350) {
      const delBatch = writeBatch(db);
      for (const ref of deleteRefs.slice(i, i + 350)) {
        delBatch.delete(ref);
      }
      await delBatch.commit();
    }

    const batch = writeBatch(db);

    batch.update(doc(db, 'workspaces', uid), {
      storeSalesCash: 0,
      storeSalesCard: 0,
      storeSalesNasiya: 0,
      kitchenSalesTotal: 0,
      storeExpensesTotal: 0,
      updatedAt: serverTimestamp(),
    });

    const defaultPinHash = await hashPinSha256('1234');
    const initialRoles: { id: string; name: string; role: UserRole; login: string; faceStatus: 'checked_in' | 'not_checked_in' }[] = [
      { id: 'emp_1', name: 'Admin', role: 'ADMIN', login: 'admin', faceStatus: 'checked_in' },
      { id: 'emp_2', name: 'Kassir', role: 'CASHIER', login: 'kassir', faceStatus: 'not_checked_in' },
      { id: 'emp_3', name: 'Omborxonachi', role: 'WAREHOUSE', login: 'ombor', faceStatus: 'not_checked_in' },
      { id: 'emp_4', name: 'Oshpaz', role: 'CHEF', login: 'oshpaz', faceStatus: 'not_checked_in' },
    ];

    for (const r of initialRoles) {
      batch.set(doc(db, 'workspaces', uid, 'employees', r.id), {
        ownerUid: uid,
        name: r.name,
        role: r.role,
        login: r.login,
        pinHash: defaultPinHash,
        salary: 0,
        workedDays: 0,
        absentDays: 0,
        advance: 0,
        faceStatus: r.faceStatus,
        checkIn: '—',
        checkOut: '—',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}`);
  }
}
