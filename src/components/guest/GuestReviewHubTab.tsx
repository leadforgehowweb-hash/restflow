import React from 'react';
import { BellRing, ChefHat, MessageSquarePlus, Star, Store } from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { PublicRestaurantState, StaffMember, TableState } from '../../types/restaurant';
import { GuestLangMode, URDU_DISHES, bi } from '../../utils/urduGuestCopy';

interface GuestReviewHubTabProps {
  state: PublicRestaurantState;
  table: TableState;
  lang: GuestLangMode;
  chefOptions: StaffMember[];
  waiterOptions: StaffMember[];
  includeRestRev: boolean;
  setIncludeRestRev: (v: boolean) => void;
  restRevRating: number;
  setRestRevRating: (r: number) => void;
  restRevComment: string;
  setRestRevComment: (c: string) => void;
  restRevSuggestion: string;
  setRestRevSuggestion: (s: string) => void;
  includeChefRev: boolean;
  setIncludeChefRev: (v: boolean) => void;
  chefRevId: string;
  setChefRevId: (id: string) => void;
  chefRevDishId: string;
  setChefRevDishId: (id: string) => void;
  chefRevRating: number;
  setChefRevRating: (r: number) => void;
  chefRevComment: string;
  setChefRevComment: (c: string) => void;
  chefRevSuggestion: string;
  setChefRevSuggestion: (s: string) => void;
  includeWaiterRev: boolean;
  setIncludeWaiterRev: (v: boolean) => void;
  waiterReviewWaiterId: string;
  setWaiterReviewWaiterId: (id: string) => void;
  waiterReviewRating: number;
  setWaiterReviewRating: (r: number) => void;
  waiterReviewComment: string;
  setWaiterReviewComment: (c: string) => void;
  unifiedWaiterSuggestion: string;
  setUnifiedWaiterSuggestion: (s: string) => void;
  submittingUnifiedRev: boolean;
  setSubmittingUnifiedRev: (v: boolean) => void;
  unifiedRevDone: string | null;
  setUnifiedRevDone: (msg: string | null) => void;
  apiCall: ApiCallFn;
}

export const GuestReviewHubTab: React.FC<GuestReviewHubTabProps> = ({
  state,
  table,
  lang,
  chefOptions,
  waiterOptions,
  includeRestRev,
  setIncludeRestRev,
  restRevRating,
  setRestRevRating,
  restRevComment,
  setRestRevComment,
  restRevSuggestion,
  setRestRevSuggestion,
  includeChefRev,
  setIncludeChefRev,
  chefRevId,
  setChefRevId,
  chefRevDishId,
  setChefRevDishId,
  chefRevRating,
  setChefRevRating,
  chefRevComment,
  setChefRevComment,
  chefRevSuggestion,
  setChefRevSuggestion,
  includeWaiterRev,
  setIncludeWaiterRev,
  waiterReviewWaiterId,
  setWaiterReviewWaiterId,
  waiterReviewRating,
  setWaiterReviewRating,
  waiterReviewComment,
  setWaiterReviewComment,
  unifiedWaiterSuggestion,
  setUnifiedWaiterSuggestion,
  submittingUnifiedRev,
  setSubmittingUnifiedRev,
  unifiedRevDone,
  setUnifiedRevDone,
  apiCall,
}) => {
  const isUr = lang === 'ur';

  return (
    <div className="space-y-4 pb-2">
      {/* Compact Header Card */}
      <div className="bg-gradient-to-br from-[#8B1E3F] to-[#581026] text-white rounded-3xl p-4 shadow-md flex items-center justify-between gap-3">
        <div>
          <h3 className={`text-sm font-extrabold ${isUr ? 'font-urdu text-base leading-[1.9]' : ''}`}>
            {bi(lang, 'Share Your Feedback', 'اپنی قیمتی رائے دیں')}
          </h3>
          <p className={`text-[11px] text-rose-100 mt-0.5 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            {bi(lang, 'Earn +15 reward points', '+15 انعامی پوائنٹس حاصل کریں')}
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-mono font-bold shrink-0">
          +15 pts
        </span>
      </div>

      {/* Chefs Quick Picker */}
      {chefOptions.length > 0 && (
        <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
          <h4 className={`text-xs font-extrabold text-stone-900 flex items-center gap-1.5 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            <ChefHat className="w-4 h-4 text-[#8B1E3F]" />
            <span>{bi(lang, 'Tap a Chef to Rate', 'شیف منتخب کریں')}</span>
          </h4>

          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {chefOptions.map((ch) => {
              const dishes = state.menu.filter((m) => m.chefId === ch.id);
              const chReviews = (state.chefReviews || []).filter((r) => r.chefId === ch.id);
              const avg =
                chReviews.length > 0
                  ? (chReviews.reduce((s, r) => s + r.rating, 0) / chReviews.length).toFixed(1)
                  : '5.0';
              const active = chefRevId === ch.id;

              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setIncludeChefRev(true);
                    setChefRevId(ch.id);
                    if (dishes[0]) setChefRevDishId(dishes[0].id);
                  }}
                  className={`w-40 shrink-0 rounded-2xl border p-3 text-left space-y-2 transition-colors ${
                    active
                      ? 'border-[#8B1E3F] bg-[#8B1E3F]/[0.04]'
                      : 'border-stone-200 bg-stone-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    {ch.photoUrl ? (
                      <img
                        src={ch.photoUrl}
                        alt={ch.name}
                        className="w-9 h-9 rounded-xl object-cover border border-stone-200"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold text-xs flex items-center justify-center">
                        {ch.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-bold text-amber-700">
                      {avg}
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-stone-900 truncate">{ch.name}</div>
                    <div className="text-[10px] text-stone-500 truncate">
                      {ch.assignedDutyZone || 'Kitchen'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. Restaurant Review */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className={`text-xs font-extrabold text-stone-900 flex items-center gap-2 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            <Store className="w-4 h-4 text-[#8B1E3F]" />
            <span>{bi(lang, 'Restaurant Experience', 'ریسٹورنٹ کا ماحول')}</span>
          </span>
          <input
            type="checkbox"
            checked={includeRestRev}
            onChange={(e) => setIncludeRestRev(e.target.checked)}
            className="w-4 h-4 accent-[#8B1E3F]"
          />
        </label>

        {includeRestRev && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRestRevRating(star)}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= restRevRating
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-stone-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              value={restRevComment}
              onChange={(e) => setRestRevComment(e.target.value)}
              placeholder={isUr ? 'ماحول اور صفائی پر رائے...' : 'How was the ambiance?'}
              className="w-full h-10 text-xs border border-stone-200 rounded-xl px-3"
            />
            <input
              value={restRevSuggestion}
              onChange={(e) => setRestRevSuggestion(e.target.value)}
              placeholder={isUr ? 'کوئی تجویز (اختیاری)...' : 'Suggestion (optional)...'}
              className="w-full h-10 text-xs border border-amber-200/80 bg-amber-50/40 rounded-xl px-3"
            />
          </div>
        )}
      </div>

      {/* 2. Chef & Dish Taste */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className={`text-xs font-extrabold text-stone-900 flex items-center gap-2 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            <ChefHat className="w-4 h-4 text-[#8B1E3F]" />
            <span>{bi(lang, 'Chef & Dish Taste', 'شیف اور ڈش کا ذائقہ')}</span>
          </span>
          <input
            type="checkbox"
            checked={includeChefRev}
            onChange={(e) => setIncludeChefRev(e.target.checked)}
            className="w-4 h-4 accent-[#8B1E3F]"
          />
        </label>

        {includeChefRev && (
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={chefRevId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setChefRevId(nextId);
                  const d = state.menu.find((m) => m.chefId === nextId);
                  setChefRevDishId(d ? d.id : '');
                }}
                className="h-10 text-xs font-semibold border border-stone-200 rounded-xl px-2.5 bg-stone-50"
                aria-label="Select chef"
              >
                {chefOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={chefRevDishId}
                onChange={(e) => setChefRevDishId(e.target.value)}
                className="h-10 text-xs font-semibold border border-stone-200 rounded-xl px-2.5 bg-stone-50"
                aria-label="Select dish"
              >
                <option value="">{bi(lang, 'All Dishes', 'تمام ڈشز')}</option>
                {state.menu
                  .filter((m) => !chefRevId || m.chefId === chefRevId)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {isUr && URDU_DISHES[d.id] ? URDU_DISHES[d.id].name : d.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setChefRevRating(star)}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= chefRevRating
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-stone-300'
                    }`}
                  />
                </button>
              ))}
            </div>

            <input
              value={chefRevComment}
              onChange={(e) => setChefRevComment(e.target.value)}
              placeholder={isUr ? 'ڈش کے ذائقے پر رائے...' : 'How was the taste?'}
              className="w-full h-10 text-xs border border-stone-200 rounded-xl px-3"
            />
            <input
              value={chefRevSuggestion}
              onChange={(e) => setChefRevSuggestion(e.target.value)}
              placeholder={isUr ? 'شیف کے لیے تجویز...' : 'Suggestion for Chef (optional)...'}
              className="w-full h-10 text-xs border border-amber-200/80 bg-amber-50/40 rounded-xl px-3"
            />
          </div>
        )}
      </div>

      {/* 3. Waiter Service */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className={`text-xs font-extrabold text-stone-900 flex items-center gap-2 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            <BellRing className="w-4 h-4 text-[#8B1E3F]" />
            <span>{bi(lang, 'Waiter Service', 'ویٹر سروس')}</span>
          </span>
          <input
            type="checkbox"
            checked={includeWaiterRev}
            onChange={(e) => setIncludeWaiterRev(e.target.checked)}
            className="w-4 h-4 accent-[#8B1E3F]"
          />
        </label>

        {includeWaiterRev && (
          <div className="space-y-2.5 pt-1">
            {waiterOptions.length > 0 && (
              <select
                value={waiterReviewWaiterId}
                onChange={(e) => setWaiterReviewWaiterId(e.target.value)}
                className="w-full h-10 text-xs font-semibold border border-stone-200 rounded-xl px-3 bg-stone-50"
                aria-label="Select waiter"
              >
                {waiterOptions.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setWaiterReviewRating(star)}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= waiterReviewRating
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-stone-300'
                    }`}
                  />
                </button>
              ))}
            </div>

            <input
              value={waiterReviewComment}
              onChange={(e) => setWaiterReviewComment(e.target.value)}
              placeholder={isUr ? 'ویٹر کی سروس پر رائے...' : 'How was the service?'}
              className="w-full h-10 text-xs border border-stone-200 rounded-xl px-3"
            />
            <input
              value={unifiedWaiterSuggestion}
              onChange={(e) => setUnifiedWaiterSuggestion(e.target.value)}
              placeholder={isUr ? 'سروس کے لیے تجویز...' : 'Suggestion (optional)...'}
              className="w-full h-10 text-xs border border-amber-200/80 bg-amber-50/40 rounded-xl px-3"
            />
          </div>
        )}
      </div>

      {unifiedRevDone && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 text-center">
          {unifiedRevDone}
        </div>
      )}

      <button
        type="button"
        disabled={
          submittingUnifiedRev ||
          (!includeRestRev && !includeChefRev && !includeWaiterRev)
        }
        onClick={async () => {
          setSubmittingUnifiedRev(true);
          const res = await apiCall<{ pointsAdded?: number }>(
            '/api/guest/unified-review',
            'POST',
            {
              tableId: table.id,
              restaurant: includeRestRev
                ? {
                    rating: restRevRating,
                    comment: restRevComment,
                    suggestion: restRevSuggestion,
                  }
                : undefined,
              chef:
                includeChefRev && chefRevId
                  ? {
                      chefId: chefRevId,
                      dishId: chefRevDishId || undefined,
                      rating: chefRevRating,
                      comment: chefRevComment,
                      suggestion: chefRevSuggestion,
                    }
                  : undefined,
              waiter:
                includeWaiterRev && waiterReviewWaiterId
                  ? {
                      waiterId: waiterReviewWaiterId,
                      rating: waiterReviewRating,
                      comment: waiterReviewComment,
                      suggestion: unifiedWaiterSuggestion,
                    }
                  : undefined,
            },
            'Feedback submitted!'
          );
          setSubmittingUnifiedRev(false);
          if (res.ok) {
            const pts = res.data?.pointsAdded ?? 15;
            setUnifiedRevDone(
              bi(lang, `Thanks! +${pts} reward points added.`, `شکریہ! +${pts} پوائنٹس شامل ہو گئے۔`)
            );
            setRestRevComment('');
            setRestRevSuggestion('');
            setChefRevComment('');
            setChefRevSuggestion('');
            setWaiterReviewComment('');
            setUnifiedWaiterSuggestion('');
          }
        }}
        className="w-full min-h-[48px] rounded-2xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.99] transition-all"
      >
        <MessageSquarePlus className="w-4 h-4" />
        <span>
          {submittingUnifiedRev
            ? bi(lang, 'Submitting...', 'جمع ہو رہا ہے...')
            : bi(lang, 'Submit Feedback', 'ریویو جمع کریں')}
        </span>
      </button>
    </div>
  );
};
