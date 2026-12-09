import type { KitchenOrder, TabId, UserRole } from '../types/erp';

export interface RoleMenuItem {
  id: TabId;
  label: string;
  icon: string;
  badgeFn?: (data: { kitchenOrders: KitchenOrder[] }) => number;
}

export interface RoleConfigItem {
  label: string;
  badgeClass: string;
  defaultTab: TabId;
  menus: RoleMenuItem[];
}

export const ROLE_CONFIG: Record<UserRole, RoleConfigItem> = {
  ADMIN: {
    label: 'Admin',
    badgeClass: 'bg-indigo-600 text-white',
    defaultTab: 'dashboard',
    menus: [
      { id: 'dashboard', label: 'Umumiy Statistika', icon: 'bar-chart-3' },
      { id: 'employees', label: 'Xodimlar & Login Yaratish', icon: 'users' },
      { id: 'faceid', label: 'Face ID Davomat Jurnali', icon: 'scan-face' },
      { id: 'accounting', label: 'Buxgalteriya & Oylik', icon: 'wallet' },
      { id: 'warehouse', label: 'Omborxona (Sklad)', icon: 'package' },
      { id: 'pos', label: 'Magazin Kassa (POS)', icon: 'shopping-cart' },
      {
        id: 'kitchen',
        label: 'Oshxona (KDS)',
        icon: 'flame',
        badgeFn: (s) => s.kitchenOrders.filter((o) => o.status !== 'READY').length,
      },
    ],
  },
  CASHIER: {
    label: 'Kassir (Magazin)',
    badgeClass: 'bg-emerald-600 text-white',
    defaultTab: 'pos',
    menus: [
      { id: 'pos', label: 'Magazin Kassa (POS)', icon: 'shopping-cart' },
      { id: 'store-report', label: "Do'kon Qoldig'i & Hisobot", icon: 'store' },
      { id: 'faceid', label: 'Mening Face ID Davomatim', icon: 'scan-face' },
    ],
  },
  WAREHOUSE: {
    label: 'Omborxonachi',
    badgeClass: 'bg-amber-600 text-white',
    defaultTab: 'warehouse',
    menus: [
      { id: 'warehouse', label: 'Omborxona & Sklad', icon: 'package' },
      { id: 'faceid', label: 'Mening Face ID Davomatim', icon: 'scan-face' },
    ],
  },
  CHEF: {
    label: 'Oshpaz (Oshxona)',
    badgeClass: 'bg-rose-600 text-white',
    defaultTab: 'kitchen',
    menus: [
      {
        id: 'kitchen',
        label: 'Oshxona Buyurtmalar (KDS)',
        icon: 'flame',
        badgeFn: (s) => s.kitchenOrders.filter((o) => o.status !== 'READY').length,
      },
      { id: 'kitchen-stock', label: 'Oshxona Masalliqlari', icon: 'utensils' },
      { id: 'faceid', label: 'Mening Face ID Davomatim', icon: 'scan-face' },
    ],
  },
};

export const TAB_META: Record<TabId, { title: string; sub: string }> = {
  dashboard: {
    title: 'Umumiy Statistika',
    sub: "Magazin, oshxona, ombor va moliya ko'rsatkichlari",
  },
  employees: {
    title: 'Xodimlar & Login-Parol Yaratish',
    sub: "Yangi ishchi qo'shish, lavozim va kirish huquqlarini boshqarish",
  },
  faceid: {
    title: 'Face ID Davomat Jurnali',
    sub: 'Yuz orqali ishga kirish va ketish vaqtini qayd etish',
  },
  accounting: {
    title: 'Buxgalteriya & Avto-Oylik',
    sub: 'Davomat asosida oylik hisoblash, avans va kassa balansi',
  },
  warehouse: {
    title: 'Omborxona & Skladdan Chiqarish',
    sub: "Sklad qoldig'i va Magazin/Oshxonaga mahsulot o'tkazish",
  },
  pos: {
    title: 'Magazin Kassa (POS Terminal)',
    sub: 'Tovarlarni chekka urish, narx hisoblash va sotuvni yakunlash',
  },
  'store-report': {
    title: "Do'kon Qoldig'i & Kassa Hisoboti",
    sub: "Do'kondagi tovarlar soni, sotilganlar va kassadagi tushum",
  },
  kitchen: {
    title: 'Oshxona Buyurtmalar (KDS)',
    sub: "Buyurtmalarni qabul qilish, pishirish va tayyor holatga o'tkazish",
  },
  'kitchen-stock': {
    title: "Oshxona Masalliqlari Qoldig'i",
    sub: 'Oshxonada mavjud masalliqlar zaxirasi',
  },
};

export function formatMoney(num: number): string {
  return `${Math.round(num).toLocaleString('uz-UZ')} so'm`;
}

export function getNowFullTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

export function playConfirmationChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore audio context block
  }
}
