export type UserRole = 'ADMIN' | 'CASHIER' | 'WAREHOUSE' | 'CHEF';

export type FaceStatus = 'not_checked_in' | 'checked_in' | 'checked_out';

export type TabId =
  | 'dashboard'
  | 'employees'
  | 'faceid'
  | 'accounting'
  | 'warehouse'
  | 'pos'
  | 'store-report'
  | 'kitchen'
  | 'kitchen-stock';

export type PaymentMethod = 'Naqd' | 'Karta' | 'Nasiya';

export type KitchenOrderStatus = 'PENDING' | 'COOKING' | 'READY';

export interface Employee {
  id: string;
  name: string;
  role: UserRole;
  login: string;
  pinHash?: string;
  salary: number;
  workedDays: number;
  absentDays: number;
  advance: number;
  faceStatus: FaceStatus;
  checkIn: string;
  checkOut: string;
}

export interface DemoAccountChip {
  id: string;
  name: string;
  role: UserRole;
  login: string;
  faceStatus: FaceStatus;
}

export interface Product {
  id: string;
  name: string;
  barcode: string;
  price: number;
  warehouseQty: number;
  storeQty: number;
  kitchenQty: number;
  soldQty: number;
  unit: string;
}

export interface KitchenDish {
  id: string;
  name: string;
  price: number;
  ingredientId: string | null;
  ingredientUse: number;
}

export interface KitchenOrder {
  id: string;
  orderNumber: number;
  table: string;
  dishName: string;
  qty: number;
  total: number;
  status: KitchenOrderStatus;
  time: string;
  ingredientId: string | null;
  ingredientUse: number;
}

export interface TransferRecord {
  id: string;
  time: string;
  product: string;
  qty: number;
  to: 'Magazin' | 'Oshxona';
  by: string;
}

export interface ActivityLog {
  id: string;
  time: string;
  text: string;
  badge: string;
}

export interface FinancialSummary {
  storeSalesCash: number;
  storeSalesCard: number;
  storeSalesNasiya: number;
  kitchenSalesTotal: number;
  storeExpensesTotal: number;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
}

export interface ReceiptData {
  receiptNumber: string;
  cashierName: string;
  paymentMethod: PaymentMethod;
  discountPct: number;
  total: number;
  items: { name: string; qty: number; price: number; subtotal: number }[];
  createdAt: string;
}
