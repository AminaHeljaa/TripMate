import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, CheckCircle2, Compass, Eye, EyeOff, Sparkles } from 'lucide-react';
import { tripMateApi } from '../api/tripMateApi';
import { ThemeToggle } from '../components/ThemeToggle';
import { TravelHeroBackdrop } from '../components/TravelHeroBackdrop';
import type { User } from '../types/models';

interface RegisterPageProps {
  onSuccess: (user: User) => void;
}

export function RegisterPage({ onSuccess }: RegisterPageProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setError('Unesite ime i prezime (najmanje 2 slova).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Unesite ispravnu email adresu.');
      return;
    }
    if (password.length < 6) {
      setError('Lozinka mora imati najmanje 6 karaktera.');
      return;
    }

    setLoading(true);
    try {
      const user = await tripMateApi.register({
        first_name: firstName,
        last_name: lastName,
        email,
        password,
      });
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registracija nije uspjela.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#102A43] text-[#FFF6E9]">
      <TravelHeroBackdrop variant="full" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <div className="inline-flex items-center gap-3 rounded-2xl border border-[#FFF6E9]/15 bg-[#102A43]/65 px-3.5 py-2 backdrop-blur-md">
            <span className="bg-sun-coral-gradient inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#102A43] shadow-md">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-[#FFF6E9]">
              TripMate
            </span>
          </div>

          <ThemeToggle />
        </header>

        <main className="my-auto grid grid-cols-1 items-center gap-10 py-8 lg:grid-cols-12 lg:gap-12">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="hidden lg:col-span-6 lg:block"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FFF6E9]/25 bg-[#102A43]/60 px-4 py-1.5 text-xs font-semibold text-[#FFF6E9] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#FFC145]" aria-hidden="true" />
              <span>Besplatan nalog za cijelu ekipu</span>
            </div>

            <h1 className="font-display mt-5 text-5xl leading-[1.06] font-extrabold tracking-tight text-[#FFF6E9] drop-shadow-[0_6px_22px_rgba(16,42,67,0.65)] xl:text-6xl">
              Pridruži se ekipi i kreni u planiranje za 30 sekundi.
            </h1>

            <ul className="mt-7 space-y-3 text-sm text-[#FFF6E9]/90">
              {[
                'Kreiraj putovanje i podijeli boarding pass pozivni kod',
                'Prati budžet i poravnaj dugove jednim klikom',
                'Upravljaj planom puta po danima i zajedničkom opremom',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#0FA3A3]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto"
          >
            <div className="rounded-3xl border border-[#102A43]/15 bg-[#FFF6E9]/96 p-7 text-[#102A43] shadow-[0_28px_70px_-15px_rgba(16,42,67,0.68)] backdrop-blur-xl sm:p-8 dark:border-[#FFF6E9]/15 dark:bg-[#102A43]/95 dark:text-[#FFF6E9]">
              <h2 className="font-display text-3xl font-extrabold tracking-tight">
                Kreiraj nalog
              </h2>
              <p className="mt-1.5 text-sm text-[#102A43]/70 dark:text-[#FFF6E9]/70">
                Unesi svoje podatke da započneš avanturu s ekipom.
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#FF6B57]/45 bg-[#FF6B57]/12 px-4 py-3 text-sm font-medium text-[#b42c1a] dark:text-[#ffb0a5]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-first-name"
                      className="mb-1.5 block text-xs font-semibold text-[#102A43]/80 dark:text-[#FFF6E9]/85"
                    >
                      Ime
                    </label>
                    <input
                      id="reg-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Vaše ime"
                      className="w-full rounded-xl border border-[#102A43]/18 bg-white px-3.5 py-2.5 text-sm text-[#102A43] placeholder-[#102A43]/35 transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/18 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-last-name"
                      className="mb-1.5 block text-xs font-semibold text-[#102A43]/80 dark:text-[#FFF6E9]/85"
                    >
                      Prezime
                    </label>
                    <input
                      id="reg-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Vaše prezime"
                      className="w-full rounded-xl border border-[#102A43]/18 bg-white px-3.5 py-2.5 text-sm text-[#102A43] placeholder-[#102A43]/35 transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/18 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block text-xs font-semibold text-[#102A43]/80 dark:text-[#FFF6E9]/85"
                  >
                    Email adresa
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ime@tripmate.ba"
                    className="w-full rounded-xl border border-[#102A43]/18 bg-white px-4 py-2.5 text-sm text-[#102A43] placeholder-[#102A43]/35 transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/18 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1.5 block text-xs font-semibold text-[#102A43]/80 dark:text-[#FFF6E9]/85"
                  >
                    Lozinka
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      minLength={6}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Najmanje 6 karaktera"
                      className="w-full rounded-xl border border-[#102A43]/18 bg-white py-2.5 pr-11 pl-4 text-sm text-[#102A43] placeholder-[#102A43]/35 transition-colors focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/18 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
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

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-sun-coral-gradient inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-[#102A43] shadow-[0_12px_26px_-6px_rgba(255,107,87,0.55)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  <span>{loading ? 'Kreiranje naloga...' : 'Kreiraj nalog'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-[#102A43]/70 dark:text-[#FFF6E9]/75">
                Već imate nalog?{' '}
                <Link
                  to="/login"
                  className="font-bold text-[#0FA3A3] hover:text-[#FF6B57] hover:underline underline-offset-4 dark:text-[#FFC145]"
                >
                  Prijavite se
                </Link>
              </p>
            </div>
          </motion.section>
        </main>

        <footer className="text-center text-xs text-[#FFF6E9]/75 lg:text-left">
          TripMate · Grupno planiranje putovanja, troškova i opreme
        </footer>
      </div>
    </div>
  );
}
