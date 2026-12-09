import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.ts';
import type {
  ActivityLog,
  DemoAccountChip,
  Employee,
  FaceStatus,
  FinancialSummary,
  KitchenDish,
  KitchenOrder,
  KitchenOrderStatus,
  Product,
  TransferRecord,
  UserRole,
} from '../src/types/erp.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'smartbiznes.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('ADMIN', 'CASHIER', 'WAREHOUSE', 'CHEF')),
      login TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      salary INTEGER NOT NULL DEFAULT 0,
      worked_days INTEGER NOT NULL DEFAULT 0,
      absent_days INTEGER NOT NULL DEFAULT 0,
      advance INTEGER NOT NULL DEFAULT 0,
      face_status TEXT NOT NULL DEFAULT 'not_checked_in' CHECK (face_status IN ('not_checked_in', 'checked_in', 'checked_out')),
      check_in TEXT NOT NULL DEFAULT '—',
      check_out TEXT NOT NULL DEFAULT '—',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      employee_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      barcode TEXT NOT NULL UNIQUE,
      price INTEGER NOT NULL,
      warehouse_qty REAL NOT NULL DEFAULT 0,
      store_qty REAL NOT NULL DEFAULT 0,
      kitchen_qty REAL NOT NULL DEFAULT 0,
      sold_qty REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'dona'
    );

    CREATE TABLE IF NOT EXISTS kitchen_dishes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      ingredient_id INTEGER,
      ingredient_use REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (ingredient_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS kitchen_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_name TEXT NOT NULL,
      dish_name TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      total INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('PENDING', 'COOKING', 'READY')),
      time TEXT NOT NULL,
      ingredient_id INTEGER,
      ingredient_use REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sales_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT NOT NULL,
      cashier_id INTEGER NOT NULL,
      cashier_name TEXT NOT NULL,
      payment_method TEXT NOT NULL CHECK (payment_method IN ('Naqd', 'Karta', 'Nasiya')),
      discount_pct INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      items_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transfer_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      time TEXT NOT NULL,
      product_name TEXT NOT NULL,
      qty REAL NOT NULL,
      destination TEXT NOT NULL CHECK (destination IN ('Magazin', 'Oshxona')),
      by_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('ADVANCE', 'STORE_EXPENSE')),
      employee_id INTEGER,
      amount INTEGER NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      time TEXT NOT NULL,
      text TEXT NOT NULL,
      badge TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS financial_summary (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      store_sales_cash INTEGER NOT NULL DEFAULT 0,
      store_sales_card INTEGER NOT NULL DEFAULT 0,
      store_sales_nasiya INTEGER NOT NULL DEFAULT 0,
      kitchen_sales_total INTEGER NOT NULL DEFAULT 0,
      store_expenses_total INTEGER NOT NULL DEFAULT 0
    );
  `);
}

export function seedInitialData(forceReset = false): void {
  if (forceReset) {
    db.exec(`
      DELETE FROM sessions;
      DELETE FROM sales_receipts;
      DELETE FROM expenses;
      DELETE FROM kitchen_orders;
      DELETE FROM kitchen_dishes;
      DELETE FROM transfer_history;
      DELETE FROM activity_logs;
      DELETE FROM products;
      DELETE FROM employees;
      DELETE FROM financial_summary;
      DELETE FROM sqlite_sequence;
    `);
  }

  const empCountRow = db.prepare('SELECT COUNT(*) as cnt FROM employees').get() as { cnt: number };
  if (empCountRow.cnt > 0) return;

  const adminPass = process.env.ADMIN_PASSCODE?.trim() || '1234';
  const insertEmp = db.prepare(`
    INSERT INTO employees (id, name, role, login, password_hash, salary, worked_days, absent_days, advance, face_status, check_in, check_out)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertEmp.run(1, 'Admin', 'ADMIN', 'admin', hashPassword(adminPass), 0, 0, 0, 0, 'checked_in', '—', '—');
  insertEmp.run(2, 'Kassir', 'CASHIER', 'kassir', hashPassword('1234'), 0, 0, 0, 0, 'not_checked_in', '—', '—');
  insertEmp.run(3, 'Omborxonachi', 'WAREHOUSE', 'ombor', hashPassword('1234'), 0, 0, 0, 0, 'not_checked_in', '—', '—');
  insertEmp.run(4, 'Oshpaz', 'CHEF', 'oshpaz', hashPassword('1234'), 0, 0, 0, 0, 'not_checked_in', '—', '—');

  db.prepare(`
    INSERT INTO financial_summary (id, store_sales_cash, store_sales_card, store_sales_nasiya, kitchen_sales_total, store_expenses_total)
    VALUES (1, 0, 0, 0, 0, 0)
  `).run();
}

export function mapEmployeeRow(row: Record<string, unknown>): Employee {
  return {
    id: Number(row.id),
    name: String(row.name),
    role: String(row.role) as UserRole,
    login: String(row.login),
    salary: Number(row.salary),
    workedDays: Number(row.worked_days),
    absentDays: Number(row.absent_days),
    advance: Number(row.advance),
    faceStatus: String(row.face_status) as FaceStatus,
    checkIn: String(row.check_in),
    checkOut: String(row.check_out),
  };
}

export function getDemoAccountChips(): DemoAccountChip[] {
  const rows = db
    .prepare('SELECT id, name, role, login, face_status FROM employees ORDER BY id ASC')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    role: String(r.role) as UserRole,
    login: String(r.login),
    faceStatus: String(r.face_status) as FaceStatus,
  }));
}

export function getAllEmployeesSafe(): Employee[] {
  const rows = db
    .prepare(
      'SELECT id, name, role, login, salary, worked_days, absent_days, advance, face_status, check_in, check_out FROM employees ORDER BY id ASC'
    )
    .all() as Record<string, unknown>[];
  return rows.map(mapEmployeeRow);
}

export function getAllProducts(): Product[] {
  const rows = db
    .prepare(
      'SELECT id, name, barcode, price, warehouse_qty, store_qty, kitchen_qty, sold_qty, unit FROM products ORDER BY id DESC'
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    barcode: String(r.barcode),
    price: Number(r.price),
    warehouseQty: Number(r.warehouse_qty),
    storeQty: Number(r.store_qty),
    kitchenQty: Number(r.kitchen_qty),
    soldQty: Number(r.sold_qty),
    unit: String(r.unit),
  }));
}

export function getKitchenDishes(): KitchenDish[] {
  const rows = db
    .prepare('SELECT id, name, price, ingredient_id, ingredient_use FROM kitchen_dishes ORDER BY rowid DESC')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    price: Number(r.price),
    ingredientId: r.ingredient_id !== null && r.ingredient_id !== undefined ? Number(r.ingredient_id) : null,
    ingredientUse: Number(r.ingredient_use),
  }));
}

export function getKitchenOrders(): KitchenOrder[] {
  const rows = db
    .prepare(
      'SELECT id, table_name, dish_name, qty, total, status, time, ingredient_id, ingredient_use FROM kitchen_orders ORDER BY id DESC'
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    table: String(r.table_name),
    dishName: String(r.dish_name),
    qty: Number(r.qty),
    total: Number(r.total),
    status: String(r.status) as KitchenOrderStatus,
    time: String(r.time),
    ingredientId: r.ingredient_id !== null && r.ingredient_id !== undefined ? Number(r.ingredient_id) : null,
    ingredientUse: Number(r.ingredient_use),
  }));
}

export function getTransferHistory(): TransferRecord[] {
  const rows = db
    .prepare('SELECT id, time, product_name, qty, destination, by_name FROM transfer_history ORDER BY id DESC LIMIT 30')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    time: String(r.time),
    product: String(r.product_name),
    qty: Number(r.qty),
    to: String(r.destination) as 'Magazin' | 'Oshxona',
    by: String(r.by_name),
  }));
}

export function getActivityLogs(): ActivityLog[] {
  const rows = db
    .prepare('SELECT id, time, text, badge FROM activity_logs ORDER BY id DESC LIMIT 20')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    time: String(r.time),
    text: String(r.text),
    badge: String(r.badge),
  }));
}

export function getFinancialSummary(): FinancialSummary {
  const row = db
    .prepare(
      'SELECT store_sales_cash, store_sales_card, store_sales_nasiya, kitchen_sales_total, store_expenses_total FROM financial_summary WHERE id = 1'
    )
    .get() as Record<string, unknown>;
  return {
    storeSalesCash: Number(row.store_sales_cash),
    storeSalesCard: Number(row.store_sales_card),
    storeSalesNasiya: Number(row.store_sales_nasiya),
    kitchenSalesTotal: Number(row.kitchen_sales_total),
    storeExpensesTotal: Number(row.store_expenses_total),
  };
}

export function insertActivityLog(time: string, text: string, badge: string): void {
  db.prepare('INSERT INTO activity_logs (time, text, badge) VALUES (?, ?, ?)').run(time, text, badge);
}

initSchema();
seedInitialData(false);
