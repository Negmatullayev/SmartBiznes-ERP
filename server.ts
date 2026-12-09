import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  createSignedSessionToken,
  hashPassword,
  verifyPassword,
  verifySignedTokenFormat,
} from './server/auth.ts';
import {
  db,
  getActivityLogs,
  getAllEmployeesSafe,
  getAllProducts,
  getDemoAccountChips,
  getFinancialSummary,
  getKitchenDishes,
  getKitchenOrders,
  getTransferHistory,
  insertActivityLog,
  mapEmployeeRow,
  seedInitialData,
} from './server/db.ts';
import type {
  BootstrapPayload,
  Employee,
  PaymentMethod,
  ReceiptData,
  UserRole,
} from './src/types/erp.ts';

interface AuthenticatedRequest extends Request {
  authUser?: Employee;
  tokenHash?: string;
}

const VALID_ROLES: UserRole[] = ['ADMIN', 'CASHIER', 'WAREHOUSE', 'CHEF'];
const VALID_PAYMENT_METHODS: PaymentMethod[] = ['Naqd', 'Karta', 'Nasiya'];

function getNowFullTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

function getNowShortTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

function formatMoneyServer(num: number): string {
  return `${Math.round(num).toLocaleString('uz-UZ')} so'm`;
}

function buildBootstrapForUser(user: Employee): BootstrapPayload {
  const financial = getFinancialSummary();

  if (user.role === 'ADMIN') {
    return {
      user,
      financialSummary: financial,
      employees: getAllEmployeesSafe(),
      products: getAllProducts(),
      kitchenDishes: getKitchenDishes(),
      kitchenOrders: getKitchenOrders(),
      transferHistory: getTransferHistory(),
      activityLogs: getActivityLogs(),
    };
  }

  if (user.role === 'CASHIER') {
    return {
      user,
      financialSummary: {
        storeSalesCash: financial.storeSalesCash,
        storeSalesCard: financial.storeSalesCard,
        storeSalesNasiya: financial.storeSalesNasiya,
        kitchenSalesTotal: 0,
        storeExpensesTotal: 0,
      },
      employees: [user],
      products: getAllProducts(),
      kitchenDishes: [],
      kitchenOrders: [],
      transferHistory: [],
      activityLogs: [],
    };
  }

  if (user.role === 'WAREHOUSE') {
    return {
      user,
      financialSummary: {
        storeSalesCash: 0,
        storeSalesCard: 0,
        storeSalesNasiya: 0,
        kitchenSalesTotal: 0,
        storeExpensesTotal: 0,
      },
      employees: [user],
      products: getAllProducts(),
      kitchenDishes: [],
      kitchenOrders: [],
      transferHistory: getTransferHistory(),
      activityLogs: [],
    };
  }

  // CHEF
  return {
    user,
    financialSummary: {
      storeSalesCash: 0,
      storeSalesCard: 0,
      storeSalesNasiya: 0,
      kitchenSalesTotal: financial.kitchenSalesTotal,
      storeExpensesTotal: 0,
    },
    employees: [user],
    products: getAllProducts(),
    kitchenDishes: getKitchenDishes(),
    kitchenOrders: getKitchenOrders(),
    transferHistory: [],
    activityLogs: [],
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Tizimga kirish talab qilinadi.' });
    return;
  }

  const rawToken = authHeader.slice(7).trim();
  const tokenHash = verifySignedTokenFormat(rawToken);
  if (!tokenHash) {
    res.status(401).json({ error: 'INVALID_TOKEN', message: 'Sessiya tokeni yaroqsiz.' });
    return;
  }

  const nowEpoch = Math.floor(Date.now() / 1000);
  const row = db
    .prepare(
      `SELECT e.id, e.name, e.role, e.login, e.salary, e.worked_days, e.absent_days, e.advance,
              e.face_status, e.check_in, e.check_out, s.expires_at
       FROM sessions s
       JOIN employees e ON e.id = s.employee_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (Record<string, unknown> & { expires_at: number }) | undefined;

  if (!row || Number(row.expires_at) < nowEpoch) {
    if (row) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    res.status(401).json({ error: 'SESSION_EXPIRED', message: 'Sessiya muddati tugagan.' });
    return;
  }

  req.authUser = mapEmployeeRow(row);
  req.tokenHash = tokenHash;
  next();
}

function requireFaceVerified(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Autentifikatsiya talab qilinadi.' });
    return;
  }
  if (user.role !== 'ADMIN' && user.faceStatus !== 'checked_in') {
    res.status(403).json({
      error: 'FACE_ID_REQUIRED',
      message: "Panel qulflangan! Davom etish uchun Face ID tasdig'idan o'ting.",
    });
    return;
  }
  next();
}

function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.authUser;
    if (!user || !allowedRoles.includes(user.role)) {
      res.status(403).json({ error: 'FORBIDDEN', message: "Bu bo'limga ruxsatingiz yo'q." });
      return;
    }
    next();
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public login chips (non-sensitive display fields only)
  app.get('/api/auth/demo-accounts', (_req, res) => {
    res.json({ accounts: getDemoAccountChips() });
  });

  // Login endpoint
  app.post('/api/auth/login', (req, res) => {
    const loginInput = typeof req.body?.login === 'string' ? req.body.login.trim().toLowerCase() : '';
    const passwordInput = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

    if (!loginInput || !passwordInput) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Login va parolni kiriting.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT id, name, role, login, password_hash, salary, worked_days, absent_days, advance,
                face_status, check_in, check_out
         FROM employees
         WHERE LOWER(login) = ?`
      )
      .get(loginInput) as (Record<string, unknown> & { password_hash: string }) | undefined;

    if (!row || !verifyPassword(passwordInput, String(row.password_hash))) {
      res.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: "Login yoki parol noto'g'ri! Qaytadan tekshiring.",
      });
      return;
    }

    const user = mapEmployeeRow(row);
    const { rawToken, tokenHash } = createSignedSessionToken();
    const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24; // 24 hours

    db.prepare('INSERT INTO sessions (token_hash, employee_id, expires_at) VALUES (?, ?, ?)').run(
      tokenHash,
      user.id,
      expiresAt
    );

    res.json({
      token: rawToken,
      data: buildBootstrapForUser(user),
    });
  });

  // Reset demo data
  app.post('/api/demo/reset', (_req, res) => {
    seedInitialData(true);
    res.json({ ok: true, accounts: getDemoAccountChips() });
  });

  // Logout
  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.tokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.tokenHash);
    }
    res.json({ ok: true });
  });

  // Fetch current user & role-filtered workspace state
  app.get('/api/bootstrap', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    res.json({ data: buildBootstrapForUser(user) });
  });

  // Mandatory Face ID Check-In / Check-Out verification
  app.post('/api/faceid/verify', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const mode = req.body?.mode === 'CHECK_OUT' ? 'CHECK_OUT' : 'CHECK_IN';
    const source = typeof req.body?.source === 'string' ? req.body.source.slice(0, 60) : 'Kamera';
    const nowFull = getNowFullTime();
    const nowShort = getNowShortTime();

    db.exec('BEGIN IMMEDIATE');
    try {
      if (mode === 'CHECK_IN') {
        db.prepare(
          `UPDATE employees
           SET face_status = 'checked_in',
               check_in = ?,
               check_out = '—',
               worked_days = worked_days + 1
           WHERE id = ?`
        ).run(nowFull, user.id);

        insertActivityLog(nowShort, `${user.name} Face ID (${source}) orqali ishga kirdi (${nowFull})`, 'Face ID');
      } else {
        db.prepare(
          `UPDATE employees
           SET face_status = 'checked_out',
               check_out = ?
           WHERE id = ?`
        ).run(nowFull, user.id);

        insertActivityLog(nowShort, `${user.name} Face ID (${source}) orqali ishdan chiqdi (${nowFull})`, 'Face ID');
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const updatedRow = db
      .prepare(
        `SELECT id, name, role, login, salary, worked_days, absent_days, advance, face_status, check_in, check_out
         FROM employees WHERE id = ?`
      )
      .get(user.id) as Record<string, unknown>;

    const updatedUser = mapEmployeeRow(updatedRow);
    res.json({ data: buildBootstrapForUser(updatedUser) });
  });

  // POS Checkout
  app.post(
    '/api/pos/checkout',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN', 'CASHIER'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
      const discountPctRaw = Number(req.body?.discountPct ?? 0);
      const paymentMethod = req.body?.paymentMethod as PaymentMethod;

      if (rawItems.length === 0) {
        res.status(400).json({ error: 'EMPTY_CART', message: "Savat bo'sh! Avval tovar tanlang." });
        return;
      }
      if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
        res.status(400).json({ error: 'INVALID_PAYMENT', message: "To'lov turi noto'g'ri." });
        return;
      }

      const discountPct = Number.isFinite(discountPctRaw)
        ? Math.min(50, Math.max(0, Math.round(discountPctRaw)))
        : 0;

      const normalizedItems: { productId: number; qty: number }[] = [];
      for (const item of rawItems) {
        const pid = Number(item?.productId);
        const qty = Number(item?.qty);
        if (!Number.isInteger(pid) || !Number.isInteger(qty) || qty <= 0) {
          res.status(400).json({ error: 'INVALID_ITEM', message: "Savatdagi tovar miqdori noto'g'ri." });
          return;
        }
        normalizedItems.push({ productId: pid, qty });
      }

      let receipt: ReceiptData;
      db.exec('BEGIN IMMEDIATE');
      try {
        let rawTotal = 0;
        const receiptItems: { name: string; qty: number; price: number; subtotal: number }[] = [];

        for (const item of normalizedItems) {
          const prod = db
            .prepare('SELECT id, name, price, store_qty, unit FROM products WHERE id = ?')
            .get(item.productId) as
            | { id: number; name: string; price: number; store_qty: number; unit: string }
            | undefined;

          if (!prod) {
            db.exec('ROLLBACK');
            res.status(404).json({ error: 'PRODUCT_NOT_FOUND', message: 'Mahsulot topilmadi.' });
            return;
          }
          if (prod.store_qty < item.qty) {
            db.exec('ROLLBACK');
            res.status(400).json({
              error: 'INSUFFICIENT_STOCK',
              message: `Do'konda "${prod.name}" dan faqat ${prod.store_qty} ${prod.unit} qolgan!`,
            });
            return;
          }

          db.prepare('UPDATE products SET store_qty = store_qty - ?, sold_qty = sold_qty + ? WHERE id = ?').run(
            item.qty,
            item.qty,
            prod.id
          );

          const subtotal = prod.price * item.qty;
          rawTotal += subtotal;
          receiptItems.push({ name: prod.name, qty: item.qty, price: prod.price, subtotal });
        }

        const finalTotal = Math.round(rawTotal * (1 - discountPct / 100));
        if (paymentMethod === 'Naqd') {
          db.prepare('UPDATE financial_summary SET store_sales_cash = store_sales_cash + ? WHERE id = 1').run(
            finalTotal
          );
        } else if (paymentMethod === 'Karta') {
          db.prepare('UPDATE financial_summary SET store_sales_card = store_sales_card + ? WHERE id = 1').run(
            finalTotal
          );
        } else {
          db.prepare('UPDATE financial_summary SET store_sales_nasiya = store_sales_nasiya + ? WHERE id = 1').run(
            finalTotal
          );
        }

        const receiptNumber = `#${Math.floor(1000 + Math.random() * 9000)}`;
        const nowShort = getNowShortTime();
        db.prepare(
          `INSERT INTO sales_receipts (receipt_number, cashier_id, cashier_name, payment_method, discount_pct, total, items_json)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(
          receiptNumber,
          user.id,
          user.name,
          paymentMethod,
          discountPct,
          finalTotal,
          JSON.stringify(receiptItems)
        );

        insertActivityLog(nowShort, `${user.name} (Kassa): ${formatMoneyServer(finalTotal)} (${paymentMethod})`, 'Kassa');

        receipt = {
          receiptNumber,
          cashierName: user.name,
          paymentMethod,
          discountPct,
          total: finalTotal,
          items: receiptItems,
          createdAt: getNowFullTime(),
        };

        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ receipt, data: buildBootstrapForUser(user) });
    }
  );

  // Kitchen: Create dish
  app.post(
    '/api/kitchen/dishes',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN', 'CHEF'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const price = Number(req.body?.price);
      const ingredientIdRaw = req.body?.ingredientId;
      const ingredientId =
        ingredientIdRaw !== null && ingredientIdRaw !== undefined && ingredientIdRaw !== ''
          ? Number(ingredientIdRaw)
          : null;
      const ingredientUseRaw = Number(req.body?.ingredientUse ?? 0);
      const ingredientUse =
        ingredientId !== null && Number.isFinite(ingredientUseRaw) && ingredientUseRaw > 0
          ? ingredientUseRaw
          : 0;

      if (!name || !Number.isFinite(price) || price < 500) {
        res.status(400).json({ error: 'INVALID_INPUT', message: "Taom nomi va narxini to'g'ri kiriting." });
        return;
      }

      if (ingredientId !== null) {
        const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(ingredientId);
        if (!prod) {
          res.status(404).json({ error: 'PRODUCT_NOT_FOUND', message: 'Bog‘langan masalliq topilmadi.' });
          return;
        }
      }

      const dishId = `dish_${Date.now()}`;
      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          'INSERT INTO kitchen_dishes (id, name, price, ingredient_id, ingredient_use) VALUES (?, ?, ?, ?, ?)'
        ).run(dishId, name, Math.round(price), ingredientId, ingredientUse);

        insertActivityLog(getNowShortTime(), `Oshxona menyusiga yangi taom qo'shildi: ${name}`, 'Oshxona');
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ data: buildBootstrapForUser(user) });
    }
  );

  // Kitchen: Create order
  app.post(
    '/api/kitchen/orders',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN', 'CHEF'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const dishId = typeof req.body?.dishId === 'string' ? req.body.dishId.trim() : '';
      const tableName = typeof req.body?.tableName === 'string' ? req.body.tableName.trim() : '';

      if (!dishId || !tableName) {
        res.status(400).json({ error: 'INVALID_INPUT', message: 'Stol va taomni tanlang.' });
        return;
      }

      const dish = db
        .prepare('SELECT id, name, price, ingredient_id, ingredient_use FROM kitchen_dishes WHERE id = ?')
        .get(dishId) as
        | { id: string; name: string; price: number; ingredient_id: number | null; ingredient_use: number }
        | undefined;

      if (!dish) {
        res.status(404).json({ error: 'DISH_NOT_FOUND', message: 'Taom topilmadi.' });
        return;
      }

      const nowShort = getNowShortTime();
      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO kitchen_orders (table_name, dish_name, qty, total, status, time, ingredient_id, ingredient_use)
           VALUES (?, ?, 1, ?, 'PENDING', ?, ?, ?)`
        ).run(tableName, dish.name, dish.price, nowShort, dish.ingredient_id, dish.ingredient_use);

        insertActivityLog(nowShort, `Oshxonaga buyurtma: ${tableName} — ${dish.name}`, 'Oshxona');
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ data: buildBootstrapForUser(user) });
    }
  );

  // Kitchen: Advance order status
  app.patch(
    '/api/kitchen/orders/:id/status',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN', 'CHEF'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const orderId = Number(req.params.id);
      const nextStatus = req.body?.status;

      if (!Number.isInteger(orderId) || (nextStatus !== 'COOKING' && nextStatus !== 'READY')) {
        res.status(400).json({ error: 'INVALID_INPUT', message: "Buyurtma holati noto'g'ri." });
        return;
      }

      const order = db
        .prepare(
          'SELECT id, dish_name, total, status, ingredient_id, ingredient_use FROM kitchen_orders WHERE id = ?'
        )
        .get(orderId) as
        | {
            id: number;
            dish_name: string;
            total: number;
            status: string;
            ingredient_id: number | null;
            ingredient_use: number;
          }
        | undefined;

      if (!order) {
        res.status(404).json({ error: 'ORDER_NOT_FOUND', message: 'Buyurtma topilmadi.' });
        return;
      }

      if (order.status === 'READY') {
        res.status(400).json({ error: 'ALREADY_READY', message: "Buyurtma allaqachon tayyor bo'lgan." });
        return;
      }

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare('UPDATE kitchen_orders SET status = ? WHERE id = ?').run(nextStatus, orderId);

        if (nextStatus === 'READY') {
          db.prepare('UPDATE financial_summary SET kitchen_sales_total = kitchen_sales_total + ? WHERE id = 1').run(
            order.total
          );
          if (order.ingredient_id !== null && order.ingredient_use > 0) {
            db.prepare(
              `UPDATE products
               SET kitchen_qty = ROUND(MAX(0, kitchen_qty - ?), 2),
                   sold_qty = ROUND(sold_qty + ?, 2)
               WHERE id = ?`
            ).run(order.ingredient_use, order.ingredient_use, order.ingredient_id);
          }

          insertActivityLog(
            getNowShortTime(),
            `Taom tayyor: ${order.dish_name} (+${formatMoneyServer(order.total)})`,
            'Oshxona'
          );
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ data: buildBootstrapForUser(user) });
    }
  );

  // Warehouse: Transfer stock from warehouse to Store or Kitchen
  app.post(
    '/api/warehouse/transfer',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN', 'WAREHOUSE'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const productId = Number(req.body?.productId);
      const destination = req.body?.destination;
      const qty = Number(req.body?.qty);

      if (!Number.isInteger(productId) || (destination !== 'STORE' && destination !== 'KITCHEN') || !Number.isFinite(qty) || qty <= 0) {
        res.status(400).json({ error: 'INVALID_INPUT', message: "Transfer ma'lumotlari noto'g'ri." });
        return;
      }

      const prod = db
        .prepare('SELECT id, name, warehouse_qty, unit FROM products WHERE id = ?')
        .get(productId) as { id: number; name: string; warehouse_qty: number; unit: string } | undefined;

      if (!prod) {
        res.status(404).json({ error: 'PRODUCT_NOT_FOUND', message: 'Mahsulot topilmadi.' });
        return;
      }
      if (prod.warehouse_qty < qty) {
        res.status(400).json({
          error: 'INSUFFICIENT_WAREHOUSE',
          message: `Xatolik! Skladda faqat ${prod.warehouse_qty} ${prod.unit} bor.`,
        });
        return;
      }

      const destLabel = destination === 'STORE' ? 'Magazin' : 'Oshxona';
      const nowShort = getNowShortTime();

      db.exec('BEGIN IMMEDIATE');
      try {
        if (destination === 'STORE') {
          db.prepare('UPDATE products SET warehouse_qty = warehouse_qty - ?, store_qty = store_qty + ? WHERE id = ?').run(
            qty,
            qty,
            productId
          );
        } else {
          db.prepare('UPDATE products SET warehouse_qty = warehouse_qty - ?, kitchen_qty = kitchen_qty + ? WHERE id = ?').run(
            qty,
            qty,
            productId
          );
        }

        db.prepare(
          'INSERT INTO transfer_history (time, product_name, qty, destination, by_name) VALUES (?, ?, ?, ?, ?)'
        ).run(nowShort, prod.name, qty, destLabel, user.name);

        insertActivityLog(
          nowShort,
          `Skladdan ${destLabel}ga ${qty} ${prod.unit} ${prod.name} chiqarildi`,
          'Ombor'
        );
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ data: buildBootstrapForUser(user) });
    }
  );

  // Warehouse: Add new product to warehouse
  app.post(
    '/api/products',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN', 'WAREHOUSE'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const price = Number(req.body?.price);
      const warehouseQty = Number(req.body?.warehouseQty);

      if (!name || !Number.isFinite(price) || price < 100 || !Number.isFinite(warehouseQty) || warehouseQty <= 0) {
        res.status(400).json({ error: 'INVALID_INPUT', message: "Mahsulot ma'lumotlarini to'g'ri kiriting." });
        return;
      }

      const barcode = String(Math.floor(478010 + Math.random() * 89999));
      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO products (name, barcode, price, warehouse_qty, store_qty, kitchen_qty, sold_qty, unit)
           VALUES (?, ?, ?, ?, 0, 0, 0, 'dona')`
        ).run(name, barcode, Math.round(price), warehouseQty);

        insertActivityLog(getNowShortTime(), `Skladga yangi kirim: ${name} (${warehouseQty} dona)`, 'Ombor');
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ data: buildBootstrapForUser(user) });
    }
  );

  // Admin HR: Create employee
  app.post(
    '/api/employees',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const role = req.body?.role as UserRole;
      const salary = Number(req.body?.salary);
      const login = typeof req.body?.login === 'string' ? req.body.login.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

      if (!name || !VALID_ROLES.includes(role) || !Number.isFinite(salary) || salary < 0 || !login || password.length < 3) {
        res.status(400).json({
          error: 'INVALID_INPUT',
          message: "Xodim ma'lumotlarini to'liq kiriting (parol kamida 3 ta belgi).",
        });
        return;
      }

      const existing = db.prepare('SELECT id FROM employees WHERE LOWER(login) = ?').get(login);
      if (existing) {
        res.status(409).json({ error: 'LOGIN_EXISTS', message: 'Bu login band! Boshqa login yozing.' });
        return;
      }

      const passwordHash = hashPassword(password);
      const faceStatus = role === 'ADMIN' ? 'checked_in' : 'not_checked_in';
      const checkIn = role === 'ADMIN' ? getNowFullTime() : '—';

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO employees (name, role, login, password_hash, salary, worked_days, absent_days, advance, face_status, check_in, check_out)
           VALUES (?, ?, ?, ?, ?, 0, 0, 0, ?, ?, '—')`
        ).run(name, role, login, passwordHash, Math.round(salary), faceStatus, checkIn);

        insertActivityLog(getNowShortTime(), `Yangi xodim qo'shildi: ${name} (${role})`, 'Admin HR');
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ data: buildBootstrapForUser(user) });
    }
  );

  // Admin Accounting: Record advance or store expense
  app.post(
    '/api/accounting/expenses',
    requireAuth,
    requireFaceVerified,
    requireRole('ADMIN'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const type = req.body?.type === 'STORE_EXPENSE' ? 'STORE_EXPENSE' : 'ADVANCE';
      const employeeId = req.body?.employeeId ? Number(req.body.employeeId) : null;
      const amount = Number(req.body?.amount);
      const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

      if (!Number.isFinite(amount) || amount <= 0 || !note) {
        res.status(400).json({ error: 'INVALID_INPUT', message: "Summa va izohni to'g'ri kiriting." });
        return;
      }

      const roundedAmount = Math.round(amount);

      db.exec('BEGIN IMMEDIATE');
      try {
        if (type === 'ADVANCE') {
          if (!employeeId || !Number.isInteger(employeeId)) {
            db.exec('ROLLBACK');
            res.status(400).json({ error: 'EMPLOYEE_REQUIRED', message: 'Xodimni tanlang.' });
            return;
          }
          const emp = db.prepare('SELECT id, name FROM employees WHERE id = ?').get(employeeId) as
            | { id: number; name: string }
            | undefined;
          if (!emp) {
            db.exec('ROLLBACK');
            res.status(404).json({ error: 'EMPLOYEE_NOT_FOUND', message: 'Xodim topilmadi.' });
            return;
          }
          db.prepare('UPDATE employees SET advance = advance + ? WHERE id = ?').run(roundedAmount, emp.id);
          db.prepare('INSERT INTO expenses (type, employee_id, amount, note) VALUES (?, ?, ?, ?)').run(
            'ADVANCE',
            emp.id,
            roundedAmount,
            note
          );
          insertActivityLog(
            getNowShortTime(),
            `${emp.name}ga avans: ${formatMoneyServer(roundedAmount)} (${note})`,
            'Buxgalteriya'
          );
        } else {
          db.prepare('UPDATE financial_summary SET store_expenses_total = store_expenses_total + ? WHERE id = 1').run(
            roundedAmount
          );
          db.prepare('INSERT INTO expenses (type, employee_id, amount, note) VALUES (?, NULL, ?, ?)').run(
            'STORE_EXPENSE',
            roundedAmount,
            note
          );
          insertActivityLog(
            getNowShortTime(),
            `Xarajat: ${formatMoneyServer(roundedAmount)} — ${note}`,
            'Buxgalteriya'
          );
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      res.json({ data: buildBootstrapForUser(user) });
    }
  );

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SmartBiznes ERP & POS server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
