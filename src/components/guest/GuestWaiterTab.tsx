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
  const isUr = lang === 'ur';

  return (
    <div className="space-y-4 pb-2">
      {/* Call Waiter Card */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-rose-50 text-[#8B1E3F]">
          <BellRing className="w-6 h-6" />
        </div>

        <div>
          <h3 className={`text-base font-extrabold text-stone-900 ${isUr ? 'font-urdu leading-[1.9]' : ''}`}>
            {bi(lang, 'Call Waiter', 'ویٹر بلائیں')}
          </h3>
          <p className={`text-xs text-stone-500 mt-0.5 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            {bi(lang, 'Select what you need', 'اپنی ضرورت منتخب کریں')}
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
            const active = waiterReason === reason;
            return (
              <button
                key={reason}
                type="button"
                onClick={() => setWaiterReason(reason)}
                className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs font-bold border transition-colors ${
                  active
                    ? 'border-[#8B1E3F] bg-[#8B1E3F]/5 text-[#8B1E3F]'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                } ${isUr ? 'font-urdu leading-[1.8]' : ''}`}
              >
                {isUr ? urR : reason}
              </button>
            );
          })}
        </div>

        {table.waiterCall.active ? (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs space-y-1">
            <div className="font-bold text-amber-900">
              {table.waiterCall.guestConfirmed === 'no'
                ? bi(lang, 'Re-alerted urgently', 'دوبارہ فوری الرٹ بھیج دیا گیا')
                : bi(lang, 'Waiter notified', 'ویٹر کو اطلاع بھیج دی گئی')}
            </div>
            <div className="font-mono text-amber-800 text-base font-extrabold">
              {formatElapsed(waiterWaitElapsed)}
            </div>
          </div>
        ) : table.waiterCall.arrived ? (
          (() => {
            const wName = table.waiterCall.arrivedByStaffName || 'Waiter';
            const wPhoto = table.waiterCall.arrivedByPhotoUrl;
            const initials = wName
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() || '')
              .join('');

            return (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-3 text-left">
                <div className="flex items-center gap-3">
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
                    <div className="font-extrabold text-emerald-950">{wName}</div>
                    <div className="text-[11px] font-medium text-emerald-800">
                      {table.waiterCall.guestConfirmed === 'yes'
                        ? bi(lang, 'Confirmed arrived', 'تصدیق ہوگئی')
                        : bi(lang, 'On the way to your table', 'آپ کی میز پر آ رہے ہیں')}
                    </div>
                  </div>
                </div>
                {table.waiterCall.guestConfirmed === null && (
                  <div className="grid grid-cols-2 gap-2">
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
                      className="min-h-[40px] rounded-xl bg-emerald-700 text-white text-xs font-bold"
                    >
                      {bi(lang, 'Arrived', 'آ گئے')}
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
                      className="min-h-[40px] rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold"
                    >
                      {bi(lang, 'Not Yet', 'ابھی نہیں')}
                    </button>
                  </div>
                )}
              </div>
            );
          })()
        ) : null}

        <button
          type="button"
          onClick={() =>
            apiCall(
              '/api/guest/call-waiter',
              'POST',
              { tableId: table.id, reason: waiterReason },
              `Waiter pinged for ${table.label}.`
            )
          }
          className="w-full min-h-[46px] rounded-2xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold active:scale-[0.99] transition-all"
        >
          {table.waiterCall.active
            ? bi(lang, 'Ping Again', 'دوبارہ بلائیں')
            : bi(lang, 'Call Waiter Now', 'ابھی ویٹر بلائیں')}
        </button>
      </div>

      {/* Rate Waiter Card */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
        <h4 className={`text-sm font-extrabold text-stone-900 ${isUr ? 'font-urdu leading-[1.9]' : ''}`}>
          {bi(lang, 'Rate Your Waiter', 'ویٹر کی سروس کو ریٹ کریں')}
        </h4>

        {waiterOptions.length > 0 && (
          <select
            value={waiterReviewWaiterId}
            onChange={(e) => {
              setWaiterReviewWaiterId(e.target.value);
              setWaiterReviewDone(null);
            }}
            className="w-full h-10 text-xs font-semibold border border-stone-200 rounded-xl px-3 bg-stone-50"
            aria-label="Select waiter to review"
          >
            {waiterOptions.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.role})
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center justify-center gap-2 py-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setWaiterReviewRating(star)}
              className="p-1.5"
              aria-label={`Rate ${star} stars`}
            >
              <Star
                className={`w-7 h-7 ${
                  star <= waiterReviewRating
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-stone-300'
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
                className={`px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[11px] font-semibold text-stone-700 ${
                  isUr ? 'font-urdu leading-[1.6]' : ''
                }`}
              >
                {txt}
              </button>
            );
          })}
        </div>

        <input
          value={waiterReviewComment}
          onChange={(e) => setWaiterReviewComment(e.target.value)}
          placeholder={isUr ? 'رائے لکھیں...' : 'Quick feedback (optional)...'}
          className="w-full h-10 text-xs border border-stone-200 rounded-xl px-3 focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20"
        />

        {waiterReviewDone && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 text-center">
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
                bi(lang, `Thanks! ${waiterReviewRating}★ saved.`, 'شکریہ! آپ کا ریویو محفوظ ہو گیا۔')
              );
              setWaiterReviewComment('');
            }
          }}
          className="w-full min-h-[44px] rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold disabled:opacity-50"
        >
          {submittingWaiterReview
            ? bi(lang, 'Submitting...', 'جمع ہو رہا ہے...')
            : bi(lang, 'Submit Rating', 'ریویو جمع کریں')}
        </button>
      </div>
    </div>
  );
};
