import { motion } from 'framer-motion';
import {
  ArrowRight,
  Backpack,
  CalendarDays,
  CheckCircle2,
  Clock,
  Crown,
  MapPin,
  Receipt,
  Users,
  Wallet,
} from 'lucide-react';
import type { TripDashboardData, User } from '../types/models';
import { formatKM, getInitials } from '../utils/formatters';
import { AnimatedNumber } from './AnimatedNumber';
import { BoardingPassCard } from './BoardingPassCard';

interface TripDashboardOverviewProps {
  data: TripDashboardData;
  currentUser: User;
  onCopyInviteCode: (code: string) => void;
  onSwitchTab: (tab: 'expenses' | 'itinerary' | 'packing') => void;
}

function getDaysUntilDeparture(startDate: string, endDate: string): {
  number: number;
  label: string;
  isLive: boolean;
} {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  if (Number.isNaN(start.getTime())) {
    return { number: 0, label: 'Planirano putovanje', isLive: false };
  }

  const diff = Math.ceil((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diff > 1) return { number: diff, label: 'dana do polaska', isLive: false };
  if (diff === 1) return { number: 1, label: 'dan do polaska (Sutra!)', isLive: true };
  if (diff === 0) return { number: 0, label: 'Polazak je danas!', isLive: true };
  if (today <= end) return { number: 0, label: 'Putovanje je u toku', isLive: true };
  return { number: 0, label: 'Putovanje završeno', isLive: false };
}

export function TripDashboardOverview({
  data,
  currentUser,
  onCopyInviteCode,
  onSwitchTab,
}: TripDashboardOverviewProps) {
  const { trip, expenses, itinerary, packing, debts, userBalance, totalSpent } = data;
  const remainingBudget = trip.planned_budget - totalSpent;
  const budgetRatio =
    trip.planned_budget > 0
      ? Math.min(100, Math.round((totalSpent / trip.planned_budget) * 100))
      : 0;
  const isOverBudget = remainingBudget < 0;

  const readyPacking = packing.filter((p) => p.status === 'Spremno').length;
  const packingRatio = packing.length > 0 ? Math.round((readyPacking / packing.length) * 100) : 0;

  const visitedPlaces = itinerary.filter((i) => i.status === 'Posjećeno').length;
  const countdown = getDaysUntilDeparture(trip.start_date, trip.end_date);

  return (
    <div className="space-y-6">
      {/* Red 1: Veliko odbrojavanje + Preostali budžet */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Veliko odbrojavanje */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="relative overflow-hidden rounded-3xl border border-[#12C9B7]/30 bg-[#141136] p-6 text-white shadow-xl lg:col-span-5 sm:p-7"
        >
          <div
            className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#12C9B7]/25 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#12C9B7]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Odbrojavanje</span>
              </span>
              <span className="text-xs font-medium text-white/70">
                {trip.members.length} u ekipi
              </span>
            </div>

            <div className="my-6">
              {countdown.number > 0 ? (
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-6xl font-extrabold tracking-tight text-white sm:text-7xl">
                    <AnimatedNumber value={countdown.number} />
                  </span>
                  <span className="text-base font-semibold text-white/85">
                    {countdown.label}
                  </span>
                </div>
              ) : (
                <div className="font-display text-3xl font-extrabold text-[#12C9B7] sm:text-4xl">
                  {countdown.label}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/8 px-4 py-3 text-xs">
              <span className="text-white/75">Tvoj trenutni balans</span>
              <span
                className={`font-bold tabular-nums ${
                  userBalance >= 0 ? 'text-[#12C9B7]' : 'text-[#FF4D8D]'
                }`}
              >
                {userBalance >= 0
                  ? `+${formatKM(userBalance)} (potražuješ)`
                  : `${formatKM(userBalance)} (duguješ)`}
              </span>
            </div>
          </div>
        </motion.section>

        {/* Preostali budžet i progress bar */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05 }}
          className="rounded-3xl border border-[#141136]/10 bg-white p-6 shadow-sm lg:col-span-7 sm:p-7 dark:border-white/12 dark:bg-[#1C174A]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#12C9B7]/15 text-[#12C9B7]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#141136] dark:text-white">
                  Budžet putovanja
                </h2>
                <p className="text-xs text-[#141136]/60 dark:text-slate-300">
                  Praćenje zajedničke potrošnje u odnosu na plan
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                isOverBudget
                  ? 'bg-[#FF4D8D]/15 text-[#FF4D8D]'
                  : 'bg-[#12C9B7]/15 text-[#0b7e72] dark:text-[#6ef0e3]'
              }`}
            >
              {budgetRatio}% iskorišteno
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#F7F5FF] p-4 dark:bg-[#141136]/65">
              <div className="text-xs font-semibold text-[#141136]/60 dark:text-slate-400">
                Planirani budžet
              </div>
              <div className="font-display mt-1 text-xl font-extrabold text-[#141136] dark:text-white">
                <AnimatedNumber value={trip.planned_budget} decimals={2} suffix=" KM" />
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7F5FF] p-4 dark:bg-[#141136]/65">
              <div className="text-xs font-semibold text-[#141136]/60 dark:text-slate-400">
                Ukupno potrošeno
              </div>
              <div className="font-display mt-1 text-xl font-extrabold text-[#FF4D8D]">
                <AnimatedNumber value={totalSpent} decimals={2} suffix=" KM" />
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7F5FF] p-4 dark:bg-[#141136]/65">
              <div className="text-xs font-semibold text-[#141136]/60 dark:text-slate-400">
                {isOverBudget ? 'Prekoračeno za' : 'Preostali budžet'}
              </div>
              <div
                className={`font-display mt-1 text-xl font-extrabold ${
                  isOverBudget ? 'text-[#FF4D8D]' : 'text-[#12C9B7]'
                }`}
              >
                <AnimatedNumber value={Math.abs(remainingBudget)} decimals={2} suffix=" KM" />
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#141136]/8 dark:bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${budgetRatio}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  isOverBudget
                    ? 'bg-[#FF4D8D]'
                    : 'bg-gradient-to-r from-[#12C9B7] via-[#FF4D8D] to-[#FF9F43]'
                }`}
              />
            </div>
          </div>
        </motion.section>
      </div>

      {/* Red 2: Boarding Pass pozivni kod */}
      <BoardingPassCard trip={trip} onCopy={onCopyInviteCode} />

      {/* Red 3: Članovi ekipe + Brze kartice za ostale module */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Članovi ekipe */}
        <section className="rounded-3xl border border-[#141136]/10 bg-white p-6 shadow-sm lg:col-span-5 dark:border-white/12 dark:bg-[#1C174A]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#12C9B7]" aria-hidden="true" />
              <h2 className="font-display text-lg font-extrabold text-[#141136] dark:text-white">
                Članovi ekipe ({trip.members.length})
              </h2>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {trip.members.map((member) => {
              const isCreator = member.id === trip.created_by;
              const isMe = member.id === currentUser.id;
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-2xl border border-[#141136]/8 bg-[#F7F5FF]/60 px-3.5 py-2.5 dark:border-white/10 dark:bg-[#141136]/55"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {member.avatar_url ? (
                      <img
                        src={member.avatar_url}
                        alt={`${member.first_name} ${member.last_name}`}
                        className="h-9 w-9 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div
                        style={{ backgroundColor: member.avatar_color || '#12C9B7' }}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      >
                        {getInitials(member.first_name, member.last_name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#141136] dark:text-white">
                        {member.first_name} {member.last_name}{' '}
                        {isMe && (
                          <span className="text-xs font-semibold text-[#12C9B7]">(Ti)</span>
                        )}
                      </div>
                      <div className="truncate text-xs text-[#141136]/55 dark:text-slate-400">
                        {member.email}
                      </div>
                    </div>
                  </div>

                  {isCreator && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FF9F43]/15 px-2.5 py-1 text-[11px] font-bold text-[#c76a09] dark:text-[#FF9F43]">
                      <Crown className="h-3 w-3" aria-hidden="true" />
                      <span>Organizator</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Brzi pregledi modula */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          <button
            type="button"
            onClick={() => onSwitchTab('expenses')}
            className="group flex flex-col justify-between rounded-3xl border border-[#141136]/10 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-[#FF4D8D]/40 dark:border-white/12 dark:bg-[#1C174A] cursor-pointer"
          >
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF4D8D]/12 text-[#FF4D8D]">
                <Receipt className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="font-display mt-4 text-lg font-extrabold text-[#141136] dark:text-white">
                Troškovi i dugovi
              </h3>
              <p className="mt-1 text-xs text-[#141136]/65 dark:text-slate-300">
                {expenses.length} evidentiranih troškova ·{' '}
                {debts.length === 0 ? 'Sve poravnato' : `${debts.length} aktivna duga`}
              </p>
            </div>
            <div className="mt-5 flex items-center gap-1.5 text-xs font-bold text-[#FF4D8D]">
              <span>Otvori troškove</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('itinerary')}
            className="group flex flex-col justify-between rounded-3xl border border-[#141136]/10 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-[#FF9F43]/40 dark:border-white/12 dark:bg-[#1C174A] cursor-pointer"
          >
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF9F43]/15 text-[#d97706] dark:text-[#FF9F43]">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="font-display mt-4 text-lg font-extrabold text-[#141136] dark:text-white">
                Plan puta
              </h3>
              <p className="mt-1 text-xs text-[#141136]/65 dark:text-slate-300">
                {itinerary.length} aktivnosti · {visitedPlaces} posjećeno
              </p>
            </div>
            <div className="mt-5 flex items-center gap-1.5 text-xs font-bold text-[#d97706] dark:text-[#FF9F43]">
              <span>Pogledaj rutu</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('packing')}
            className="group flex flex-col justify-between rounded-3xl border border-[#141136]/10 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-[#12C9B7]/45 dark:border-white/12 dark:bg-[#1C174A] cursor-pointer"
          >
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#12C9B7]/15 text-[#12C9B7]">
                <Backpack className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="font-display mt-4 text-lg font-extrabold text-[#141136] dark:text-white">
                Oprema i zaduženja
              </h3>
              <p className="mt-1 text-xs text-[#141136]/65 dark:text-slate-300">
                {readyPacking} od {packing.length} spremno ({packingRatio}%)
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#12C9B7]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Provjeri spisak</span>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-1.5 text-xs font-bold text-[#0b7e72] dark:text-[#12C9B7]">
              <span>Uredi opremu</span>
              <MapPin
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </button>
        </section>
      </div>
    </div>
  );
}
