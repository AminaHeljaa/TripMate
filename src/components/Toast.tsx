import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ToastMessage } from '../types/models';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-2 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';

          return (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="flex items-start justify-between gap-3 rounded-2xl border border-[#141136]/12 bg-white p-3.5 shadow-lg dark:border-white/15 dark:bg-[#1E194D]"
            >
              <div className="flex items-start gap-2.5">
                {isSuccess ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#12C9B7]" aria-hidden="true" />
                ) : isError ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D8D]" aria-hidden="true" />
                ) : (
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9F43]" aria-hidden="true" />
                )}
                <p className="text-sm font-medium text-[#141136] dark:text-white">{toast.text}</p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Zatvori obavijest"
                className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#141136] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
