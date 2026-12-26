'use client';

import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import type { Locale, ToastMessage } from '@/lib/types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  locale: Locale;
}

export function ToastContainer({ toasts, onDismiss, locale }: ToastContainerProps) {
  const isRtl = locale === 'ar';

  return (
    <div
      className={`fixed bottom-4 z-50 flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none ${
        isRtl ? 'left-4' : 'right-4'
      }`}
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'warning'
              ? AlertTriangle
              : Info;
          const iconColor =
            toast.type === 'success'
              ? 'text-emerald-400'
              : toast.type === 'warning'
              ? 'text-amber-400'
              : 'text-cyan-400';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto hud-panel rounded-lg px-3.5 py-3 shadow-2xl shadow-black/50 flex items-start gap-2.5 border border-cyan-400/25"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-100 leading-snug">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs text-slate-400 mt-0.5 leading-snug truncate">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="text-slate-500 hover:text-slate-200 transition-colors p-0.5 rounded focus-visible:outline-cyan-400"
                aria-label={locale === 'ar' ? 'إغلاق الإشعار' : 'Dismiss notification'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
