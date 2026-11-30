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
  return (
    <div className="space-y-3.5">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#8B1E3F] to-[#5e1229] text-white rounded-2xl p-4 space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wide text-rose-100">
          {bi(lang, 'All-in-One Feedback & Suggestions', 'ایک ہی جگہ مکمل ریویو اور تجویز')}
        </div>
        <h3 className="text-sm font-extrabold">
          {bi(
            lang,
            'Rate Restaurant, Chefs & Waiter Together',
            'ریسٹورنٹ، شیف اور ویٹر کو اسٹارز اور مشورہ دیں'
          )}
        </h3>
        <p className="text-[11px] text-rose-100 leading-snug">
          {bi(
            lang,
            'Tap any Chef or their Dish below, give stars, feedback & suggestions in 1 place (+15 pts each).',
            'نیچے کسی بھی شیف اور ان کی ڈش پر کلک کریں، اسٹار دیں اور اپنی قیمتی تجویز لکھیں۔'
          )}
        </p>
      </div>

      {/* All Chefs & Their Prepared Dishes Directory */}
      <div className="bg-white border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
            <ChefHat className="w-4 h-4 text-[#8B1E3F]" />
            <span>
              {bi(lang, 'Our Chefs & Their Dishes', 'ہمارے تمام شیفس اور ان کی ڈشز')}
            </span>
          </h4>
          <span className="text-[10px] font-mono font-bold text-[#8B1E3F] bg-[#8B1E3F]/5 px-2 py-0.5 rounded">
            {chefOptions.length} {bi(lang, 'Chefs', 'شیفس')}
          </span>
        </div>

        <div className="space-y-2.5">
          {chefOptions.map((ch) => {
            const dishes = state.menu.filter((m) => m.chefId === ch.id);
            const chReviews = (state.chefReviews || []).filter((r) => r.chefId === ch.id);
            const avg =
              chReviews.length > 0
                ? (
                    chReviews.reduce((s, r) => s + r.rating, 0) / chReviews.length
                  ).toFixed(1)
                : '5.0';
            const isSelectedChef = chefRevId === ch.id;

            return (
              <div
                key={ch.id}
                onClick={() => {
                  setIncludeChefRev(true);
                  setChefRevId(ch.id);
                  if (dishes[0]) setChefRevDishId(dishes[0].id);
                }}
                className={`rounded-xl border p-2.5 space-y-2 cursor-pointer transition-colors ${
                  isSelectedChef
                    ? 'border-[#8B1E3F] bg-[#8B1E3F]/[0.04]'
                    : 'border-gray-200 bg-gray-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {ch.photoUrl ? (
                      <img
                        src={ch.photoUrl}
                        alt={ch.name}
                        className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold text-[11px] flex items-center justify-center shrink-0">
                        {ch.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((w) => w[0]?.toUpperCase() || '')
                          .join('')}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-gray-900 truncate">
                        {ch.name}
                      </div>
                      <div className="text-[10px] text-gray-500 truncate">
                        {ch.assignedDutyZone || 'Kitchen'} · {dishes.length}{' '}
                        {bi(lang, 'dishes', 'ڈشز')}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded shrink-0">
                    {avg}
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    <span className="text-[10px] text-gray-500">({chReviews.length})</span>
                  </span>
                </div>

                {dishes.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {dishes.map((dish) => {
                      const urDish = URDU_DISHES[dish.id]?.name;
                      const activeDish = isSelectedChef && chefRevDishId === dish.id;
                      return (
                        <button
                          key={dish.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIncludeChefRev(true);
                            setChefRevId(ch.id);
                            setChefRevDishId(dish.id);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                            activeDish
                              ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {lang === 'ur' && urDish ? urDish : dish.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 1-Place Unified Review & Suggestion Form */}
      <div className="space-y-3">
        {/* 1. Restaurant Review */}
        <div className="bg-white border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
              <Store className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                {bi(lang, '1. Restaurant Feedback', '1. ریسٹورنٹ کا معیار و ماحول')}
              </span>
            </span>
            <input
              type="checkbox"
              checked={includeRestRev}
              onChange={(e) => setIncludeRestRev(e.target.checked)}
              className="w-4 h-4 accent-[#8B1E3F]"
            />
          </label>

          {includeRestRev && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRestRevRating(star)}
                    className="p-1"
                    aria-label={`Restaurant ${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= restRevRating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-[11px] font-mono font-bold text-amber-700 ml-1">
                  {restRevRating}.0 ★
                </span>
              </div>
              <input
                value={restRevComment}
                onChange={(e) => setRestRevComment(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'ریسٹورنٹ کی صفائی، ماحول یا کھانے پر رائے...'
                    : 'Feedback on restaurant ambiance, cleanliness & food...'
                }
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
              />
              <input
                value={restRevSuggestion}
                onChange={(e) => setRestRevSuggestion(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'تجویز / مشورہ (اختیاری)...'
                    : 'Suggestion to improve restaurant (تجویز / مشورہ)...'
                }
                className="w-full text-xs border border-amber-200 bg-amber-50/40 rounded-lg px-2.5 py-2"
              />
            </div>
          )}
        </div>

        {/* 2. Chef & Dish Review */}
        <div className="bg-white border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
              <ChefHat className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                {bi(lang, '2. Chef & Dish Taste', '2. شیف اور ڈش کا ذائقہ')}
              </span>
            </span>
            <input
              type="checkbox"
              checked={includeChefRev}
              onChange={(e) => setIncludeChefRev(e.target.checked)}
              className="w-4 h-4 accent-[#8B1E3F]"
            />
          </label>

          {includeChefRev && (
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={chefRevId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setChefRevId(nextId);
                    const d = state.menu.find((m) => m.chefId === nextId);
                    setChefRevDishId(d ? d.id : '');
                  }}
                  className="text-xs font-semibold border border-gray-200 rounded-lg px-2 py-2 bg-gray-50"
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
                  className="text-xs font-semibold border border-gray-200 rounded-lg px-2 py-2 bg-gray-50"
                  aria-label="Select dish"
                >
                  <option value="">{bi(lang, 'All Dishes', 'تمام ڈشز')}</option>
                  {state.menu
                    .filter((m) => !chefRevId || m.chefId === chefRevId)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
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
                    aria-label={`Chef ${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= chefRevRating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-[11px] font-mono font-bold text-amber-700 ml-1">
                  {chefRevRating}.0 ★
                </span>
              </div>

              <input
                value={chefRevComment}
                onChange={(e) => setChefRevComment(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'ڈش کے ذائقے یا شیف کے بارے میں رائے...'
                    : 'Feedback on dish taste, spice & freshness...'
                }
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
              />
              <input
                value={chefRevSuggestion}
                onChange={(e) => setChefRevSuggestion(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'ڈش یا شیف کے لیے تجویز (اختیاری)...'
                    : 'Suggestion for Chef / Dish (تجویز)...'
                }
                className="w-full text-xs border border-amber-200 bg-amber-50/40 rounded-lg px-2.5 py-2"
              />
            </div>
          )}
        </div>

        {/* 3. Waiter Review */}
        <div className="bg-white border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                {bi(lang, '3. Waiter Service Review', '3. ویٹر کی سروس کا ریویو')}
              </span>
            </span>
            <input
              type="checkbox"
              checked={includeWaiterRev}
              onChange={(e) => setIncludeWaiterRev(e.target.checked)}
              className="w-4 h-4 accent-[#8B1E3F]"
            />
          </label>

          {includeWaiterRev && (
            <div className="space-y-2 pt-1">
              {waiterOptions.length > 0 && (
                <select
                  value={waiterReviewWaiterId}
                  onChange={(e) => setWaiterReviewWaiterId(e.target.value)}
                  className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-2 bg-gray-50"
                  aria-label="Select waiter"
                >
                  {waiterOptions.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.employeeCode || w.role})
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
                    aria-label={`Waiter ${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= waiterReviewRating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-[11px] font-mono font-bold text-amber-700 ml-1">
                  {waiterReviewRating}.0 ★
                </span>
              </div>

              <input
                value={waiterReviewComment}
                onChange={(e) => setWaiterReviewComment(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'ویٹر کے رویے اور رفتار پر رائے...'
                    : 'Feedback on waiter politeness & speed...'
                }
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
              />
              <input
                value={unifiedWaiterSuggestion}
                onChange={(e) => setUnifiedWaiterSuggestion(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'ویٹر سروس کے لیے تجویز (اختیاری)...'
                    : 'Suggestion for Waiter service (تجویز)...'
                }
                className="w-full text-xs border border-amber-200 bg-amber-50/40 rounded-lg px-2.5 py-2"
              />
            </div>
          )}
        </div>

        {unifiedRevDone && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 text-center">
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
              'All reviews & suggestions submitted!'
            );
            setSubmittingUnifiedRev(false);
            if (res.ok) {
              const pts = res.data?.pointsAdded ?? 15;
              setUnifiedRevDone(
                bi(
                  lang,
                  `Thank you! Reviews & suggestions saved (+${pts} table reward pts).`,
                  `شکریہ! آپ کے ریویو اور تجاویز جمع ہو گئیں (+${pts} پوائنٹس)۔`
                )
              );
              setRestRevComment('');
              setRestRevSuggestion('');
              setChefRevComment('');
              setChefRevSuggestion('');
              setWaiterReviewComment('');
              setUnifiedWaiterSuggestion('');
            }
          }}
          className="w-full min-h-[46px] rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>
            {submittingUnifiedRev
              ? bi(lang, 'Submitting...', 'جمع ہو رہا ہے...')
              : bi(
                  lang,
                  'Submit All Reviews & Suggestions',
                  'تمام ریویو اور تجاویز جمع کریں'
                )}
          </span>
        </button>
      </div>
    </div>
  );
};
