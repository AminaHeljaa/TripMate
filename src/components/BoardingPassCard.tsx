import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Copy, Plane, Scissors, Users } from 'lucide-react';
import type { Trip } from '../types/models';
import { formatDateRange } from '../utils/formatters';

interface BoardingPassCardProps {
  trip: Trip;
  onCopy: (code: string) => void;
}

export function BoardingPassCard({ trip, onCopy }: BoardingPassCardProps) {
  const prefersReduced = useReducedMotion();
  const [isTorn, setIsTorn] = useState(false);

  const handleCopyTicket = () => {
    onCopy(trip.invite_code);
    setIsTorn(true);
    window.setTimeout(() => {
      setIsTorn(false);
    }, 2400);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#141136]/12 bg-white shadow-[0_14px_34px_-12px_rgba(20,17,54,0.16)] dark:border-white/15 dark:bg-[#1C174A]">
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Glavni dio avionske karte */}
        <div className="relative p-5 sm:p-6 md:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-widest text-[#FF4D8D] uppercase">
              <Plane className="h-4 w-4" aria-hidden="true" />
              <span>TripMate Boarding Pass</span>
            </div>
            <span className="rounded-full bg-[#12C9B7]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#0b7e72] dark:text-[#6ef0e3]">
              Ekipa · {trip.members.length}{' '}
              {trip.members.length === 1 ? 'putnik' : 'putnika'}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 sm:gap-6">
            <div>
              <div className="text-[11px] font-semibold text-[#141136]/55 uppercase dark:text-slate-400">
                Putovanje
              </div>
              <div className="font-display mt-0.5 text-xl font-extrabold text-[#141136] dark:text-white">
                {trip.title}
              </div>
            </div>

            <div className="hidden h-8 w-px bg-[#141136]/10 sm:block dark:bg-white/12" />

            <div>
              <div className="text-[11px] font-semibold text-[#141136]/55 uppercase dark:text-slate-400">
                Destinacija
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#141136] dark:text-slate-100">
                {trip.destination}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#141136]/70 dark:text-slate-300">
            <span>Termin: {formatDateRange(trip.start_date, trip.end_date)}</span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-[#12C9B7]" aria-hidden="true" />
              Podijeli kod s prijateljima da se pridruže
            </span>
          </div>
        </div>

        {/* Perforacija i otkidajući kupon za pozivni kod */}
        <div className="relative border-t-2 border-dashed border-[#141136]/15 md:col-span-4 md:border-t-0 md:border-l-2 dark:border-white/20">
          {/* Izrezi na perforaciji */}
          <span
            aria-hidden="true"
            className="absolute -top-2.5 left-4 h-5 w-5 rounded-full bg-[#F7F5FF] md:-top-2.5 md:-left-2.5 dark:bg-[#141136]"
          />
          <span
            aria-hidden="true"
            className="absolute -top-2.5 right-4 h-5 w-5 rounded-full bg-[#F7F5FF] md:top-auto md:-bottom-2.5 md:right-auto md:-left-2.5 dark:bg-[#141136]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -left-3 hidden -translate-y-1/2 rounded-full bg-[#F7F5FF] p-1 text-[#FF4D8D] md:inline-flex dark:bg-[#141136]"
          >
            <Scissors className="h-3.5 w-3.5" />
          </span>

          <motion.div
            animate={
              isTorn && !prefersReduced
                ? {
                    x: [0, 14, 10],
                    y: [0, 10, 8],
                    rotate: [0, 7, 5],
                    opacity: [1, 0.88, 0.92],
                  }
                : { x: 0, y: 0, rotate: 0, opacity: 1 }
            }
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="flex h-full flex-col justify-between bg-[#141136]/[0.03] p-5 dark:bg-white/[0.04]"
          >
            <div>
              <div className="text-[11px] font-bold tracking-wider text-[#141136]/55 uppercase dark:text-slate-400">
                Pozivni kod
              </div>
              <div className="font-mono-code mt-1.5 text-2xl font-extrabold tracking-widest text-[#141136] dark:text-white">
                {trip.invite_code}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyTicket}
              className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                isTorn
                  ? 'bg-[#12C9B7] text-[#141136] shadow-md'
                  : 'bg-sunset-gradient text-white shadow-[0_8px_20px_-6px_rgba(255,77,141,0.55)] hover:-translate-y-0.5'
              }`}
            >
              {isTorn ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Otkinuto & kopirano!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Kopiraj kod</span>
                </>
              )}
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
