import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Backpack,
  CalendarDays,
  Compass,
  ExternalLink,
  LayoutDashboard,
  MapPin,
  Receipt,
} from 'lucide-react';
import { tripMateApi } from '../api/tripMateApi';
import { ExpenseSection } from '../components/ExpenseSection';
import { ItinerarySection } from '../components/ItinerarySection';
import { MapRouteBackdrop } from '../components/MapRouteBackdrop';
import { Navbar } from '../components/Navbar';
import { PackingSection } from '../components/PackingSection';
import { TripDashboardOverview } from '../components/TripDashboardOverview';
import type { ToastMessage, TripDashboardData, User } from '../types/models';
import { getDestinationGradient } from '../utils/destinationGradient';
import { formatDateRange, getCountdownLabel } from '../utils/formatters';

interface TripWorkspacePageProps {
  user: User;
  onLogout: () => void;
  onNotify: (type: ToastMessage['type'], text: string) => void;
}

type WorkspaceTab = 'overview' | 'expenses' | 'itinerary' | 'packing';

const TABS: { id: WorkspaceTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard', shortLabel: 'Pregled', icon: LayoutDashboard },
  { id: 'expenses', label: 'Troškovi', shortLabel: 'Troškovi', icon: Receipt },
  { id: 'itinerary', label: 'Plan puta', shortLabel: 'Plan', icon: CalendarDays },
  { id: 'packing', label: 'Oprema i zaduženja', shortLabel: 'Oprema', icon: Backpack },
];

export function TripWorkspacePage({ user, onLogout, onNotify }: TripWorkspacePageProps) {
  const { tripId } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [data, setData] = useState<TripDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const numericTripId = Number(tripId);

  const loadDashboard = useCallback(async () => {
    if (!Number.isFinite(numericTripId)) {
      setError('Nevažeći ID putovanja.');
      setIsLoading(false);
      return;
    }
    try {
      const result = await tripMateApi.getTripDashboard(numericTripId, user.id);
      setData(result);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Putovanje nije pronađeno.');
    } finally {
      setIsLoading(false);
    }
  }, [numericTripId, user.id]);

  useEffect(() => {
    setIsLoading(true);
    loadDashboard();
  }, [loadDashboard]);

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      onNotify('success', `Pozivni kod ${code} je kopiran! Pošalji ga ekipi.`);
    } catch {
      onNotify('info', `Pozivni kod: ${code}`);
    }
  };

  const hasPhoto = Boolean(data?.trip.cover_image);
  const headerGradient = getDestinationGradient(
    data?.trip.destination || data?.trip.title || 'TripMate',
  );

  return (
    <div className="relative min-h-screen bg-[#F7F5FF] pb-24 text-[#141136] md:pb-12 dark:bg-[#141136] dark:text-white">
      <MapRouteBackdrop />
      <Navbar user={user} onNavigateHome={() => navigate('/')} onLogout={onLogout} />

      <main className="relative z-10 mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 rounded-xl border border-[#141136]/12 bg-white px-3.5 py-2 text-xs font-bold text-[#141136] transition-colors hover:border-[#12C9B7] hover:text-[#0b7e72] dark:border-white/15 dark:bg-[#1C174A] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Nazad na Moja putovanja</span>
        </button>

        {isLoading ? (
          <div className="mt-5 space-y-6">
            <div className="h-56 animate-pulse rounded-3xl bg-white/80 dark:bg-[#1C174A]/80" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="h-64 animate-pulse rounded-3xl bg-white/80 dark:bg-[#1C174A]/80" />
              <div className="h-64 animate-pulse rounded-3xl bg-white/80 dark:bg-[#1C174A]/80" />
            </div>
          </div>
        ) : error || !data ? (
          <div className="mt-6 rounded-3xl border border-[#FF4D8D]/30 bg-white p-10 text-center dark:bg-[#1C174A]">
            <h1 className="font-display text-2xl font-extrabold text-[#FF4D8D]">
              Putovanje nije pronađeno
            </h1>
            <p className="mt-2 text-sm text-[#141136]/65 dark:text-slate-300">
              {error || 'Traženo putovanje ne postoji ili je obrisano.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="bg-sunset-gradient mt-5 rounded-xl px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Povratak na putovanja
            </button>
          </div>
        ) : (
          <>
            {/* Veliko zaglavlje putovanja sa izabranom slikom ili gradientom */}
            <section className="relative mt-5 overflow-hidden rounded-3xl text-white shadow-[0_24px_60px_-18px_rgba(20,17,54,0.45)]">
              {hasPhoto ? (
                <img
                  src={data.trip.cover_image}
                  alt={data.trip.destination}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div
                  style={{ background: headerGradient }}
                  className="absolute inset-0 flex items-center justify-end pr-12"
                >
                  <Compass className="h-48 w-48 text-white/10" aria-hidden="true" />
                </div>
              )}

              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(110deg, rgba(20,17,54,0.92) 0%, rgba(20,17,54,0.72) 55%, rgba(20,17,54,0.52) 100%)',
                }}
              />

              <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:p-10">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#12C9B7] px-3.5 py-1 text-xs font-extrabold text-[#141136]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#141136]" />
                    {getCountdownLabel(data.trip.start_date, data.trip.end_date)}
                  </span>

                  <h1 className="font-display mt-3.5 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                    {data.trip.title}
                  </h1>

                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-white/90">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#FF9F43]" aria-hidden="true" />
                      {data.trip.destination}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-[#12C9B7]" aria-hidden="true" />
                      {formatDateRange(data.trip.start_date, data.trip.end_date)}
                    </span>
                  </div>
                </div>

                {hasPhoto &&
                  (data.trip.cover_author ||
                    data.trip.cover_license ||
                    data.trip.cover_source_url) && (
                    <div className="self-start rounded-2xl border border-white/20 bg-[#141136]/65 px-3.5 py-2 text-xs text-white/90 backdrop-blur-md lg:self-end">
                      {data.trip.cover_author && (
                        <div className="font-semibold">Autor: {data.trip.cover_author}</div>
                      )}
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-white/80">
                        {data.trip.cover_license && <span>Licenca: {data.trip.cover_license}</span>}
                        {data.trip.cover_source_url && (
                          <a
                            href={data.trip.cover_source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#12C9B7] hover:underline"
                          >
                            <span>Izvor</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
              </div>
            </section>

            {/* Navigacija tabova za desktop */}
            <div className="mt-6 hidden md:flex items-center gap-2 rounded-2xl border border-[#141136]/10 bg-white p-1.5 shadow-2xs dark:border-white/12 dark:bg-[#1C174A]">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'text-[#141136]/70 hover:text-[#141136] dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="workspace-active-tab"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="bg-sunset-gradient absolute inset-0 rounded-xl shadow-md"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Aktivni ekran */}
            <div className="mt-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  {activeTab === 'overview' && (
                    <TripDashboardOverview
                      data={data}
                      currentUser={user}
                      onCopyInviteCode={handleCopyInviteCode}
                      onSwitchTab={setActiveTab}
                    />
                  )}
                  {activeTab === 'expenses' && (
                    <ExpenseSection
                      tripId={data.trip.id}
                      members={data.trip.members}
                      expenses={data.expenses}
                      debts={data.debts}
                      settlementsPending={data.settlementsPending}
                      currentUser={user}
                      onRefresh={loadDashboard}
                      onNotify={onNotify}
                    />
                  )}
                  {activeTab === 'itinerary' && (
                    <ItinerarySection
                      tripId={data.trip.id}
                      items={data.itinerary}
                      onRefresh={loadDashboard}
                      onNotify={onNotify}
                    />
                  )}
                  {activeTab === 'packing' && (
                    <PackingSection
                      tripId={data.trip.id}
                      members={data.trip.members}
                      tasks={data.packing}
                      onRefresh={loadDashboard}
                      onNotify={onNotify}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </>
        )}
      </main>

      {/* Donja navigacija za tabove putovanja na mobitelu */}
      <nav
        aria-label="Navigacija putovanja"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#141136]/10 bg-white/94 px-2 py-2 backdrop-blur-xl md:hidden dark:border-white/12 dark:bg-[#141136]/95"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#FF4D8D]'
                    : 'text-[#141136]/65 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
