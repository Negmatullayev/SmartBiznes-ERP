import { useState, type FormEvent } from 'react';
import { ScanFace, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { Employee, UserRole } from '../types/erp';
import { formatMoney, ROLE_CONFIG } from '../utils/format';

interface EmployeesTabProps {
  employees: Employee[];
  onAddEmployee: (payload: {
    name: string;
    role: UserRole;
    salary: number;
    login: string;
    password: string;
  }) => Promise<void>;
}

export function EmployeesTab({ employees, onAddEmployee }: EmployeesTabProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('CASHIER');
  const [salary, setSalary] = useState(4500000);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !login.trim() || !password.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await onAddEmployee({
        name: name.trim(),
        role,
        salary,
        login: login.trim(),
        password: password.trim(),
      });
      setName('');
      setRole('CASHIER');
      setSalary(4500000);
      setLogin('');
      setPassword('');
      setShowAddModal(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-lg">Xodimlar Ro&apos;yxati va Login-Parol Boshqaruvi</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Yangi ishchi qo&apos;shing — u o&apos;z login-paroli bilan kirib Face ID orqali ish
              boshlaydi
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 w-fit whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" /> Yangi Ishchi Qo&apos;shish
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3.5 px-4">F.I.SH</th>
                <th className="py-3.5 px-4">Lavozim / Rol</th>
                <th className="py-3.5 px-4">Login</th>
                <th className="py-3.5 px-4">Parol Xavfsizligi</th>
                <th className="py-3.5 px-4">Oylik Maosh</th>
                <th className="py-3.5 px-4">Face ID Holati</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {employees.map((emp) => {
                const cfg = ROLE_CONFIG[emp.role];
                const isCheckedIn = emp.faceStatus === 'checked_in';
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-bold">{emp.name}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${cfg.badgeClass}`}>
                        {cfg.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {emp.login}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Shifrlangan (SHA-256)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold tabular-nums">{formatMoney(emp.salary)}</td>
                    <td className="py-3.5 px-4">
                      {isCheckedIn ? (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          Ishda (Face ID tasdiqlangan)
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                          Face ID kutilmoqda
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-lg">Yangi Ishchi Qo&apos;shish</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Xodim F.I.SH
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Dilshod Karimov"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Lavozimi (Rol)
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                  >
                    <option value="CASHIER">Kassir (Magazin)</option>
                    <option value="WAREHOUSE">Omborxonachi</option>
                    <option value="CHEF">Oshpaz (Oshxona)</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Oylik Maosh (so&apos;m)
                  </label>
                  <input
                    type="number"
                    required
                    step={100000}
                    min={0}
                    value={salary}
                    onChange={(e) => setSalary(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Login yaratish
                  </label>
                  <input
                    type="text"
                    required
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    placeholder="dilshod"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Parol yaratish
                  </label>
                  <input
                    type="password"
                    required
                    minLength={3}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-xs text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                <ScanFace className="w-4 h-4 shrink-0" />
                <span>Yangi ishchi tizimga kirganda birinchi marta Face ID kamerasidan o&apos;tadi.</span>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-sm transition"
              >
                {isSaving ? 'Saqlanmoqda...' : 'Saqlash va Login Yaratish'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
