import { motion } from 'framer-motion';
import {
  ArrowRight,
  Backpack,
  CalendarDays,
  Check,
  Compass,
  Copy,
  ExternalLink,
  MapPin,
  Pencil,
  Stamp,
  Trash2,
} from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import type { TripSummary } from '../types/models';
import { getDestinationGradient } from '../utils/destinationGradient';
import { formatDateRange, formatKM, getCountdownLabel } from '../utils/formatters';
import { AvatarStack } from './AvatarStack';

interface TripCardProps {
  trip: TripSummary;
  index: number;
  onOpen: (tripId: number) => void;
  onEdit: (trip: TripSummary) => void;
  onDelete: (trip: TripSummary) => void;
  onCopyCode: (code: string) => void;
}

export function TripCard({
  trip,
  index,
  onOpen,
  onEdit,
  onDelete,
  onCopyCode,
}: TripCardProps) {
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const countdown = getCountdownLabel(trip.start_date, trip.end_date);
  const hasPhoto = Boolean(trip.cover_image) && !imgFailed;
  const fallbackGradient = getDestinationGradient(trip.destination || trip.title);

  const budgetPercent =
    trip.planned_budget > 0
      ? Math.min(100, Math.round((trip.total_spent / trip.planned_budget) * 100))
      : 0;
  const isOverBudget = trip.planned_budget > 0 && trip.total_spent > trip.planned_budget;
  const isNearBudget = !isOverBudget && budgetPercent >= 75;

  const isActiveOrSoon =
    countdown === 'U toku' || countdown === 'Polazak danas' || countdown === 'Sutra polazak';

  const handleActionClick = (e: MouseEvent, fn: () => void) => {
    e.stopPropagation();
    fn();
  };

  const handleCopy = (e: MouseEvent) => {
    e.stopPropagation();
    onCopyCode(trip.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.05, 0.2), ease: [0.16, 1, 0.3, 1] }}
      onClick={() => onOpen(trip.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(trip.id);
        }
      }}
      className="tm-postcard-shadow group relative flex cursor-pointer flex-col rounded-3xl border border-[#102A43]/15 bg-[#FFFDF9] p-3 text-[#102A43] transition-all duration-200 hover:-translate-y-1.5 hover:border-[#0FA3A3]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0FA3A3] dark:border-[#FFF6E9]/14 dark:bg-[#102A43] dark:text-[#FFF6E9] dark:hover:border-[#0FA3A3]/65"
    >
      {/* Uokvirena fotografija razglednice prirodnih boja */}
      <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-[#102A43]">
        {hasPhoto ? (
          <img
            src={trip.cover_image}
            alt={trip.destination}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div
            style={{ background: fallbackGradient }}
            className="relative flex h-full w-full items-center justify-center overflow-hidden"
          >
            <Compass
              className="h-24 w-24 text-[#FFF6E9]/15 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110"
              aria-hidden="true"
            />
          </div>
        )}

        {/* Mjeren zaštitni sloj za čitljivost teksta */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,42,67,0.34) 0%, rgba(16,42,67,0.04) 42%, rgba(16,42,67,0.84) 100%)',
          }}
        />

        {/* Gornji rub razglednice: Poštanska markica odbrojavanja + Uredi / Obriši */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap backdrop-blur-md ${
              isActiveOrSoon
                ? 'bg-[#0FA3A3] text-[#102A43]'
                : countdown === 'Završeno'
                  ? 'border border-dashed border-[#FFF6E9]/35 bg-[#102A43]/65 text-[#FFF6E9]/85'
                  : 'border border-dashed border-[#FFC145]/60 bg-[#102A43]/75 text-[#FFF6E9]'
            }`}
          >
            <Stamp
              className={`h-3 w-3 shrink-0 ${
                isActiveOrSoon
                  ? 'text-[#102A43]'
                  : countdown === 'Završeno'
                    ? 'text-[#FFF6E9]/70'
                    : 'text-[#FFC145]'
              }`}
              aria-hidden="true"
            />
            <span>{countdown}</span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onEdit(trip))}
              aria-label={`Uredi putovanje ${trip.title}`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#FFF6E9]/20 bg-[#102A43]/65 text-[#FFF6E9] backdrop-blur-md transition-colors hover:border-[#0FA3A3] hover:bg-[#0FA3A3] hover:text-[#102A43]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onDelete(trip))}
              aria-label={`Obriši putovanje ${trip.title}`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#FFF6E9]/20 bg-[#102A43]/65 text-[#FFF6E9] backdrop-blur-md transition-colors hover:border-[#FF6B57] hover:bg-[#FF6B57] hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Donji dio fotografije: Destinacija, Wikimedia podaci i pozivni kod */}
        <div className="absolute right-3 bottom-2.5 left-3 flex items-end justify-between gap-2 text-[#FFF6E9]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFF6E9]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FFC145]" aria-hidden="true" />
              <span className="truncate">{trip.destination}</span>
            </div>
            {hasPhoto && (trip.cover_author || trip.cover_license || trip.cover_source_url) && (
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-[#FFF6E9]/80">
                {trip.cover_author && <span className="truncate">Autor: {trip.cover_author}</span>}
                {trip.cover_license && <span className="shrink-0">· {trip.cover_license}</span>}
                {trip.cover_source_url && (
                  <a
                    href={trip.cover_source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#0FA3A3] hover:underline"
                  >
                    <span>Izvor</span>
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            title="Kopiraj pozivni kod"
            className="font-mono-code inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FFF6E9]/25 bg-[#102A43]/75 px-2.5 py-1 text-[11px] font-bold tracking-wider whitespace-nowrap text-[#FFF6E9] backdrop-blur-md transition-colors hover:border-[#FFF6E9] hover:bg-[#FFF6E9] hover:text-[#102A43]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#0FA3A3]" aria-hidden="true" />
                <span>Kopirano</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 opacity-80" aria-hidden="true" />
                <span>{trip.invite_code}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Donji tekstualni dio razglednice */}
      <div className="flex flex-1 flex-col justify-between px-2 pt-4 pb-1.5">
        <div>
          <h3 className="font-display text-xl font-extrabold tracking-tight text-[#102A43] transition-colors group-hover:text-[#0FA3A3] dark:text-[#FFF6E9] dark:group-hover:text-[#FFC145]">
            {trip.title}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#102A43]/65 dark:text-[#FFF6E9]/70">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#0FA3A3]" aria-hidden="true" />
              <span>{formatDateRange(trip.start_date, trip.end_date)}</span>
            </span>
            <span aria-hidden="true" className="text-[#102A43]/30 dark:text-[#FFF6E9]/30">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Backpack className="h-3.5 w-3.5 text-[#FF6B57]" aria-hidden="true" />
              <span>
                {trip.packing_ready}/{trip.packing_total} opreme
              </span>
            </span>
          </div>

          <div className="mt-3.5">
            <AvatarStack members={trip.members} maxVisible={4} size="sm" />
          </div>
        </div>

        {/* Perforirani odvojak budžeta */}
        <div className="mt-4 border-t-2 border-dashed border-[#102A43]/14 pt-3.5 dark:border-[#FFF6E9]/14">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold tracking-wider text-[#102A43]/60 uppercase dark:text-[#FFF6E9]/65">
              Budžet
            </span>
            <span className="font-bold text-[#102A43] tabular-nums dark:text-[#FFF6E9]">
              {formatKM(trip.total_spent)}{' '}
              <span className="font-medium text-[#102A43]/50 dark:text-[#FFF6E9]/50">
                / {formatKM(trip.planned_budget)}
              </span>
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#102A43]/10 dark:bg-[#0B1E30]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${budgetPercent}%` }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={`h-full rounded-full ${
                isOverBudget
                  ? 'bg-[#FF6B57]'
                  : isNearBudget
                    ? 'bg-sun-coral-gradient'
                    : 'bg-[#0FA3A3]'
              }`}
            />
          </div>

          <div className="mt-3.5 flex items-center justify-between text-xs font-extrabold text-[#0FA3A3] dark:text-[#FFC145]">
            <span>Otvori putovanje</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </motion.article>
  );
}
