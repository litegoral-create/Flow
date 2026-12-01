import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  items?: string[];
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  items,
  confirmLabel,
  tone = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm pt-[var(--sat)] sm:p-4 animate-ios-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full sm:max-w-md bg-[#1F2127] text-white border border-white/10 rounded-t-[26px] sm:rounded-[22px] shadow-2xl overflow-hidden pb-[var(--sab)] sm:pb-0 animate-ios-sheet">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
          <h2 id="confirm-modal-title" className="text-base font-semibold text-white">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
            className="min-h-[38px] min-w-[38px] -mt-1.5 -mr-2 flex items-center justify-center rounded-full bg-white/[0.08] text-white/75 hover:bg-white/15 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-3">
          <p className="text-sm text-white/70 leading-relaxed">{description}</p>

          {items && items.length > 0 && (
            <ul className="max-h-40 overflow-y-auto divide-y divide-white/[0.07] border border-white/10 rounded-xl bg-[#15161B] px-3 py-1 text-xs text-white/80">
              {items.map((item, idx) => (
                <li key={`${item}-${idx}`} className="py-1.5 truncate">
                  {item}
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="min-h-[42px] px-4 py-2 text-sm font-medium text-white/80 bg-white/[0.08] rounded-xl hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className={`min-h-[42px] px-4 py-2 text-sm font-semibold text-white rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
                tone === 'danger'
                  ? 'bg-[#FF3B30] hover:bg-[#E03228]'
                  : 'bg-[#F26C4F] hover:bg-[#E25B3E]'
              }`}
            >
              {busy ? 'Working...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
