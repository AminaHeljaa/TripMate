import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  Camera,
  Check,
  Compass,
  LogOut,
  Mail,
  MapPin,
  RotateCcw,
  Save,
  Stamp,
  Upload,
  UserRound,
  Wallet,
} from 'lucide-react';
import '../styles/premium-app.css';
import { fileToCompressedDataUrl } from '../api/wikimediaApi';
import { tripMateApi } from '../api/tripMateApi';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { Navbar } from '../components/Navbar';
import { ThemeToggle } from '../components/ThemeToggle';
import { TravelPageBackdrop } from '../components/TravelPageBackdrop';
import { useTheme } from '../context/ThemeContext';
import type { ProfileStats, ToastMessage, User } from '../types/models';
import { getDestinationGradient } from '../utils/destinationGradient';
import { formatDateRange, formatShortDate, getInitials } from '../utils/formatters';

interface ProfilePageProps {
  user: User;
  onUpdateUser: (updated: User) => void;
  onLogout: () => void;
  onNotify: (type: ToastMessage['type'], text: string) => void;
}

const AVATAR_COLOR_OPTIONS = ['#0FA3A3', '#FF6B57', '#FFC145', '#102A43', '#1E6091'];
const STAMP_ACCENTS = ['#0FA3A3', '#FF6B57', '#FFC145'];

export function ProfilePage({
  user,
  onUpdateUser,
  onLogout,
  onNotify,
}: ProfilePageProps) {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [firstName, setFirstName] = useState(user.first_name);
  const [lastName, setLastName] = useState(user.last_name);
  const [email, setEmail] = useState(user.email);
  const [avatarColor, setAvatarColor] = useState(user.avatar_color || '#0FA3A3');
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || '');
  const [coverImage, setCoverImage] = useState(user.cover_image || '');
  const [coverFailed, setCoverFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadStats = useCallback(async () => {
    try {
      const result = await tripMateApi.getProfileStats(user.id);
      setStats(result);
    } catch {
      onNotify('error', 'Statistika profila trenutno nije dostupna.');
    }
  }, [user.id, onNotify]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 480);
      setAvatarUrl(dataUrl);
      const updated = await tripMateApi.updateProfile(user.id, {
        first_name: firstName,
        last_name: lastName,
        email,
        avatar_color: avatarColor,
        avatar_url: dataUrl,
        cover_image: coverImage,
      });
      onUpdateUser(updated);
      onNotify('success', 'Profilna slika je ažurirana!');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Greška pri učitavanju avatara.');
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 1280);
      setCoverFailed(false);
      setCoverImage(dataUrl);
      const updated = await tripMateApi.updateProfile(user.id, {
        first_name: firstName,
        last_name: lastName,
        email,
        avatar_color: avatarColor,
        avatar_url: avatarUrl,
        cover_image: dataUrl,
      });
      onUpdateUser(updated);
      onNotify('success', 'Naslovna slika profila je promijenjena!');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Greška pri učitavanju slike.');
    } finally {
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleResetDefaultCover = async () => {
    try {
      setCoverImage('');
      setCoverFailed(false);
      const updated = await tripMateApi.updateProfile(user.id, {
        first_name: firstName,
        last_name: lastName,
        email,
        avatar_color: avatarColor,
        avatar_url: avatarUrl,
        cover_image: '',
      });
      onUpdateUser(updated);
      onNotify('info', 'Vraćena je zadana TripMate naslovna fotografija.');
    } catch {
      onNotify('error', 'Promjena naslovne pozadine nije uspjela.');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setFormError('Ime i prezime moraju imati najmanje 2 slova.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Unesite ispravnu email adresu.');
      return;
    }

    setSaving(true);
    try {
      const updated = await tripMateApi.updateProfile(user.id, {
        first_name: firstName,
        last_name: lastName,
        email,
        avatar_color: avatarColor,
        avatar_url: avatarUrl,
        cover_image: coverImage,
      });
      onUpdateUser(updated);
      onNotify('success', 'Podaci profila su sačuvani.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Spremanje profila nije uspjelo.');
    } finally {
      setSaving(false);
    }
  };

  const showCustomCover = Boolean(coverImage) && !coverFailed;

  return (
    <div className="tm-login-matched relative min-h-screen pb-24 text-[#102A43] md:pb-14 dark:text-[#FFF6E9]">
      <TravelPageBackdrop />
      <Navbar user={user} onNavigateHome={() => navigate('/')} onLogout={onLogout} />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        {/* Glavna Profilna Kartica */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden rounded-3xl border border-[#102A43]/14 bg-white/95 shadow-[0_24px_54px_-16px_rgba(16,42,67,0.2)] backdrop-blur-md dark:border-[#0FA3A3]/25 dark:bg-[#0D2338]/95 dark:shadow-[0_28px_64px_-16px_rgba(2,8,16,0.85)]"
        >
          {/* Naslovna fotografija (/pozadina.jpg kao zadana Login atmosfera ili vlastita slika) */}
          <div className="relative h-52 w-full overflow-hidden bg-[#102A43] sm:h-60">
            <img
              src={showCustomCover ? coverImage : '/pozadina.jpg'}
              alt="Naslovna fotografija profila"
              referrerPolicy="no-referrer"
              onError={() => {
                if (showCustomCover) setCoverFailed(true);
              }}
              className="animate-hero-zoom h-full w-full object-cover object-center"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(16,42,67,0.22) 0%, rgba(16,42,67,0.08) 48%, rgba(16,42,67,0.68) 100%)',
              }}
            />

            {/* Suptilna isprekidana avionska ruta */}
            {!showCustomCover && (
              <svg
                aria-hidden="true"
                viewBox="0 0 1200 240"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
              >
                <path
                  d="M -30 165 C 280 55, 620 190, 940 90 C 1085 45, 1170 65, 1235 35"
                  fill="none"
                  stroke="#FFF6E9"
                  strokeOpacity="0.5"
                  strokeWidth="2"
                  strokeDasharray="9 9"
                  strokeLinecap="round"
                />
              </svg>
            )}

            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              className="hidden"
            />
            <div className="absolute top-4 right-4 flex flex-wrap items-center gap-2">
              {showCustomCover && (
                <button
                  type="button"
                  onClick={handleResetDefaultCover}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FFF6E9]/25 bg-[#102A43]/70 px-3 py-2 text-xs font-bold whitespace-nowrap text-[#FFF6E9] backdrop-blur-md transition-colors hover:border-[#0FA3A3] hover:bg-[#102A43]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#0FA3A3]" aria-hidden="true" />
                  <span>Zadana pozadina</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#FFF6E9]/25 bg-[#102A43]/70 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#FFF6E9] backdrop-blur-md transition-colors hover:border-[#FFF6E9] hover:bg-[#FFF6E9] hover:text-[#102A43]"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Promijeni naslovnu</span>
              </button>
            </div>
          </div>

          {/* Zaglavlje putnika — samo avatar preklapa naslovnu, ime i kontrole imaju čist razmak */}
          <div className="relative px-6 pt-5 pb-7 sm:px-8 sm:pt-6 sm:pb-8">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                <div className="relative -mt-16 w-fit shrink-0 sm:-mt-20">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={`${user.first_name} ${user.last_name}`}
                      referrerPolicy="no-referrer"
                      className="h-24 w-24 rounded-2xl border-4 border-white object-cover shadow-xl sm:h-28 sm:w-28 dark:border-[#0D2338]"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: avatarColor }}
                      className="font-display flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white text-3xl font-extrabold text-white shadow-xl sm:h-28 sm:w-28 dark:border-[#0D2338]"
                    >
                      {getInitials(firstName, lastName)}
                    </div>
                  )}

                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Promijeni profilnu sliku"
                    className="bg-sun-coral-gradient absolute -right-2 -bottom-2 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-white text-[#102A43] shadow-md transition-transform hover:scale-105 dark:border-[#0D2338]"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="min-w-0">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#102A43] sm:text-3xl dark:text-[#FFF6E9]">
                    {user.first_name} {user.last_name}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#102A43]/70 sm:text-sm dark:text-[#FFF6E9]/75">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-[#0FA3A3]" aria-hidden="true" />
                      {user.email}
                    </span>
                    {user.created_at && (
                      <>
                        <span aria-hidden="true" className="text-[#102A43]/30 dark:text-[#FFF6E9]/30">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#E08A00] dark:text-[#FFC145]" aria-hidden="true" />
                          Član od {formatShortDate(user.created_at)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Kontrole teme i odjave */}
              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2.5 rounded-xl border border-[#102A43]/14 bg-[#FFF8EE] px-3.5 py-2 text-xs font-bold text-[#102A43] dark:border-[#FFF6E9]/14 dark:bg-[#08192A] dark:text-[#FFF6E9]">
                  <span className="whitespace-nowrap">
                    {theme === 'dark' ? 'Tamna tema' : 'Svijetla tema'}
                  </span>
                  <ThemeToggle />
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#FF6B57]/40 bg-[#FF6B57]/10 px-4 py-2.5 text-xs font-bold whitespace-nowrap text-[#c43e2b] transition-colors hover:bg-[#FF6B57] hover:text-white dark:text-[#FF6B57] dark:hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Odjavi se</span>
                </button>
              </div>
            </div>
          </div>

          {/* Perforirana linija odvojka */}
          <div className="border-t-2 border-dashed border-[#102A43]/12 dark:border-[#FFF6E9]/16" />

          {/* Odvojak kartice: 3 statistike putnika */}
          <div className="grid grid-cols-1 divide-y divide-[#102A43]/10 bg-[#FFF8EE]/85 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-[#FFF6E9]/12 dark:bg-[#061320]/80">
            <div className="flex items-center gap-4 px-6 py-5 sm:px-8">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0FA3A3]/14 text-[#0B8585] dark:bg-[#0FA3A3]/18 dark:text-[#0FA3A3]">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="text-[11px] font-bold tracking-wider text-[#102A43]/60 uppercase dark:text-[#FFF6E9]/65">
                  Ukupno putovanja
                </div>
                <div className="font-display mt-0.5 text-2xl font-extrabold text-[#102A43] tabular-nums sm:text-3xl dark:text-[#FFF6E9]">
                  <AnimatedNumber value={stats?.tripsCount ?? 0} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 px-6 py-5 sm:px-8">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFC145]/22 text-[#B86E00] dark:bg-[#FFC145]/16 dark:text-[#FFC145]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="text-[11px] font-bold tracking-wider text-[#102A43]/60 uppercase dark:text-[#FFF6E9]/65">
                  Različitih destinacija
                </div>
                <div className="font-display mt-0.5 text-2xl font-extrabold text-[#102A43] tabular-nums sm:text-3xl dark:text-[#FFF6E9]">
                  <AnimatedNumber value={stats?.destinationsCount ?? 0} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF6B57]/16 text-[#D84935] dark:bg-[#FF6B57]/18 dark:text-[#FF6B57]">
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#102A43]/60 uppercase dark:text-[#FFF6E9]/65">
                    Lično uplaćeni troškovi
                  </div>
                  <div className="font-display mt-0.5 text-2xl font-extrabold text-[#102A43] tabular-nums sm:text-3xl dark:text-[#FFF6E9]">
                    <AnimatedNumber
                      value={stats?.totalPaidByUser ?? 0}
                      decimals={2}
                      suffix=" KM"
                    />
                  </div>
                </div>
              </div>

              {/* Mini barkod detalj */}
              <div aria-hidden="true" className="hidden h-7 items-end gap-[2px] opacity-35 lg:flex dark:opacity-45">
                {[18, 24, 14, 22, 16, 24, 12, 20, 24, 15, 22, 18].map((h, i) => (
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

        {/* Donji dio: Podaci putnika + Galerija razglednica */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Uređivanje podataka */}
          <section className="rounded-3xl border border-[#102A43]/14 bg-white/95 p-6 shadow-[0_20px_44px_-16px_rgba(16,42,67,0.18)] backdrop-blur-md sm:p-7 lg:col-span-5 dark:border-[#0FA3A3]/20 dark:bg-[#0D2338]/95 dark:shadow-[0_24px_50px_-16px_rgba(2,8,16,0.8)]">
            <div className="flex items-center justify-between border-b border-[#102A43]/12 pb-4 dark:border-[#FFF6E9]/14">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0FA3A3]/15 text-[#0FA3A3]">
                  <UserRound className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#102A43] dark:text-[#FFF6E9]">
                    Podaci putnika
                  </h2>
                  <p className="text-xs font-medium text-[#102A43]/60 dark:text-[#FFF6E9]/65">
                    Uredi svoje ime, email i avatar
                  </p>
                </div>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#FF6B57]/45 bg-[#FF6B57]/12 px-3.5 py-2.5 text-xs font-semibold text-[#b42c1a] dark:text-[#ffb0a5]"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prof-first"
                    className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                  >
                    Ime
                  </label>
                  <input
                    id="prof-first"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-xl border border-[#102A43]/20 bg-white px-3.5 py-2.5 text-sm font-medium text-[#102A43] transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prof-last"
                    className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                  >
                    Prezime
                  </label>
                  <input
                    id="prof-last"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-xl border border-[#102A43]/20 bg-white px-3.5 py-2.5 text-sm font-medium text-[#102A43] transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prof-email"
                  className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                >
                  Email adresa
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#102A43]/20 bg-white px-3.5 py-2.5 text-sm font-medium text-[#102A43] transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                />
              </div>

              <div className="pt-1">
                <span className="block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75">
                  Boja avatara (ako nema slike)
                </span>
                <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                  {AVATAR_COLOR_OPTIONS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAvatarColor(hex)}
                      style={{ backgroundColor: hex }}
                      aria-label={`Odaberi boju ${hex}`}
                      className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-white transition-transform hover:scale-105 ${
                        avatarColor === hex
                          ? 'ring-2 ring-[#0FA3A3] ring-offset-2 ring-offset-[#FFFDF9] dark:ring-offset-[#102A43]'
                          : ''
                      }`}
                    >
                      {avatarColor === hex && <Check className="h-4 w-4" />}
                    </button>
                  ))}
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="ml-auto cursor-pointer text-xs font-bold text-[#FF6B57] hover:underline"
                    >
                      Ukloni sliku
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-sun-coral-gradient inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold text-[#102A43] shadow-[0_12px_26px_-6px_rgba(255,107,87,0.65)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{saving ? 'Spremanje...' : 'Sačuvaj izmjene'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Galerija razglednica putovanja */}
          <section className="rounded-3xl border border-[#102A43]/14 bg-white/95 p-6 shadow-[0_20px_44px_-16px_rgba(16,42,67,0.18)] backdrop-blur-md sm:p-7 lg:col-span-7 dark:border-[#0FA3A3]/20 dark:bg-[#0D2338]/95 dark:shadow-[0_24px_50px_-16px_rgba(2,8,16,0.8)]">
            <div className="flex items-center justify-between border-b border-[#102A43]/12 pb-4 dark:border-[#FFF6E9]/14">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFC145]/20 text-[#b47b05] dark:text-[#FFC145]">
                  <Stamp className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#102A43] dark:text-[#FFF6E9]">
                    Razglednice mojih putovanja
                  </h2>
                  <p className="text-xs font-medium text-[#102A43]/60 dark:text-[#FFF6E9]/65">
                    Kolekcija zabilježenih destinacija
                  </p>
                </div>
              </div>

              <span className="text-xs font-bold text-[#102A43]/65 tabular-nums dark:text-[#FFF6E9]/70">
                {stats?.trips.length ?? 0} ukupno
              </span>
            </div>

            {!stats || stats.trips.length === 0 ? (
              <div className="mt-6 rounded-2xl border-2 border-dashed border-[#102A43]/18 bg-[#FFF6E9]/60 p-8 text-center dark:border-[#FFF6E9]/15 dark:bg-[#0B1E30]/60">
                <p className="text-sm font-semibold text-[#102A43]/70 dark:text-[#FFF6E9]/75">
                  Još nemaš razglednica u svojoj galeriji.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="bg-sun-coral-gradient mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-[#102A43] shadow-md"
                >
                  <span>Idi na Moja putovanja</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {stats.trips.map((trip, idx) => {
                  const stampColor = STAMP_ACCENTS[idx % STAMP_ACCENTS.length];
                  return (
                    <button
                      key={trip.id}
                      type="button"
                      onClick={() => navigate(`/trips/${trip.id}`)}
                      className="group cursor-pointer rounded-2xl border border-[#102A43]/15 bg-[#FFF6E9] p-2.5 text-left text-[#102A43] shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#0FA3A3] hover:shadow-lg dark:border-[#FFF6E9]/14 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                    >
                      <div className="relative h-28 w-full overflow-hidden rounded-xl bg-[#102A43]">
                        {trip.cover_image ? (
                          <img
                            src={trip.cover_image}
                            alt={trip.destination}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          />
                        ) : (
                          <div
                            style={{
                              background: getDestinationGradient(trip.destination || trip.title),
                            }}
                            className="h-full w-full"
                          />
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 px-1 pb-0.5">
                        <div className="min-w-0">
                          <div className="font-display truncate text-sm font-extrabold text-[#102A43] group-hover:text-[#0FA3A3] dark:text-[#FFF6E9]">
                            {trip.title}
                          </div>
                          <div className="truncate text-[11px] font-semibold text-[#102A43]/65 tabular-nums dark:text-[#FFF6E9]/70">
                            {trip.destination} · {formatDateRange(trip.start_date, trip.end_date)}
                          </div>
                        </div>
                        <span
                          style={{ borderColor: stampColor, color: stampColor }}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-dashed bg-white/80 dark:bg-[#102A43]"
                        >
                          <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <MobileBottomNav />
    </div>
  );
}
