import React from 'react';
import { BellRing, CheckCircle2, Info, MessageSquare, Smartphone, XCircle } from 'lucide-react';
import type { ToastMessage, ToastTarget } from '../../hooks/useRestaurantSocket';

export type ToastTone = 'success' | 'error' | 'info' | 'mobile';

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onSelectToast?: (target: ToastTarget) => void;
}> = ({ toasts, onSelectToast }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm pointer-events-none">
      {toasts.map((t) => {
        const isMessage = t.text.toLowerCase().includes('message');
        const clickable = Boolean(t.target && onSelectToast);
        return (
          <div
            key={t.id}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            onClick={() => {
              if (t.target && onSelectToast) {
                onSelectToast(t.target);
              }
            }}
            onKeyDown={(e) => {
              if (clickable && (e.key === 'Enter' || e.key === ' ') && t.target && onSelectToast) {
                e.preventDefault();
                onSelectToast(t.target);
              }
            }}
            className={`px-4 py-3 rounded-xl border text-xs font-bold shadow-lg flex items-start gap-2.5 pointer-events-auto ${
              clickable ? 'cursor-pointer hover:brightness-95 transition' : ''
            } ${
              t.tone === 'error'
                ? 'bg-red-50 border-red-300 text-red-900'
                : t.tone === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : t.tone === 'mobile'
                ? 'bg-blue-600 border-blue-700 text-white'
                : 'bg-white border-gray-200 text-gray-800'
            }`}
          >
            {t.tone === 'mobile' ? (
              <Smartphone className="w-4 h-4 text-blue-100 shrink-0 mt-0.5" />
            ) : t.tone === 'error' ? (
              t.text.toLowerCase().includes('waiter') ? (
                <BellRing className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )
            ) : t.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : isMessage ? (
              <MessageSquare className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" />
            )}
            <span className="leading-snug">{t.text}</span>
          </div>
        );
      })}
    </div>
  );
};
