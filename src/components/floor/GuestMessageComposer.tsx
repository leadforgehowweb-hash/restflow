import React, { useState } from 'react';
import { CheckCheck, MessageSquare, Send } from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { GuestMessage } from '../../types/restaurant';

interface GuestMessageComposerProps {
  tableId: string;
  tableLabel: string;
  sessionId: string;
  orderId?: string | null;
  orderNumber?: string | null;
  guestMessages?: GuestMessage[];
  apiCall: ApiCallFn;
  compact?: boolean;
  onSent?: () => void;
}

const QUICK_TEMPLATES = [
  'Order confirmed! Preparing fresh now · آپ کا آرڈر کچن میں لگ گیا ہے',
  'Ready in 5 minutes · 5 منٹ میں آپ کا آرڈر آ رہا ہے',
  'Waiter is coming to your table · ویٹر ابھی آپ کی ٹیبل پر آ رہا ہے',
  'Sorry, one item is unavailable — waiter is coming · معذرت، ایک آئٹم دستیاب نہیں',
];

export const GuestMessageComposer: React.FC<GuestMessageComposerProps> = ({
  tableId,
  tableLabel,
  sessionId,
  orderId,
  orderNumber,
  guestMessages = [],
  apiCall,
  compact = false,
  onSent,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const sessionMsgs = guestMessages
    .filter((m) => m.tableId === tableId && m.sessionId === sessionId)
    .slice(0, compact ? 3 : 6);

  const handleSend = async (msgText: string) => {
    const clean = msgText.trim();
    if (!clean || sending) return;
    setSending(true);
    const res = await apiCall(
      `/api/tables/${encodeURIComponent(tableId)}/message`,
      'POST',
      {
        message: clean,
        orderId: orderId || null,
      },
      `Message sent to ${tableLabel}'s phone.`
    );
    setSending(false);
    if (res.ok) {
      setText('');
      onSent?.();
    }
  };

  return (
    <div className="rounded-xl border border-blue-200 bg-white p-3 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="font-bold text-blue-900 flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>
            Personal Message to {tableLabel}
            {orderNumber ? ` (${orderNumber})` : ''}
          </span>
        </div>
        <span className="text-[10px] font-semibold text-blue-700">Live to Guest Phone</span>
      </div>

      {/* 1-Tap Bilingual Templates */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_TEMPLATES.map((tpl, idx) => (
          <button
            key={idx}
            type="button"
            disabled={sending}
            onClick={() => handleSend(tpl)}
            className="text-left px-2 py-1 rounded-md border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-[11px] font-medium text-blue-900 transition-colors disabled:opacity-50"
          >
            {tpl.split('·')[0].trim()}
          </button>
        ))}
      </div>

      {/* Custom Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(text);
        }}
        className="flex items-center gap-2"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={280}
          placeholder="Write personal message in English or Urdu..."
          className="flex-1 min-w-0 px-2.5 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? 'Sending...' : 'Send'}</span>
        </button>
      </form>

      {/* Sent Message History for this Active Table Session */}
      {sessionMsgs.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-gray-100 max-h-36 overflow-y-auto">
          {sessionMsgs.map((m) => (
            <div
              key={m.id}
              className="px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-200 flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[11px] text-gray-800 font-medium break-words">{m.message}</div>
                <div className="text-[10px] text-gray-400 mt-0.5">
                  By {m.senderName} ·{' '}
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
              <span
                className={`text-[10px] font-bold shrink-0 inline-flex items-center gap-0.5 ${
                  m.readByGuest ? 'text-emerald-700' : 'text-blue-600'
                }`}
              >
                <CheckCheck className="w-3 h-3" />
                <span>{m.readByGuest ? 'Seen' : 'Sent'}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
