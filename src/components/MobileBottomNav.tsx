import { Luggage, Plus, Ticket, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

interface MobileBottomNavProps {
  onOpenCreate?: () => void;
  onOpenJoin?: () => void;
}

export function MobileBottomNav({ onOpenCreate, onOpenJoin }: MobileBottomNavProps) {
  const location = useLocation();
  const isTripsActive = location.pathname === '/' || location.pathname.startsWith('/trips');
  const isProfileActive = location.pathname === '/profil';

  return (
    <nav
      aria-label="Mobilna navigacija"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#102A43]/12 bg-[#FFF6E9]/95 px-3 py-2 backdrop-blur-xl md:hidden dark:border-[#FFF6E9]/12 dark:bg-[#0B1E30]/95"
    >
      <div className="mx-auto flex max-w-md items-center justify-around gap-1">
        <Link
          to="/"
          className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-colors ${
            isTripsActive
              ? 'text-[#0FA3A3]'
              : 'text-[#102A43]/65 dark:text-[#FFF6E9]/70'
          }`}
        >
          <Luggage className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="whitespace-nowrap">Putovanja</span>
        </Link>

        {onOpenCreate && (
          <button
            type="button"
            onClick={onOpenCreate}
            className="bg-sun-coral-gradient -mt-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl text-[#102A43] shadow-[0_10px_22px_-6px_rgba(255,107,87,0.65)] transition-transform active:scale-95"
            aria-label="Novo putovanje"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        {onOpenJoin && (
          <button
            type="button"
            onClick={onOpenJoin}
            className="flex flex-1 cursor-pointer flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold text-[#102A43]/65 transition-colors hover:text-[#0FA3A3] dark:text-[#FFF6E9]/70 dark:hover:text-[#0FA3A3]"
          >
            <Ticket className="h-4.5 w-4.5" aria-hidden="true" />
            <span className="whitespace-nowrap">Pozivni kod</span>
          </button>
        )}

        <Link
          to="/profil"
          className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-colors ${
            isProfileActive
              ? 'text-[#0FA3A3]'
              : 'text-[#102A43]/65 dark:text-[#FFF6E9]/70'
          }`}
        >
          <UserRound className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="whitespace-nowrap">Profil</span>
        </Link>
      </div>
    </nav>
  );
}
