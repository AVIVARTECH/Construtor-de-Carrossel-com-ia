import React, { useEffect } from 'react';
import { CheckCircle2, Undo2, X } from 'lucide-react';

interface FloatingToastProps {
  message: string | null;
  canUndo?: boolean;
  onUndo?: () => void;
  onDismiss: () => void;
}

export const FloatingToast: React.FC<FloatingToastProps> = ({
  message,
  canUndo = false,
  onUndo,
  onDismiss,
}) => {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismiss, 5500);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="floating-toast"
      className="fixed bottom-16 md:bottom-5 right-3 left-3 md:left-auto md:max-w-md z-50 pointer-events-auto"
    >
      <div className="bg-slate-900/95 backdrop-blur-md border border-amber-500/45 rounded-xl px-3.5 py-3 shadow-xl flex items-start gap-2.5 text-xs text-slate-100">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <span className="flex-1 leading-snug">{message}</span>
        <div className="flex items-center gap-1 shrink-0">
          {canUndo && onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-500/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
              <span>Desfazer</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar notificação"
            className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
