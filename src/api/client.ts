import type {
  BootstrapPayload,
  DemoAccountChip,
  KitchenOrderStatus,
  PaymentMethod,
  ReceiptData,
  UserRole,
} from '../types/erp';

// Session token lives strictly in JS memory (never in localStorage or sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      typeof payload.message === 'string' ? payload.message : 'Server xatosi yuz berdi.',
      res.status,
      typeof payload.error === 'string' ? payload.error : 'API_ERROR'
    );
  }

  return payload as T;
}

export async function fetchDemoAccounts(): Promise<DemoAccountChip[]> {
  const res = await apiRequest<{ accounts: DemoAccountChip[] }>('/api/auth/demo-accounts');
  return res.accounts;
}

export async function loginRequest(login: string, password: string): Promise<BootstrapPayload> {
  const res = await apiRequest<{ token: string; data: BootstrapPayload }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ login, password }),
  });
  setAuthToken(res.token);
  return res.data;
}

export async function logoutRequest(): Promise<void> {
  try {
    if (authToken) {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    }
  } finally {
    setAuthToken(null);
  }
}

export async function resetDemoRequest(): Promise<DemoAccountChip[]> {
  const res = await apiRequest<{ ok: boolean; accounts: DemoAccountChip[] }>('/api/demo/reset', {
    method: 'POST',
  });
  return res.accounts;
}

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/bootstrap');
  return res.data;
}

export async function verifyFaceIdRequest(
  mode: 'CHECK_IN' | 'CHECK_OUT',
  source: string
): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/faceid/verify', {
    method: 'POST',
    body: JSON.stringify({ mode, source }),
  });
  return res.data;
}

export async function checkoutPosRequest(
  items: { productId: number; qty: number }[],
  discountPct: number,
  paymentMethod: PaymentMethod
): Promise<{ receipt: ReceiptData; data: BootstrapPayload }> {
  return apiRequest<{ receipt: ReceiptData; data: BootstrapPayload }>('/api/pos/checkout', {
    method: 'POST',
    body: JSON.stringify({ items, discountPct, paymentMethod }),
  });
}

export async function createKitchenDishRequest(payload: {
  name: string;
  price: number;
  ingredientId: number | null;
  ingredientUse: number;
}): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/kitchen/dishes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function createKitchenOrderRequest(
  dishId: string,
  tableName: string
): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/kitchen/orders', {
    method: 'POST',
    body: JSON.stringify({ dishId, tableName }),
  });
  return res.data;
}

export async function updateKitchenOrderStatusRequest(
  orderId: number,
  status: Extract<KitchenOrderStatus, 'COOKING' | 'READY'>
): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>(`/api/kitchen/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return res.data;
}

export async function transferWarehouseStockRequest(
  productId: number,
  destination: 'STORE' | 'KITCHEN',
  qty: number
): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/warehouse/transfer', {
    method: 'POST',
    body: JSON.stringify({ productId, destination, qty }),
  });
  return res.data;
}

export async function addProductRequest(
  name: string,
  price: number,
  warehouseQty: number
): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/products', {
    method: 'POST',
    body: JSON.stringify({ name, price, warehouseQty }),
  });
  return res.data;
}

export async function addEmployeeRequest(payload: {
  name: string;
  role: UserRole;
  salary: number;
  login: string;
  password: string;
}): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/employees', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function addExpenseRequest(payload: {
  type: 'ADVANCE' | 'STORE_EXPENSE';
  employeeId?: number;
  amount: number;
  note: string;
}): Promise<BootstrapPayload> {
  const res = await apiRequest<{ data: BootstrapPayload }>('/api/accounting/expenses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}
