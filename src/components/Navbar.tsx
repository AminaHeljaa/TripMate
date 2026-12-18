import { Compass, LogOut, Luggage, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import '../styles/premium-app.css';
import type { User } from '../types/models';
import { getInitials } from '../utils/formatters';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  user: User;
  onNavigateHome: () => void;
  onLogout: () => void;
}

export function Navbar({ user, onNavigateHome, onLogout }: NavbarProps) {
  const location = useLocation();
  const isTripsActive = location.pathname === '/' || location.pathname.startsWith('/trips');
  const isProfileActive = location.pathname === '/profil';

  return (
    <header className="sticky top-0 z-40 border-b border-[#102A43]/12 bg-[#FFF6E9]/90 backdrop-blur-xl dark:border-[#FFF6E9]/12 dark:bg-[#0B1E30]/92">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zona 1: Brand (identičan LoginPage zaglavlju) */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="group inline-flex shrink-0 cursor-pointer items-center gap-3 rounded-xl text-left whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0FA3A3]"
        >
          <span className="bg-sun-coral-gradient inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#102A43] shadow-md transition-transform duration-200 group-hover:scale-105">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-[#102A43] dark:text-[#FFF6E9]">
            TripMate
          </span>
        </button>

        {/* Zona 2: Glavna navigacija */}
        <nav aria-label="Glavna navigacija" className="hidden items-center gap-7 md:flex">
          <Link
            to="/"
            className={`relative inline-flex shrink-0 items-center gap-2 py-1.5 text-sm font-bold whitespace-nowrap transition-colors ${
              isTripsActive
                ? 'text-[#0FA3A3]'
                : 'text-[#102A43]/70 hover:text-[#102A43] dark:text-[#FFF6E9]/70 dark:hover:text-[#FFF6E9]'
            }`}
          >
            <Luggage className="h-4 w-4" aria-hidden="true" />
            <span>Moja putovanja</span>
            {isTripsActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[15px] h-0.5 rounded-full bg-[#0FA3A3]"
              />
            )}
          </Link>

          <Link
            to="/profil"
            className={`relative inline-flex shrink-0 items-center gap-2 py-1.5 text-sm font-bold whitespace-nowrap transition-colors ${
              isProfileActive
                ? 'text-[#0FA3A3]'
                : 'text-[#102A43]/70 hover:text-[#102A43] dark:text-[#FFF6E9]/70 dark:hover:text-[#FFF6E9]'
            }`}
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            <span>Profil</span>
            {isProfileActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[15px] h-0.5 rounded-full bg-[#0FA3A3]"
              />
            )}
          </Link>
        </nav>

        {/* Zona 3: Tema, korisnik i odjava */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <ThemeToggle />

          <Link
            to="/profil"
            className="flex shrink-0 items-center gap-2.5 rounded-xl border border-[#102A43]/15 bg-white/85 py-1 pr-3 pl-1.5 transition-colors hover:border-[#0FA3A3] sm:pr-3.5 dark:border-[#FFF6E9]/15 dark:bg-[#102A43]/85 dark:hover:border-[#0FA3A3]"
          >
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={`${user.first_name} ${user.last_name}`}
                referrerPolicy="no-referrer"
                className="h-7 w-7 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <div
                style={{ backgroundColor: user.avatar_color || '#0FA3A3' }}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
              >
                {getInitials(user.first_name, user.last_name)}
              </div>
            )}
            <span className="hidden text-sm font-bold whitespace-nowrap text-[#102A43] sm:inline dark:text-[#FFF6E9]">
              {user.first_name} {user.last_name}
            </span>
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#102A43]/15 bg-white/85 px-3 py-2 text-xs font-bold whitespace-nowrap text-[#102A43]/80 transition-colors hover:border-[#FF6B57] hover:text-[#FF6B57] dark:border-[#FFF6E9]/15 dark:bg-[#102A43]/85 dark:text-[#FFF6E9]/85 dark:hover:border-[#FF6B57] dark:hover:text-[#FF6B57]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Odjava</span>
          </button>
        </div>
      </div>
    </header>
  );
}
