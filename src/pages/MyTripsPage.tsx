import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Compass,
  MapPin,
  Plane,
  Plus,
  Search,
  Stamp,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import '../styles/premium-app.css';
import { tripMateApi } from '../api/tripMateApi';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { JoinTripModal } from '../components/JoinTripModal';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { Navbar } from '../components/Navbar';
import { TravelPageBackdrop } from '../components/TravelPageBackdrop';
import { TripCard } from '../components/TripCard';
import { TripFormModal, type TripFormValues } from '../components/TripFormModal';
import type { ToastMessage, TripSummary, User } from '../types/models';
import { getDestinationGradient } from '../utils/destinationGradient';
import { formatDateRange, getCountdownLabel } from '../utils/formatters';

interface MyTripsPageProps {
  user: User;
  onLogout: () => void;
  onNotify: (type: ToastMessage['type'], text: string) => void;
}

type FilterTab = 'all' | 'upcoming' | 'past_or_active';

export function MyTripsPage({ user, onLogout, onNotify }: MyTripsPageProps) {
  const navigate = useNavigate();
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<TripSummary | null>(null);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [deletingTrip, setDeletingTrip] = useState<TripSummary | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nextImgFailed, setNextImgFailed] = useState(false);

  const loadTrips = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await tripMateApi.getMyTrips(user.id);
      setTrips(list);
    } catch {
      onNotify('error', 'Nije moguće učitati listu putovanja.');
    } finally {
      setIsLoading(false);
    }
  }, [user.id, onNotify]);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const filteredTrips = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return trips.filter((trip) => {
      const matchesQuery =
        !query ||
        trip.title.toLowerCase().includes(query) ||
        trip.destination.toLowerCase().includes(query) ||
        trip.invite_code.toLowerCase().includes(query);

      if (!matchesQuery) return false;

      if (filterTab === 'all') return true;
      const label = getCountdownLabel(trip.start_date, trip.end_date);
      const isActiveOrPast = label === 'U toku' || label === 'Završeno';
      return filterTab === 'upcoming' ? !isActiveOrPast : isActiveOrPast;
    });
  }, [trips, searchQuery, filterTab]);

  const stats = useMemo(() => {
    const totalBudget = trips.reduce((sum, t) => sum + t.planned_budget, 0);
    const uniqueMateIds = new Set<number>();
    trips.forEach((t) => t.members.forEach((m) => uniqueMateIds.add(m.id)));
    const nextTrip = [...trips]
      .filter((t) => getCountdownLabel(t.start_date, t.end_date) !== 'Završeno')
      .sort((a, b) => a.start_date.localeCompare(b.start_date))[0] ?? trips[0] ?? null;

    return {
      tripCount: trips.length,
      totalBudget,
      crewCount: Math.max(uniqueMateIds.size, trips.length > 0 ? 1 : 0),
      nextTrip,
      nextCountdown: nextTrip
        ? getCountdownLabel(nextTrip.start_date, nextTrip.end_date)
        : 'Nema planiranih',
      nextTitle: nextTrip ? nextTrip.title : 'Dodaj novo putovanje',
    };
  }, [trips]);

  useEffect(() => {
    setNextImgFailed(false);
  }, [stats.nextTrip?.id, stats.nextTrip?.cover_image]);

  const handleOpenCreate = () => {
    setEditingTrip(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (trip: TripSummary) => {
    setEditingTrip(trip);
    setIsFormOpen(true);
  };

  const handleSubmitForm = async (values: TripFormValues) => {
    setIsSubmitting(true);
    try {
      if (editingTrip) {
        await tripMateApi.updateTrip(editingTrip.id, values);
        onNotify('success', `Putovanje "${values.title}" je ažurirano.`);
      } else {
        const created = await tripMateApi.createTrip(user.id, values);
        onNotify(
          'success',
          `Putovanje "${created.title}" je kreirano! Kod: ${created.invite_code}`,
        );
      }
      setIsFormOpen(false);
      setEditingTrip(null);
      await loadTrips();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinSubmit = async (inviteCode: string) => {
    setIsSubmitting(true);
    try {
      const joined = await tripMateApi.joinTripByCode(user.id, inviteCode);
      setIsJoinOpen(false);
      onNotify('success', `Pridružili ste se putovanju "${joined.title}"!`);
      await loadTrips();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTrip) return;
    setIsSubmitting(true);
    try {
      await tripMateApi.deleteTrip(deletingTrip.id);
      onNotify('info', `Putovanje "${deletingTrip.title}" je obrisano.`);
      setDeletingTrip(null);
      await loadTrips();
    } catch {
      onNotify('error', 'Brisanje putovanja nije uspjelo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      onNotify('success', `Pozivni kod ${code} je kopiran u međuspremnik!`);
    } catch {
      onNotify('info', `Pozivni kod: ${code}`);
    }
  };

  const nextTrip = stats.nextTrip;

  return (
    <div className="tm-login-matched relative min-h-screen pb-24 text-[#102A43] md:pb-14 dark:text-[#FFF6E9]">
      <TravelPageBackdrop />
      <Navbar user={user} onNavigateHome={() => navigate('/')} onLogout={onLogout} />

      <main className="relative z-10 mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        {/* Gornja Boarding-Pass kartica: svijetla i osunčana na svijetloj temi, tamna na tamnoj temi */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-3xl border border-[#102A43]/14 bg-gradient-to-br from-white via-[#FFFDF9] to-[#F2FCFB] text-[#102A43] shadow-[0_24px_54px_-16px_rgba(16,42,67,0.2)] backdrop-blur-md dark:border-[#0FA3A3]/25 dark:from-[#0D2338] dark:via-[#0A1B2C] dark:to-[#06121F] dark:text-[#FFF6E9] dark:shadow-[0_28px_64px_-16px_rgba(2,8,16,0.85)]"
        >
          {/* Diskretni ambijentalni sjaj u bojama aplikacije */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-[#0FA3A3]/14 blur-3xl dark:bg-[#0FA3A3]/24"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-[#FFC145]/18 blur-3xl dark:bg-[#FF6B57]/14"
          />

          {/* Gornja boarding-pass traka */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#102A43]/10 bg-gradient-to-r from-[#E6F8F7] via-[#FFF6E5] to-[#FFEBE5] px-6 py-3.5 sm:px-8 dark:border-[#FFF6E9]/12 dark:from-[#061320] dark:via-[#08192A] dark:to-[#061320]">
            <div className="flex items-center gap-2.5">
              <Plane className="h-4 w-4 text-[#E04F3D] dark:text-[#FFC145]" aria-hidden="true" />
              <span className="font-mono-code text-xs font-bold tracking-widest uppercase">
                TRIPMATE AIR · MOJA PUTOVANJA
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1.5 text-xs font-semibold text-[#102A43]/70 sm:inline-flex dark:text-[#FFF6E9]/75">
                <MapPin className="h-3.5 w-3.5 text-[#0FA3A3]" aria-hidden="true" />
                <span>Razglednice, rute i troškovi ekipe</span>
              </span>
              <span className="font-mono-code rounded-md bg-[#102A43] px-2.5 py-0.5 text-[11px] font-bold text-[#FFF6E9] dark:bg-[#0FA3A3] dark:text-[#102A43]">
                EKIPA PASS
              </span>
            </div>
          </div>

          {/* Glavni dvodijelni sadržaj gornje kartice */}
          <div className="relative z-10 grid grid-cols-1 items-center gap-7 px-6 py-7 sm:px-8 sm:py-8 lg:grid-cols-12 lg:gap-10 lg:px-10">
            {/* Lijeva strana: Pozdrav i akcije */}
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl leading-[1.06] font-extrabold tracking-tight text-balance text-[#102A43] sm:text-4xl lg:text-5xl dark:text-[#FFF6E9]">
                Spremi kofere,{' '}
                <span className="text-[#0B8585] dark:text-[#FFC145]">{user.first_name}!</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#102A43]/75 sm:text-base dark:text-[#FFF6E9]/85">
                {nextTrip
                  ? `Sljedeća destinacija na radaru je ${nextTrip.destination} (${stats.nextCountdown.toLowerCase()}). Okupi ekipu, podijeli troškove u KM i spakuj opremu na vrijeme.`
                  : 'Kreiraj svoju prvu destinaciju ili unesi pozivni kod ekipe da odmah započneš planiranje.'}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="bg-sun-coral-gradient inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold whitespace-nowrap text-[#102A43] shadow-[0_12px_26px_-6px_rgba(255,107,87,0.55)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Novo putovanje</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsJoinOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#102A43]/18 bg-white/90 px-4 py-3 text-sm font-bold whitespace-nowrap text-[#102A43] backdrop-blur-md transition-colors hover:border-[#0FA3A3] hover:bg-[#0FA3A3]/10 dark:border-[#FFF6E9]/22 dark:bg-[#FFF6E9]/8 dark:text-[#FFF6E9] dark:hover:border-[#0FA3A3] dark:hover:bg-[#0FA3A3]/18"
                >
                  <Ticket className="h-4 w-4 text-[#0FA3A3]" aria-hidden="true" />
                  <span>Pridruži se kodom</span>
                </button>
              </div>
            </div>

            {/* Desna strana: Sljedeće putovanje kao mala taktilna razglednica */}
            <div className="lg:col-span-5">
              {nextTrip ? (
                <button
                  type="button"
                  onClick={() => navigate(`/trips/${nextTrip.id}`)}
                  className="group w-full cursor-pointer rounded-2xl border border-[#102A43]/14 bg-white p-3 text-left text-[#102A43] shadow-[0_18px_36px_-14px_rgba(16,42,67,0.18)] transition-all duration-200 hover:-translate-y-1 hover:border-[#0FA3A3] dark:border-[#FFF6E9]/16 dark:bg-[#13304C] dark:text-[#FFF6E9] dark:shadow-[0_20px_42px_-14px_rgba(4,12,24,0.7)]"
                >
                  <div className="relative h-32 w-full overflow-hidden rounded-xl bg-[#102A43] sm:h-36">
                    {nextTrip.cover_image && !nextImgFailed ? (
                      <img
                        src={nextTrip.cover_image}
                        alt={nextTrip.destination}
                        referrerPolicy="no-referrer"
                        onError={() => setNextImgFailed(true)}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        style={{
                          background: getDestinationGradient(nextTrip.destination || nextTrip.title),
                        }}
                        className="h-full w-full"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(16,42,67,0.18) 0%, rgba(16,42,67,0) 45%, rgba(16,42,67,0.72) 100%)',
                      }}
                    />

                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0FA3A3] px-2.5 py-1 text-[11px] font-extrabold text-[#102A43]">
                      <Stamp className="h-3 w-3" aria-hidden="true" />
                      <span>{stats.nextCountdown}</span>
                    </span>

                    <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2 text-xs font-bold text-[#FFF6E9]">
                      <span className="inline-flex min-w-0 items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FFC145]" aria-hidden="true" />
                        <span className="truncate">{nextTrip.destination}</span>
                      </span>
                      <span className="font-mono-code shrink-0 rounded bg-[#102A43]/75 px-2 py-0.5 text-[10px]">
                        {nextTrip.invite_code}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 px-1 pb-0.5">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold tracking-wider text-[#102A43]/55 uppercase dark:text-[#FFF6E9]/60">
                        Sljedeći polazak
                      </div>
                      <div className="font-display truncate text-base font-extrabold text-[#102A43] group-hover:text-[#0B8585] dark:text-[#FFF6E9] dark:group-hover:text-[#0FA3A3]">
                        {nextTrip.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#102A43]/65 dark:text-[#FFF6E9]/70">
                        <CalendarDays className="h-3 w-3 text-[#0FA3A3]" aria-hidden="true" />
                        <span>{formatDateRange(nextTrip.start_date, nextTrip.end_date)}</span>
                      </div>
                    </div>

                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#102A43] text-[#FFF6E9] transition-colors group-hover:bg-[#0FA3A3] group-hover:text-[#102A43] dark:bg-[#0B1E30] dark:text-[#FFF6E9]">
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </button>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#102A43]/20 bg-white/75 p-6 text-center text-[#102A43] dark:border-[#FFF6E9]/25 dark:bg-[#0B1E30]/55 dark:text-[#FFF6E9]">
                  <Compass className="mx-auto h-8 w-8 text-[#E04F3D] dark:text-[#FFC145]" aria-hidden="true" />
                  <p className="font-display mt-2 text-base font-extrabold">
                    Nema aktivnih putovanja
                  </p>
                  <p className="mt-1 text-xs text-[#102A43]/65 dark:text-[#FFF6E9]/70">
                    Dodaj novu destinaciju i odmah pozovi ekipu.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Perforirana linija odvojka */}
          <div className="relative z-10 border-t-2 border-dashed border-[#102A43]/15 dark:border-[#FFF6E9]/18" />

          {/* Odvojak boarding passa sa 3 ključne statistike */}
          <div className="relative z-10 grid grid-cols-1 divide-y divide-[#102A43]/10 bg-[#FFF8EE]/85 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-[#FFF6E9]/12 dark:bg-[#05101B]/80">
            <div className="px-6 py-4 sm:px-8 lg:px-10">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#102A43]/65 uppercase dark:text-[#FFF6E9]/65">
                <Compass className="h-3.5 w-3.5 text-[#E08A00] dark:text-[#FFC145]" aria-hidden="true" />
                <span>Aktivna putovanja</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-3">
                <span className="font-display text-2xl font-extrabold text-[#102A43] tabular-nums dark:text-[#FFF6E9]">
                  <AnimatedNumber value={stats.tripCount} />
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#102A43]/75 tabular-nums dark:text-[#FFF6E9]/75">
                  <Users className="h-3.5 w-3.5 text-[#0FA3A3]" aria-hidden="true" />
                  {stats.crewCount} članova ekipe
                </span>
              </div>
            </div>

            <div className="px-6 py-4 sm:px-8">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#102A43]/65 uppercase dark:text-[#FFF6E9]/65">
                <Plane className="h-3.5 w-3.5 text-[#0FA3A3]" aria-hidden="true" />
                <span>Sljedeći polazak</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-extrabold text-[#0B8585] tabular-nums dark:text-[#0FA3A3]">
                  {stats.nextCountdown}
                </span>
                <span className="truncate text-xs font-semibold text-[#102A43]/75 dark:text-[#FFF6E9]/80">
                  {stats.nextTitle}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 px-6 py-4 sm:px-8 lg:px-10">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#102A43]/65 uppercase dark:text-[#FFF6E9]/65">
                  <Wallet className="h-3.5 w-3.5 text-[#FF6B57]" aria-hidden="true" />
                  <span>Ukupni planirani budžet</span>
                </div>
                <div className="font-display mt-1.5 text-2xl font-extrabold text-[#102A43] tabular-nums dark:text-[#FFF6E9]">
                  <AnimatedNumber value={stats.totalBudget} decimals={2} suffix=" KM" />
                </div>
              </div>

              <div aria-hidden="true" className="hidden h-7 items-end gap-[2px] opacity-45 lg:flex dark:opacity-55">
                {[18, 26, 14, 24, 16, 26, 12, 22, 26, 15, 22, 18].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}px` }}
                    className="w-[2px] rounded-full bg-[#102A43] dark:bg-[#FFF6E9]"
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Traka za filtere i pretragu */}
        <section className="mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-2xl border border-[#102A43]/15 bg-white/85 p-1 shadow-xs dark:border-[#FFF6E9]/15 dark:bg-[#102A43]">
              {[
                { id: 'all' as const, label: 'Sva putovanja' },
                { id: 'upcoming' as const, label: 'Nadolazeća' },
                { id: 'past_or_active' as const, label: 'U toku / Završena' },
              ].map((tab) => {
                const active = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all sm:text-sm ${
                      active
                        ? 'bg-[#102A43] text-[#FFF6E9] shadow-xs dark:bg-[#0FA3A3] dark:text-[#102A43]'
                        : 'text-[#102A43]/70 hover:text-[#102A43] dark:text-[#FFF6E9]/70 dark:hover:text-[#FFF6E9]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {!isLoading && (
              <span className="text-xs font-bold text-[#102A43]/60 tabular-nums dark:text-[#FFF6E9]/65">
                {filteredTrips.length} razglednica
              </span>
            )}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#102A43]/45 dark:text-[#FFF6E9]/50"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pretraži destinaciju ili kod..."
              className="w-full rounded-xl border border-[#102A43]/18 bg-white py-2.5 pr-4 pl-10 text-sm font-medium text-[#102A43] placeholder-[#102A43]/40 transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/18 dark:bg-[#102A43] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/40"
            />
          </div>
        </section>

        {/* Mreža razglednica putovanja */}
        <section className="mt-6">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-[396px] animate-pulse rounded-3xl border border-[#102A43]/12 bg-white/80 dark:border-[#FFF6E9]/12 dark:bg-[#102A43]/80"
                />
              ))}
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-[#102A43]/20 bg-[#FFFDF9] p-10 text-center dark:border-[#FFF6E9]/20 dark:bg-[#102A43]">
              <div className="bg-sun-coral-gradient mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl text-[#102A43] shadow-lg">
                <Stamp className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-4 text-2xl font-extrabold text-[#102A43] dark:text-[#FFF6E9]">
                {searchQuery || filterTab !== 'all'
                  ? 'Nema putovanja za odabrani filter'
                  : 'Još nemaš dodanih putovanja'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#102A43]/70 dark:text-[#FFF6E9]/75">
                {searchQuery
                  ? `Nismo pronašli putovanje za "${searchQuery}". Pokušaj s drugim pojmom ili očisti filter.`
                  : filterTab !== 'all'
                    ? 'Promijeni filter na "Sva putovanja" ili kreiraj novu destinaciju.'
                    : 'Kreiraj novo putovanje za svoju ekipu ili unesi pozivni kod koji si već dobio.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {searchQuery || filterTab !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilterTab('all');
                    }}
                    className="cursor-pointer rounded-xl border border-[#102A43]/18 bg-white px-4 py-2.5 text-sm font-bold text-[#102A43] transition-colors hover:border-[#0FA3A3] dark:border-[#FFF6E9]/18 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                  >
                    Prikaži sva putovanja
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsJoinOpen(true)}
                      className="cursor-pointer rounded-xl border border-[#102A43]/18 bg-white px-4 py-2.5 text-sm font-bold text-[#102A43] transition-colors hover:border-[#0FA3A3] dark:border-[#FFF6E9]/18 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                    >
                      Pridruži se kodom
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenCreate}
                      className="bg-sun-coral-gradient cursor-pointer rounded-xl px-5 py-2.5 text-sm font-extrabold text-[#102A43] shadow-[0_12px_26px_-6px_rgba(255,107,87,0.65)]"
                    >
                      Kreiraj prvo putovanje
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredTrips.map((trip, index) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  index={index}
                  onOpen={(tripId) => navigate(`/trips/${tripId}`)}
                  onEdit={handleOpenEdit}
                  onDelete={setDeletingTrip}
                  onCopyCode={handleCopyInviteCode}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <MobileBottomNav
        onOpenCreate={handleOpenCreate}
        onOpenJoin={() => setIsJoinOpen(true)}
      />

      <TripFormModal
        open={isFormOpen}
        editingTrip={editingTrip}
        isSubmitting={isSubmitting}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTrip(null);
        }}
        onSubmit={handleSubmitForm}
      />

      <JoinTripModal
        open={isJoinOpen}
        isSubmitting={isSubmitting}
        onClose={() => setIsJoinOpen(false)}
        onSubmit={handleJoinSubmit}
      />

      <ConfirmDeleteModal
        open={Boolean(deletingTrip)}
        title="Obriši putovanje?"
        description={
          deletingTrip
            ? `Da li si siguran/na da želiš trajno obrisati "${deletingTrip.title}" (${deletingTrip.destination}) zajedno sa svim troškovima i planom puta?`
            : ''
        }
        confirmLabel="Da, obriši"
        isSubmitting={isSubmitting}
        onCancel={() => setDeletingTrip(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
