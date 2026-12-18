import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  confirmLabel = 'Obriši',
  isSubmitting = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="tm-login-matched fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 bg-[#102A43]/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[#102A43]/15 bg-[#FFF6E9] p-6 text-[#102A43] shadow-2xl dark:border-[#FFF6E9]/15 dark:bg-[#102A43] dark:text-[#FFF6E9]"
          >
            <button
              type="button"
              onClick={onCancel}
              aria-label="Zatvori dijalog"
              className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#102A43]/60 transition-colors hover:bg-[#102A43]/8 hover:text-[#102A43] dark:text-[#FFF6E9]/70 dark:hover:bg-white/10 dark:hover:text-[#FFF6E9]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-start gap-4">
              <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF6B57]/15 text-[#FF6B57]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="confirm-delete-title"
                  className="font-display text-lg font-extrabold text-[#102A43] dark:text-[#FFF6E9]"
                >
                  {title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#102A43]/75 dark:text-[#FFF6E9]/75">
                  {description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onCancel}
                disabled={isSubmitting}
                className="cursor-pointer rounded-xl border border-[#102A43]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#102A43] transition-colors hover:border-[#0FA3A3] dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
              >
                Odustani
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isSubmitting}
                className="cursor-pointer rounded-xl bg-[#FF6B57] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(255,107,87,0.6)] transition-colors hover:bg-[#ea5642] disabled:opacity-60"
              >
                {isSubmitting ? 'Brisanje...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
