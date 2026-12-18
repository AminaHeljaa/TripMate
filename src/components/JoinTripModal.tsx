import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plane, Ticket, X } from 'lucide-react';

interface JoinTripModalProps {
  open: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (inviteCode: string) => Promise<void>;
}

export function JoinTripModal({ open, isSubmitting, onClose, onSubmit }: JoinTripModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setCode('');
      setError('');
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError('Unesite pozivni kod putovanja.');
      return;
    }

    try {
      await onSubmit(cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pridruživanje nije uspjelo.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="tm-login-matched fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#102A43]/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#102A43]/15 bg-[#FFF6E9] text-[#102A43] shadow-2xl dark:border-[#FFF6E9]/15 dark:bg-[#102A43] dark:text-[#FFF6E9]"
          >
            {/* Zaglavlje avionske karte */}
            <div className="flex items-center justify-between bg-[#102A43] px-6 py-3.5 text-[#FFF6E9] dark:bg-[#0B1E30]">
              <div className="flex items-center gap-2">
                <Plane className="h-4 w-4 text-[#FFC145]" aria-hidden="true" />
                <span className="font-mono-code text-xs font-bold tracking-widest uppercase">
                  TRIPMATE AIR · UKRCAJ SE KODOM
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zatvori prozor"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#FFF6E9]/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0FA3A3]/15 text-[#0FA3A3]">
                  <Ticket className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="join-modal-title"
                    className="font-display text-xl font-extrabold text-[#102A43] dark:text-[#FFF6E9]"
                  >
                    Pridruži se putovanju
                  </h2>
                  <p className="text-xs font-medium text-[#102A43]/65 dark:text-[#FFF6E9]/70">
                    Unesi pozivni kod koji ti je poslala ekipa.
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#FF6B57]/45 bg-[#FF6B57]/12 px-3.5 py-2.5 text-xs font-semibold text-[#b42c1a] dark:text-[#ffb0a5]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="invite-code-input"
                    className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                  >
                    Pozivni kod karte
                  </label>
                  <input
                    id="invite-code-input"
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="npr. TRP-1234"
                    className="font-mono-code w-full rounded-xl border border-[#102A43]/20 bg-white px-4 py-3 text-center text-base font-bold tracking-widest text-[#102A43] uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:normal-case focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                  />
                </div>

                <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-xl border border-[#102A43]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#102A43] transition-colors hover:border-[#0FA3A3] dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                  >
                    Odustani
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-sun-coral-gradient cursor-pointer rounded-xl px-5 py-2.5 text-sm font-extrabold text-[#102A43] shadow-[0_12px_26px_-6px_rgba(255,107,87,0.6)] transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60"
                  >
                    {isSubmitting ? 'Provjera koda...' : 'Pridruži se ekipi'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
