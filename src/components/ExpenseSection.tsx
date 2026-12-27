import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Handshake,
  Pencil,
  PieChart as PieChartIcon,
  Plus,
  Receipt,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { tripMateApi } from '../api/tripMateApi';
import { EXPENSE_CATEGORY_META } from '../constants/categories';
import type {
  DebtTransfer,
  ExpenseCategory,
  ToastMessage,
  TripExpense,
  User,
} from '../types/models';
import { triggerCelebrationConfetti } from '../utils/confetti';
import { formatKM, formatShortDate, getInitials } from '../utils/formatters';
import { AnimatedNumber } from './AnimatedNumber';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface ExpenseSectionProps {
  tripId: number;
  members: User[];
  expenses: TripExpense[];
  debts: DebtTransfer[];
  settlementsPending: boolean;
  currentUser: User;
  onRefresh: () => Promise<void>;
  onNotify: (type: ToastMessage['type'], text: string) => void;
}

const CATEGORIES = Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[];

export function ExpenseSection({
  tripId,
  members,
  expenses,
  debts,
  settlementsPending,
  currentUser,
  onRefresh,
  onNotify,
}: ExpenseSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Sve' | ExpenseCategory>('Sve');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unsettled' | 'settled'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal za dodavanje / uređivanje troška
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<TripExpense | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Hrana');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paidByUserId, setPaidByUserId] = useState<number>(currentUser.id);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deletingExpense, setDeletingExpense] = useState<TripExpense | null>(null);
  const [settlingDebtId, setSettlingDebtId] = useState<string | null>(null);

  const memberMap = useMemo(() => {
    const map = new Map<number, User>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (selectedCategory !== 'Sve' && exp.category !== selectedCategory) return false;
      if (statusFilter === 'unsettled' && exp.is_settled) return false;
      if (statusFilter === 'settled' && !exp.is_settled) return false;
      if (q && !exp.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [expenses, selectedCategory, statusFilter, searchQuery]);

  const totalAmount = useMemo(
    () => expenses.reduce((sum, exp) => sum + exp.amount, 0),
    [expenses],
  );

  // Podaci za Recharts grafikon po kategorijama
  const chartData = useMemo(() => {
    const totals = new Map<ExpenseCategory, number>();
    for (const cat of CATEGORIES) totals.set(cat, 0);
    for (const exp of expenses) {
      totals.set(exp.category, (totals.get(exp.category) ?? 0) + exp.amount);
    }
    return CATEGORIES.map((cat) => ({
      name: cat,
      value: Number((totals.get(cat) ?? 0).toFixed(2)),
      color: EXPENSE_CATEGORY_META[cat].hex,
    })).filter((entry) => entry.value > 0);
  }, [expenses]);

  const openAddModal = () => {
    setEditingExpense(null);
    setTitle('');
    setAmount('');
    setCategory('Hrana');
    setExpenseDate(new Date().toISOString().slice(0, 10));
    setPaidByUserId(members.some((m) => m.id === currentUser.id) ? currentUser.id : (members[0]?.id ?? currentUser.id));
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (exp: TripExpense) => {
    setEditingExpense(exp);
    setTitle(exp.title);
    setAmount(String(exp.amount));
    setCategory(exp.category);
    setExpenseDate(exp.expense_date);
    setPaidByUserId(exp.paid_by_user_id);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveExpense = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < 2) {
      setFormError('Unesite naziv troška (najmanje 2 znaka).');
      return;
    }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 9999999999.99 || Math.abs(parsedAmount - Math.round(parsedAmount * 100) / 100) > 0.000001) {
      setFormError('Unesite pozitivan iznos sa najviše dvije decimale.');
      return;
    }
    if (!expenseDate) {
      setFormError('Odaberite datum troška.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingExpense) {
        await tripMateApi.updateExpense(editingExpense.id, {
          title: title.trim(),
          amount: parsedAmount,
          category,
          expense_date: expenseDate,
          paid_by_user_id: Number(paidByUserId),
        });
        onNotify('success', `Trošak "${title.trim()}" je ažuriran.`);
      } else {
        await tripMateApi.addExpense(tripId, {
          title: title.trim(),
          amount: parsedAmount,
          category,
          expense_date: expenseDate,
          paid_by_user_id: Number(paidByUserId),
        });
        onNotify('success', `Dodan trošak "${title.trim()}" (${formatKM(parsedAmount)}).`);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Spremanje troška nije uspjelo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleSettled = async (exp: TripExpense) => {
    if (!window.confirm(exp.is_settled
      ? 'Vratiti ovaj trošak u aktivni obračun? Dugovanja će biti ponovo izračunata.'
      : 'Potvrđujete li da su svi udjeli za ovaj trošak poravnati?')) return;
    try {
      await tripMateApi.updateExpense(exp.id, { is_settled: !exp.is_settled });
      if (!exp.is_settled) {
        triggerCelebrationConfetti();
        onNotify('success', `Trošak "${exp.title}" označen kao poravnat!`);
      } else {
        onNotify('info', `Trošak "${exp.title}" vraćen u aktivnu podjelu.`);
      }
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ažuriranje statusa nije uspjelo.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingExpense) return;
    setIsSubmitting(true);
    try {
      await tripMateApi.deleteExpense(deletingExpense.id);
      onNotify('info', `Trošak "${deletingExpense.title}" je obrisan.`);
      setDeletingExpense(null);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Brisanje troška nije uspjelo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSettleTransfer = async (debt: DebtTransfer) => {
    if (!window.confirm(`Potvrđuješ li da je ${debt.fromUser.first_name} stvarno uplatio/la ${formatKM(debt.amount)} osobi ${debt.toUser.first_name}?`)) return;
    setSettlingDebtId(debt.id);
    try {
      const { allSettled } = await tripMateApi.settleDebtTransfer(
        tripId,
        debt.fromUser.id,
        debt.toUser.id,
        debt.amount,
        currentUser.id,
      );
      triggerCelebrationConfetti();
      onNotify(
        'success',
        allSettled
          ? 'Svi dugovi na putovanju su potpuno poravnati!'
          : `${debt.fromUser.first_name} je poravnao/la ${formatKM(debt.amount)} prema ${debt.toUser.first_name}.`,
      );
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Poravnanje duga nije uspjelo.');
      await onRefresh();
    } finally {
      setSettlingDebtId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Gornji red: Ko kome duguje + Recharts grafikon po kategorijama */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Ko kome duguje */}
        <section className="rounded-3xl border border-[#141136]/10 bg-white p-6 shadow-sm lg:col-span-6 dark:border-white/12 dark:bg-[#1C174A]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#12C9B7]/15 text-[#12C9B7]">
                <Handshake className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#141136] dark:text-white">
                  Ko kome duguje
                </h2>
                <p className="text-xs text-[#141136]/60 dark:text-slate-300">
                  Automatska podjela neporavnatih troškova na {members.length} članova
                </p>
              </div>
            </div>
          </div>

          {settlementsPending && (
            <p role="status" className="mt-3 rounded-xl bg-[#FF9F43]/15 p-3 text-xs font-semibold dark:text-slate-100">
              Poravnanje je u toku. Završite preostale uplate prije dodavanja ili izmjene aktivnih troškova.
            </p>
          )}
          <div className="mt-5 space-y-3">
            {debts.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-[#12C9B7]/35 bg-[#12C9B7]/12 p-4 text-[#0b7e72] dark:text-[#6ef0e3]">
                <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-extrabold">Svi dugovi su poravnati!</div>
                  <p className="text-xs opacity-90">
                    Niko nikome trenutno ne duguje novac na ovom putovanju.
                  </p>
                </div>
              </div>
            ) : (
              debts.map((debt) => (
                <div
                  key={debt.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#141136]/10 bg-[#F7F5FF]/70 p-3.5 dark:border-white/10 dark:bg-[#141136]/60"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      style={{ backgroundColor: debt.fromUser.avatar_color || '#FF4D8D' }}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    >
                      {getInitials(debt.fromUser.first_name, debt.fromUser.last_name)}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#141136] dark:text-white">
                      <span>{debt.fromUser.first_name}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#FF4D8D]" aria-hidden="true" />
                      <span>{debt.toUser.first_name}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-display text-base font-extrabold text-[#FF4D8D] tabular-nums">
                      {formatKM(debt.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSettleTransfer(debt)}
                      disabled={settlingDebtId !== null}
                      className="rounded-xl bg-[#12C9B7] px-3.5 py-2 text-xs font-extrabold text-[#141136] shadow-xs transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
                    >
                      {settlingDebtId === debt.id ? 'Obrada...' : 'Poravnaj dug'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recharts grafikon po kategorijama */}
        <section className="rounded-3xl border border-[#141136]/10 bg-white p-6 shadow-sm lg:col-span-6 dark:border-white/12 dark:bg-[#1C174A]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF9F43]/15 text-[#d97706] dark:text-[#FF9F43]">
                <PieChartIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#141136] dark:text-white">
                  Troškovi po kategorijama
                </h2>
                <p className="text-xs text-[#141136]/60 dark:text-slate-300">
                  Ukupno evidentirano:{' '}
                  <strong className="text-[#141136] dark:text-white">
                    <AnimatedNumber value={totalAmount} decimals={2} suffix=" KM" />
                  </strong>
                </p>
              </div>
            </div>
          </div>

          {chartData.length === 0 ? (
            <div className="mt-6 flex h-48 items-center justify-center rounded-2xl border border-dashed border-[#141136]/15 text-xs text-[#141136]/55 dark:border-white/15 dark:text-slate-400">
              Dodajte prvi trošak za prikaz grafikona po kategorijama.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
              <div className="h-52 sm:col-span-6">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatKM(Number(val ?? 0))}
                      contentStyle={{
                        borderRadius: '14px',
                        border: 'none',
                        backgroundColor: '#141136',
                        color: '#ffffff',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                      itemStyle={{ color: '#ffffff' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 sm:col-span-6">
                {chartData.map((item) => {
                  const pct = totalAmount > 0 ? Math.round((item.value / totalAmount) * 100) : 0;
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-xl bg-[#F7F5FF]/70 px-3 py-2 text-xs dark:bg-[#141136]/55"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          style={{ backgroundColor: item.color }}
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                        />
                        <span className="font-semibold text-[#141136] dark:text-white">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-bold text-[#141136] tabular-nums dark:text-slate-200">
                        {formatKM(item.value)} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Lista troškova + Filteri + Dodaj dugme */}
      <section className="rounded-3xl border border-[#141136]/10 bg-white p-6 shadow-sm dark:border-white/12 dark:bg-[#1C174A]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Receipt className="h-5 w-5 text-[#FF4D8D]" aria-hidden="true" />
            <h2 className="font-display text-xl font-extrabold text-[#141136] dark:text-white">
              Lista troškova ({filteredExpenses.length})
            </h2>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            disabled={settlementsPending}
            className="bg-sunset-gradient inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-[0_10px_22px_-6px_rgba(255,77,141,0.5)] transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Dodaj trošak</span>
          </button>
        </div>

        {/* Filter traka */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('Sve')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                selectedCategory === 'Sve'
                  ? 'bg-[#141136] text-white dark:bg-[#12C9B7] dark:text-[#141136]'
                  : 'bg-[#F7F5FF] text-[#141136]/75 hover:text-[#141136] dark:bg-[#141136]/60 dark:text-slate-300'
              }`}
            >
              Sve kategorije
            </button>
            {CATEGORIES.map((cat) => {
              const meta = EXPENSE_CATEGORY_META[cat];
              const Icon = meta.icon;
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? `${meta.badgeClass} border-current shadow-xs`
                      : 'border-transparent bg-[#F7F5FF] text-[#141136]/70 hover:text-[#141136] dark:bg-[#141136]/60 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unsettled' | 'settled')}
              aria-label="Filter statusa poravnanja"
              className="rounded-xl border border-[#141136]/12 bg-[#F7F5FF] px-3 py-2 text-xs font-semibold text-[#141136] focus:border-[#12C9B7] focus:outline-none dark:border-white/12 dark:bg-[#141136]/70 dark:text-white"
            >
              <option value="all">Svi statusi</option>
              <option value="unsettled">Aktivni (neporavnati)</option>
              <option value="settled">Poravnati</option>
            </select>

            <div className="relative flex-1 sm:w-52">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#141136]/45 dark:text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Traži trošak..."
                className="w-full rounded-xl border border-[#141136]/12 bg-[#F7F5FF] py-2 pr-3 pl-8 text-xs text-[#141136] focus:border-[#12C9B7] focus:outline-none dark:border-white/12 dark:bg-[#141136]/70 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Lista stavki */}
        {filteredExpenses.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#141136]/15 p-8 text-center dark:border-white/15">
            <p className="text-sm font-semibold text-[#141136]/70 dark:text-slate-300">
              Nema troškova za odabrani filter.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {filteredExpenses.map((exp) => {
              const meta = EXPENSE_CATEGORY_META[exp.category];
              const Icon = meta.icon;
              const payer = memberMap.get(exp.paid_by_user_id);
              const perPerson = members.length > 0 ? exp.amount / members.length : exp.amount;

              return (
                <div
                  key={exp.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#141136]/8 bg-[#F7F5FF]/50 p-4 transition-colors hover:border-[#12C9B7]/35 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#141136]/50"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${meta.iconBoxClass}`}
                    >
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-[#141136] dark:text-white">
                          {exp.title}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#141136]/65 dark:text-slate-300">
                        <span>
                          Platio/la:{' '}
                          <strong className="text-[#141136] dark:text-white">
                            {payer ? `${payer.first_name} ${payer.last_name}` : 'Nepoznato'}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>{formatShortDate(exp.expense_date)}</span>
                        <span>·</span>
                        <span className="tabular-nums">Po osobi: {formatKM(perPerson)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <div className="text-right">
                      <div className="font-display text-lg font-extrabold text-[#141136] tabular-nums dark:text-white">
                        {formatKM(exp.amount)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSettled(exp)}
                        disabled={settlementsPending}
                        className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                          exp.is_settled
                            ? 'bg-[#12C9B7]/18 text-[#0b7e72] dark:text-[#6ef0e3]'
                            : 'bg-[#FF9F43]/18 text-[#b45309] dark:text-[#FF9F43]'
                        }`}
                      >
                        {exp.is_settled ? 'Poravnato' : 'Aktivno'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(exp)}
                        disabled={settlementsPending && !exp.is_settled}
                        aria-label={`Uredi trošak ${exp.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 transition-colors hover:bg-[#12C9B7]/15 hover:text-[#0b7e72] dark:text-slate-300 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingExpense(exp)}
                        disabled={settlementsPending && !exp.is_settled}
                        aria-label={`Obriši trošak ${exp.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 transition-colors hover:bg-[#FF4D8D]/15 hover:text-[#FF4D8D] dark:text-slate-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal za dodavanje / uređivanje troška */}
      <AnimatePresence>
        {isModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 bg-[#141136]/65 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-md rounded-3xl border border-[#141136]/12 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#1C174A]"
            >
              <div className="flex items-center justify-between">
                <h3
                  id="expense-modal-title"
                  className="font-display text-xl font-extrabold text-[#141136] dark:text-white"
                >
                  {editingExpense ? 'Uredi trošak' : 'Novi zajednički trošak'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 hover:bg-[#141136]/5 dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#FF4D8D]/35 bg-[#FF4D8D]/10 px-3.5 py-2.5 text-xs font-medium text-[#b91c56] dark:text-[#ffb4ce]"
                >
                  {formError}
                </div>
              )}

              <form onSubmit={handleSaveExpense} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="exp-title"
                    className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                  >
                    Naziv troška
                  </label>
                  <input
                    id="exp-title"
                    type="text"
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="npr. Gorivo do Makarske"
                    className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="exp-amount"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Iznos (KM)
                    </label>
                    <input
                      id="exp-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="85.00"
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] tabular-nums focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="exp-date"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Datum
                    </label>
                    <input
                      id="exp-date"
                      type="date"
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="exp-category"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Kategorija
                    </label>
                    <select
                      id="exp-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="exp-payer"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Platio/la
                    </label>
                    <select
                      id="exp-payer"
                      value={paidByUserId}
                      onChange={(e) => setPaidByUserId(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    >
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.first_name} {m.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-[#141136]/15 px-4 py-2.5 text-sm font-semibold text-[#141136] dark:border-white/15 dark:text-white cursor-pointer"
                  >
                    Odustani
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-sunset-gradient rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md disabled:opacity-60 cursor-pointer"
                  >
                    {isSubmitting
                      ? 'Spremanje...'
                      : editingExpense
                        ? 'Sačuvaj izmjene'
                        : 'Dodaj trošak'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDeleteModal
        open={Boolean(deletingExpense)}
        title="Obriši trošak?"
        description={
          deletingExpense
            ? `Da li želiš obrisati "${deletingExpense.title}" (${formatKM(deletingExpense.amount)})? Obračun dugova će se automatski preračunati.`
            : ''
        }
        confirmLabel="Da, obriši"
        isSubmitting={isSubmitting}
        onCancel={() => setDeletingExpense(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
