import React from 'react';
import { BellRing, Star } from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { StaffMember, TableState } from '../../types/restaurant';
import { GuestLangMode, URDU_WAITER_REASONS, bi } from '../../utils/urduGuestCopy';

interface GuestWaiterTabProps {
  table: TableState;
  lang: GuestLangMode;
  waiterReason: string;
  setWaiterReason: (r: string) => void;
  waiterWaitElapsed: number;
  formatElapsed: (secs: number) => string;
  waiterOptions: StaffMember[];
  waiterReviewWaiterId: string;
  setWaiterReviewWaiterId: (id: string) => void;
  waiterReviewRating: number;
  setWaiterReviewRating: (rating: number) => void;
  waiterReviewComment: string;
  setWaiterReviewComment: (comment: string) => void;
  waiterReviewDone: string | null;
  setWaiterReviewDone: (msg: string | null) => void;
  submittingWaiterReview: boolean;
  setSubmittingWaiterReview: (v: boolean) => void;
  apiCall: ApiCallFn;
}

export const GuestWaiterTab: React.FC<GuestWaiterTabProps> = ({
  table,
  lang,
  waiterReason,
  setWaiterReason,
  waiterWaitElapsed,
  formatElapsed,
  waiterOptions,
  waiterReviewWaiterId,
  setWaiterReviewWaiterId,
  waiterReviewRating,
  setWaiterReviewRating,
  waiterReviewComment,
  setWaiterReviewComment,
  waiterReviewDone,
  setWaiterReviewDone,
  submittingWaiterReview,
  setSubmittingWaiterReview,
  apiCall,
}) => {
  return (
    <div className="space-y-3">
      <div className="bg-white border border-gray-200 rounded-2xl p-5 text-center space-y-4">
        <div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center bg-[#8B1E3F]/10 text-[#8B1E3F]">
          <BellRing className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900">
            {bi(lang, `Call Waiter (${table.label})`, 'ویٹر کو ٹیبل پر بلائیں')}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {bi(
              lang,
              'Tap below to alert your assigned waiter directly.',
              'فوری مدد کے لیے وجہ منتخب کریں اور بٹن دبائیں۔'
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            'Need water / cutlery',
            'Menu question',
            'Extra napkins',
            'Bill assistance',
          ].map((reason) => {
            const urR = URDU_WAITER_REASONS[reason] || reason;
            return (
              <button
                key={reason}
                onClick={() => setWaiterReason(reason)}
                className={`p-2 rounded-lg text-[11px] font-semibold border ${
                  waiterReason === reason
                    ? 'border-[#8B1E3F] bg-[#8B1E3F]/5 text-[#8B1E3F]'
                    : 'border-gray-200 text-gray-600'
                }`}
              >
                <div>{lang === 'ur' ? urR : reason}</div>
                {lang === 'bilingual' && (
                  <div className="text-[10px] opacity-80 mt-0.5">{urR}</div>
                )}
              </button>
            );
          })}
        </div>

        {table.waiterCall.active ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
            <div className="font-bold text-amber-900">
              {table.waiterCall.guestConfirmed === 'no'
                ? bi(
                    lang,
                    'Re-alerted all waiters! Free waiter coming urgently',
                    'تمام ویٹرز کو دوبارہ فوری الرٹ بھیج دیا گیا ہے'
                  )
                : bi(
                    lang,
                    'Alert sent to all active waiters · Timer Running',
                    'تمام ویٹرز کو الرٹ بھیج دیا گیا ہے · ٹائمر جاری'
                  )}
            </div>
            <div className="font-mono text-amber-800 mt-0.5 text-sm font-bold">
              {formatElapsed(waiterWaitElapsed)}
            </div>
          </div>
        ) : table.waiterCall.arrived ? (
          (() => {
            const wName = table.waiterCall.arrivedByStaffName || 'Waiter';
            const wCode =
              table.waiterCall.arrivedByEmployeeCode ||
              table.waiterCall.arrivedByStaffId ||
              'STAFF';
            const wPhoto = table.waiterCall.arrivedByPhotoUrl;
            const initials = wName
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() || '')
              .join('');

            return (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-2.5 text-left">
                <div className="flex items-center gap-2.5">
                  {wPhoto ? (
                    <img
                      src={wPhoto}
                      alt={wName}
                      className="w-10 h-10 rounded-xl object-cover border border-emerald-300 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {initials || 'WT'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-emerald-950">{wName}</span>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-800 text-white">
                        ID: {wCode}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                      {table.waiterCall.guestConfirmed === 'yes'
                        ? bi(
                            lang,
                            'Confirmed: Waiter arrived · Timer Stopped',
                            'تصدیق ہوگئی: ویٹر پہنچ گئے · ٹائمر بند'
                          )
                        : bi(
                            lang,
                            'Accepted your call and coming to your table! Confirm Yes/No below.',
                            'آپ کی کال قبول کر لی ہے اور آپ کی میز پر آ رہے ہیں! نیچے ہاں/نہیں کنفرم کریں۔'
                          )}
                    </div>
                  </div>
                </div>
                {table.waiterCall.guestConfirmed === null && (
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(
                          '/api/guest/waiter-confirm',
                          'POST',
                          { tableId: table.id, confirmed: true },
                          'Confirmed!'
                        )
                      }
                      className="py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold"
                    >
                      {bi(lang, 'Yes, Arrived', 'ہاں، آ گئے')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(
                          '/api/guest/waiter-confirm',
                          'POST',
                          { tableId: table.id, confirmed: false },
                          'Waiter alerted again!'
                        )
                      }
                      className="py-2 rounded-lg bg-white border border-red-300 text-red-700 text-xs font-bold"
                    >
                      {bi(lang, 'No, Not Yet', 'نہیں آئے')}
                    </button>
                  </div>
                )}
              </div>
            );
          })()
        ) : null}

        <button
          onClick={() =>
            apiCall(
              '/api/guest/call-waiter',
              'POST',
              { tableId: table.id, reason: waiterReason },
              `Waiter pinged for ${table.label}.`
            )
          }
          className="w-full min-h-[44px] rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
        >
          {table.waiterCall.active
            ? bi(lang, 'Ping Waiter Again', 'دوبارہ اطلاع دیں')
            : bi(lang, 'Call Waiter Now', 'ابھی ویٹر بلائیں')}
        </button>
      </div>

      {/* Guest Waiter Review Card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
        <div>
          <h4 className="text-xs font-bold text-gray-900">
            {bi(lang, 'Rate & Review Your Waiter', 'ویٹر کی سروس کا ریویو دیں')}
          </h4>
          <p className="text-[11px] text-gray-500 mt-0.5">
            {bi(
              lang,
              'Your review helps reward top-performing waiters.',
              'آپ کا ریویو اچھے ویٹر کو انعام دلوانے میں مدد کرتا ہے۔'
            )}
          </p>
        </div>

        {waiterOptions.length > 0 && (
          <select
            value={waiterReviewWaiterId}
            onChange={(e) => {
              setWaiterReviewWaiterId(e.target.value);
              setWaiterReviewDone(null);
            }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-2 bg-gray-50"
            aria-label="Select waiter to review"
          >
            {waiterOptions.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.role})
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center justify-center gap-1.5 py-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setWaiterReviewRating(star)}
              className="p-1.5"
              aria-label={`Rate ${star} stars`}
            >
              <Star
                className={`w-6 h-6 ${
                  star <= waiterReviewRating
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-gray-300'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { en: 'Fast & Polite', ur: 'تیز اور خوش اخلاق' },
            { en: 'Very Helpful', ur: 'بہت مددگار' },
            { en: 'Slow Response', ur: 'تھوڑی دیر ہوئی' },
          ].map((chip) => {
            const txt = bi(lang, chip.en, chip.ur);
            return (
              <button
                key={chip.en}
                type="button"
                onClick={() => setWaiterReviewComment(txt)}
                className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-[10px] font-medium text-gray-700"
              >
                {txt}
              </button>
            );
          })}
        </div>

        <input
          value={waiterReviewComment}
          onChange={(e) => setWaiterReviewComment(e.target.value)}
          placeholder={
            lang === 'ur'
              ? 'ویٹر کے بارے میں رائے لکھیں...'
              : 'Write quick waiter feedback...'
          }
          className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
        />

        {waiterReviewDone && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800 text-center">
            {waiterReviewDone}
          </div>
        )}

        <button
          type="button"
          disabled={submittingWaiterReview || !waiterReviewWaiterId}
          onClick={async () => {
            setSubmittingWaiterReview(true);
            const res = await apiCall(
              '/api/guest/waiter-review',
              'POST',
              {
                tableId: table.id,
                waiterId: waiterReviewWaiterId,
                rating: waiterReviewRating,
                comment: waiterReviewComment,
              },
              'Waiter review submitted!'
            );
            setSubmittingWaiterReview(false);
            if (res.ok) {
              setWaiterReviewDone(
                bi(
                  lang,
                  `Thank you! ${waiterReviewRating}★ review added to waiter count.`,
                  'شکریہ! آپ کا ریویو ویٹر کی گنتی میں شامل ہو گیا۔'
                )
              );
              setWaiterReviewComment('');
            }
          }}
          className="w-full min-h-[42px] rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold disabled:opacity-50"
        >
          {submittingWaiterReview
            ? bi(lang, 'Submitting...', 'جمع ہو رہا ہے...')
            : bi(lang, 'Submit Waiter Review', 'ویٹر کا ریویو جمع کریں')}
        </button>
      </div>
    </div>
  );
};
