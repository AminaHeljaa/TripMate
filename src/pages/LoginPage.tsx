import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Plane,
  Sparkles,
  Stamp,
} from 'lucide-react';
import istanbulImg from '../assets/images/trip_istanbul_bosphorus_1797526449707.jpg';
import jahorinaImg from '../assets/images/trip_jahorina_mountain_1797526448157.jpg';
import makarskaImg from '../assets/images/trip_makarska_coast_1797526447023.jpg';
import { tripMateApi } from '../api/tripMateApi';
import { ThemeToggle } from '../components/ThemeToggle';
import type { User } from '../types/models';

interface LoginPageProps {
  onSuccess: (user: User) => void;
}

const HEADLINE_WORDS = ['Kuda', 'ćemo,', 'ekipo?'];

const POSTCARDS = [
  {
    id: 'makarska',
    title: 'Makarska',
    subtitle: 'Jadran · Ljeto 2026',
    image: makarskaImg,
    tiltClass: '-rotate-4',
    floatDelay: 0,
    stampColor: '#0FA3A3',
  },
  {
    id: 'jahorina',
    title: 'Jahorina',
    subtitle: 'Planina · Zimovanje',
    image: jahorinaImg,
    tiltClass: 'rotate-3',
    floatDelay: 0.9,
    stampColor: '#FF6B57',
  },
  {
    id: 'istanbul',
    title: 'Istanbul',
    subtitle: 'Bosfor · Proljeće',
    image: istanbulImg,
    tiltClass: '-rotate-2',
    floatDelay: 1.7,
    stampColor: '#FFC145',
  },
];

export function LoginPage({ onSuccess }: LoginPageProps) {
  const prefersReduced = useReducedMotion();

  const [email, setEmail] = useState('amel@tripmate.ba');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Unesite ispravnu email adresu.');
      return;
    }
    if (password.length < 6) {
      setError('Lozinka mora imati najmanje 6 karaktera.');
      return;
    }

    setLoading(true);
    try {
      const user = await tripMateApi.login(trimmedEmail, password);
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prijava nije uspjela.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const user = await tripMateApi.login('amel@tripmate.ba', 'password123');
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo prijava nije uspjela.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#102A43] text-[#FFF6E9]">
      {/* Pozadinska fotografija /pozadina.jpg prirodnih boja sa sporim filmskim zumom */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src="/pozadina.jpg"
          alt=""
          className="animate-hero-zoom h-full w-full object-cover object-center"
        />
        {/* Diskretan tamnoplavi sloj isključivo radi čitljivosti, čuva prirodne boje fotografije */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(108deg, rgba(16,42,67,0.72) 0%, rgba(16,42,67,0.34) 50%, rgba(16,42,67,0.52) 100%)',
          }}
        />
      </div>

      {/* Jednokratni prelet aviona preko ekrana koji ostavlja isprekidanu rutu */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-1 overflow-hidden">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <motion.path
            d="M -40 270 C 310 120, 620 290, 960 175 C 1180 100, 1340 135, 1490 85"
            fill="none"
            stroke="#FFF6E9"
            strokeOpacity="0.62"
            strokeWidth="2.5"
            strokeDasharray="10 10"
            strokeLinecap="round"
            initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2.1, ease: 'easeInOut' }}
          />
        </svg>

        {!prefersReduced && (
          <motion.div
            initial={{ left: '-4%', top: '29%', rotate: -14, opacity: 0 }}
            animate={{
              left: ['-4%', '25%', '52%', '78%', '105%'],
              top: ['29%', '18%', '22%', '16%', '9%'],
              rotate: [-14, 6, -4, -10, -12],
              opacity: [0, 1, 1, 1, 0],
            }}
            transition={{ duration: 2.2, ease: 'easeInOut' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-[#FFF6E9] drop-shadow-[0_6px_14px_rgba(16,42,67,0.7)]"
          >
            <Plane className="h-7 w-7 fill-[#FFF6E9]/25" />
          </motion.div>
        )}
      </div>

      {/* Glavni sadržaj */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
        {/* Gornja navigacija */}
        <header className="flex items-center justify-between">
          <div className="inline-flex items-center gap-3 rounded-2xl bg-[#102A43]/65 px-3.5 py-2 backdrop-blur-md border border-[#FFF6E9]/15">
            <span className="bg-sun-coral-gradient inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#102A43] shadow-md">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-[#FFF6E9]">
              TripMate
            </span>
          </div>

          <ThemeToggle />
        </header>

        {/* Centralni raspored: Lijevo naslov + razglednice, Desno boarding pass */}
        <main className="my-auto grid grid-cols-1 items-center gap-8 py-6 lg:grid-cols-12 lg:gap-12">
          {/* Lijeva strana (na mobitelu gore) */}
          <section className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#FFF6E9]/25 bg-[#102A43]/60 px-3.5 py-1.5 text-xs font-bold text-[#FFF6E9] backdrop-blur-md"
            >
              <MapPin className="h-3.5 w-3.5 text-[#0FA3A3]" aria-hidden="true" />
              <span>Razglednice, rute i troškovi ekipe</span>
            </motion.div>

            {/* Veliki naslov riječ po riječ */}
            <h1 className="font-display mt-4 flex flex-wrap gap-x-3.5 gap-y-1 text-4xl leading-[1.04] font-extrabold tracking-tight text-[#FFF6E9] drop-shadow-[0_6px_22px_rgba(16,42,67,0.65)] sm:text-5xl lg:text-6xl">
              {HEADLINE_WORDS.map((word, idx) => (
                <motion.span
                  key={word}
                  initial={prefersReduced ? false : { opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: prefersReduced ? 0 : 0.14 + idx * 0.16,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={idx === 2 ? 'text-[#FFC145]' : 'text-[#FFF6E9]'}
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: prefersReduced ? 0 : 0.55 }}
              className="mt-4 max-w-lg text-sm leading-relaxed text-[#FFF6E9]/92 drop-shadow-[0_2px_10px_rgba(16,42,67,0.7)] sm:text-base"
            >
              Okupi ekipu oko jednog pozivnog koda, podijeli račune bez prepirke i spakuj svaku stvar prije nego avion poleti.
            </motion.p>

            {/* Tri razglednice s destinacijama — samo na desktopu */}
            <div className="mt-9 hidden grid-cols-3 gap-4 lg:grid">
              {POSTCARDS.map((card) => (
                <motion.div
                  key={card.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  animate={
                    prefersReduced
                      ? { opacity: 1, y: 0 }
                      : {
                          opacity: 1,
                          y: [0, -7, 0],
                        }
                  }
                  transition={
                    prefersReduced
                      ? { duration: 0.3 }
                      : {
                          opacity: { duration: 0.45, delay: 0.45 },
                          y: {
                            duration: 4.8,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: card.floatDelay,
                          },
                        }
                  }
                  whileHover={
                    prefersReduced
                      ? undefined
                      : {
                          y: -14,
                          rotate: 0,
                          scale: 1.04,
                          transition: { duration: 0.22, ease: 'easeOut' },
                        }
                  }
                  className={`${card.tiltClass} group relative rounded-2xl border border-[#102A43]/15 bg-[#FFF6E9] p-2.5 text-[#102A43] shadow-[0_20px_40px_-14px_rgba(16,42,67,0.65)]`}
                >
                  {/* Fotografija razglednice prirodnih boja bez ikakvog gradienta */}
                  <div className="relative h-28 w-full overflow-hidden rounded-xl">
                    <img
                      src={card.image}
                      alt={card.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  {/* Donji rub razglednice s poštanskom markicom */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 px-1 pb-0.5">
                    <div className="min-w-0">
                      <div className="font-display truncate text-sm font-extrabold text-[#102A43]">
                        {card.title}
                      </div>
                      <div className="truncate text-[10px] font-semibold text-[#102A43]/65">
                        {card.subtitle}
                      </div>
                    </div>
                    <span
                      style={{ borderColor: card.stampColor, color: card.stampColor }}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-dashed bg-white/70"
                    >
                      <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Desna strana (na mobitelu ispod): Forma u obliku boarding passa */}
          <motion.section
            initial={prefersReduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: prefersReduced ? 0 : 0.25 }}
            className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto"
          >
            <form
              onSubmit={validateAndSubmit}
              noValidate
              className="overflow-hidden rounded-3xl border border-[#102A43]/15 bg-[#FFF6E9] text-[#102A43] shadow-[0_28px_70px_-15px_rgba(16,42,67,0.72)] dark:border-[#FFF6E9]/15 dark:bg-[#102A43] dark:text-[#FFF6E9]"
            >
              {/* Zaglavlje avionske karte */}
              <div className="flex items-center justify-between bg-[#102A43] px-6 py-4 text-[#FFF6E9] dark:bg-[#0B1E30]">
                <div className="flex items-center gap-2.5">
                  <Plane className="h-4.5 w-4.5 text-[#FFC145]" aria-hidden="true" />
                  <span className="font-mono-code text-xs font-bold tracking-widest uppercase">
                    TRIPMATE AIR · PASS
                  </span>
                </div>
                <span className="rounded-md bg-[#0FA3A3] px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-[#102A43]">
                  GATE 04
                </span>
              </div>

              {/* Glavni dio karte s poljima */}
              <div className="p-6 pb-5 sm:px-7">
                <div className="flex items-center justify-between border-b border-[#102A43]/12 pb-3.5 dark:border-[#FFF6E9]/15">
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-[#102A43]/55 uppercase dark:text-[#FFF6E9]/60">
                      Polazište
                    </div>
                    <div className="font-display text-lg font-extrabold">KUĆA</div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#0FA3A3]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0FA3A3]" />
                    <span className="w-10 border-t-2 border-dashed border-[#0FA3A3]/50" />
                    <Plane className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="w-10 border-t-2 border-dashed border-[#0FA3A3]/50" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B57]" />
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold tracking-wider text-[#102A43]/55 uppercase dark:text-[#FFF6E9]/60">
                      Odredište
                    </div>
                    <div className="font-display text-lg font-extrabold text-[#0FA3A3]">
                      EKIPA
                    </div>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FF6B57]/45 bg-[#FF6B57]/12 px-3.5 py-2.5 text-xs font-semibold text-[#b42c1a] dark:text-[#ffb0a5]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                    >
                      Email putnika
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="amel@tripmate.ba"
                      className="w-full rounded-xl border border-[#102A43]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#102A43] placeholder-[#102A43]/35 transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                    >
                      Lozinka karte
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-[#102A43]/20 bg-white py-2.5 pr-11 pl-4 text-sm font-medium text-[#102A43] placeholder-[#102A43]/35 transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Sakrij lozinku' : 'Prikaži lozinku'}
                        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-[#102A43]/50 hover:text-[#0FA3A3] dark:text-[#FFF6E9]/60 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 font-bold text-[#0FA3A3] hover:underline underline-offset-4 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Demo ulaz (Amel)</span>
                  </button>

                  <Link
                    to="/register"
                    className="font-bold text-[#102A43]/75 hover:text-[#FF6B57] hover:underline underline-offset-4 dark:text-[#FFF6E9]/80 dark:hover:text-[#FFC145]"
                  >
                    Nemaš kartu? Registruj se
                  </Link>
                </div>
              </div>

              {/* Perforirana linija s izrezima sa strane */}
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="h-6 w-3 rounded-r-full bg-[#102A43]/85 dark:bg-[#071522]"
                />
                <div className="flex-1 border-t-2 border-dashed border-[#102A43]/22 dark:border-[#FFF6E9]/22" />
                <span
                  aria-hidden="true"
                  className="h-6 w-3 rounded-l-full bg-[#102A43]/85 dark:bg-[#071522]"
                />
              </div>

              {/* Odvojak boarding passa sa dugmetom "Ukrcaj se" */}
              <div className="bg-[#102A43]/[0.04] px-6 pt-4 pb-6 sm:px-7 dark:bg-[#0B1E30]/70">
                <div className="mb-3.5 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-4">
                    <div>
                      <span className="block font-semibold text-[#102A43]/55 uppercase dark:text-[#FFF6E9]/55">
                        Let
                      </span>
                      <span className="font-mono-code font-bold">TM-2026</span>
                    </div>
                    <div>
                      <span className="block font-semibold text-[#102A43]/55 uppercase dark:text-[#FFF6E9]/55">
                        Klasa
                      </span>
                      <span className="font-mono-code font-bold text-[#0FA3A3]">EKIPA</span>
                    </div>
                  </div>

                  {/* Mini barkod detalj */}
                  <div aria-hidden="true" className="flex h-6 items-end gap-[2px] opacity-65">
                    {[18, 24, 14, 22, 16, 24, 12, 20, 24, 15, 22, 18].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}px` }}
                        className="w-[2px] rounded-full bg-[#102A43] dark:bg-[#FFF6E9]"
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-sun-coral-gradient inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold text-[#102A43] shadow-[0_12px_26px_-6px_rgba(255,107,87,0.65)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  <Plane className="h-4 w-4" aria-hidden="true" />
                  <span>{loading ? 'Ukrcavanje u toku...' : 'Ukrcaj se'}</span>
                </button>
              </div>
            </form>
          </motion.section>
        </main>

        <footer className="text-center text-xs text-[#FFF6E9]/75 lg:text-left">
          TripMate · Razglednice, plan puta i troškovi ekipe
        </footer>
      </div>
    </div>
  );
}
