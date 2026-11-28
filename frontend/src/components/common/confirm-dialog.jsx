import { useEffect } from 'react';
import { create } from 'zustand';
import { AlertTriangle, ShieldAlert, CheckCircle2, X } from 'lucide-react';

const DEFAULT_OPTIONS = {
  title: 'Confirm Action',
  description: 'Are you sure you want to proceed?',
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  variant: 'danger', // 'danger' | 'warning' | 'primary'
};

const useConfirmStore = create((set, get) => ({
  isOpen: false,
  options: DEFAULT_OPTIONS,
  resolver: null,

  open: (opts) => {
    const prevResolver = get().resolver;
    if (prevResolver) prevResolver(false);

    return new Promise((resolve) => {
      const normalized = typeof opts === 'string' ? { description: opts } : opts || {};
      set({
        isOpen: true,
        options: { ...DEFAULT_OPTIONS, ...normalized },
        resolver: resolve,
      });
    });
  },

  close: (confirmed) => {
    const resolver = get().resolver;
    set({ isOpen: false, resolver: null });
    if (resolver) resolver(Boolean(confirmed));
  },
}));

/**
 * Imperative promise-based confirmation dialog helper replacing native window.confirm().
 * @param {string | { title?: string, description?: string, confirmText?: string, cancelText?: string, variant?: 'danger'|'warning'|'primary' }} options
 * @returns {Promise<boolean>}
 */
export function confirmAction(options) {
  return useConfirmStore.getState().open(options);
}

export default function ConfirmDialog() {
  const { isOpen, options, close } = useConfirmStore();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, close]);

  if (!isOpen) return null;

  const isDanger = options.variant === 'danger';
  const isWarning = options.variant === 'warning';

  const Icon = isDanger ? ShieldAlert : isWarning ? AlertTriangle : CheckCircle2;
  const iconWrapClass = isDanger
    ? 'bg-rose-500/12 text-rose-500 border-rose-500/25'
    : isWarning
    ? 'bg-amber-500/12 text-amber-500 border-amber-500/25'
    : 'bg-primary/12 text-primary border-primary/25';

  const confirmBtnClass = isDanger
    ? 'btn-danger'
    : isWarning
    ? 'btn-gold'
    : 'btn-primary';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 animate-in fade-in duration-150"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={() => close(false)}
    >
      <div
        className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-5 text-foreground relative animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => close(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          aria-label="Close confirmation dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          <div className={`p-2.5 rounded-xl border shrink-0 mt-0.5 ${iconWrapClass}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <h3 id="confirm-dialog-title" className="text-base font-extrabold text-foreground leading-snug">
              {options.title}
            </h3>
            <p id="confirm-dialog-desc" className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {options.description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => close(false)}
            className="btn-secondary !px-4 !py-2"
            autoFocus
          >
            {options.cancelText}
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            className={`${confirmBtnClass} !px-4 !py-2`}
          >
            {options.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
