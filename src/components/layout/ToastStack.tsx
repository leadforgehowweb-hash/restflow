import React from 'react';

export const ToastStack: React.FC<{
  toasts: { id: string; tone: 'success' | 'error' | 'info'; text: string }[];
}> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-sm ${
            t.tone === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : t.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-white border-gray-200 text-gray-800'
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
};
