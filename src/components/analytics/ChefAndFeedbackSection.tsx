import React from 'react';
import { ChefHat, MessageSquareText, Star } from 'lucide-react';
import { MenuItem, StaffMember } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface ChefAnalyticsRow {
  chef: StaffMember;
  totalPct: number;
  reviewsCount: number;
  avgStars: string | number;
  dishes: MenuItem[];
}

interface FeedbackFeedItem {
  id: string;
  targetType: 'Restaurant' | 'Chef & Dish' | 'Waiter';
  targetName: string;
  tableLabel: string;
  rating: number;
  comment: string;
  suggestion: string;
  createdAt: number;
}

interface ChefAndFeedbackSectionProps {
  chefAnalytics: ChefAnalyticsRow[];
  totalChefReviews: number;
  combinedSuggestionsFeed: FeedbackFeedItem[];
  canReward: boolean;
  apiCall?: ApiCallFn;
}

export const ChefAndFeedbackSection: React.FC<ChefAndFeedbackSectionProps> = ({
  chefAnalytics,
  totalChefReviews,
  combinedSuggestionsFeed,
  canReward,
  apiCall,
}) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-[#8B1E3F]" />
              <span>Chef &amp; Dish Ratings Leaderboard (شیف کارکردگی)</span>
            </h3>
            <p className="text-xs text-gray-500">
              Dishes prepared, guest ratings, total performance %, aur reward points.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md">
            {totalChefReviews} Dish Reviews
          </span>
        </div>

        <div className="space-y-3">
          {chefAnalytics.map(({ chef, totalPct, reviewsCount, avgStars, dishes }) => (
            <div
              key={chef.id}
              className="border border-gray-200 rounded-xl p-3.5 space-y-2 bg-gray-50/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-gray-900">{chef.name}</div>
                  <div className="text-[11px] text-gray-500">
                    {chef.employeeCode} · {chef.assignedDutyZone || 'Kitchen'} · {reviewsCount} reviews
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold inline-flex items-center gap-1">
                    {avgStars}
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold font-mono">
                    {totalPct}%
                  </span>
                  {apiCall && (
                    <button
                      type="button"
                      disabled={!canReward}
                      onClick={() =>
                        apiCall(
                          `/api/staff/${chef.id}/reward`,
                          'POST',
                          { amount: 500, note: 'Top Chef Dish Quality Bonus' },
                          `Rs. 500 bonus awarded to ${chef.name}!`
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#8B1E3F] text-white text-[11px] font-semibold hover:bg-[#731834] disabled:opacity-40"
                    >
                      + Bonus Rs.500
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {dishes.map((d) => (
                  <span
                    key={d.id}
                    className="px-2 py-0.5 rounded bg-white border border-gray-200 text-[11px] text-gray-700 font-medium"
                  >
                    {d.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <MessageSquareText className="w-4 h-4 text-[#8B1E3F]" />
              <span>Guest Reviews &amp; Suggestions Feed (تجاویز اور آراء)</span>
            </h3>
            <p className="text-xs text-gray-500">
              Restaurant, Chef/Dish, aur Waiter ke guest star reviews aur improvement suggestions.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md">
            {combinedSuggestionsFeed.length} Entries
          </span>
        </div>

        <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
          {combinedSuggestionsFeed.length === 0 ? (
            <p className="text-xs text-gray-500 py-4 text-center">
              No guest feedback or suggestions yet.
            </p>
          ) : (
            combinedSuggestionsFeed.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border border-gray-200 bg-gray-50/50 space-y-1 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        item.targetType === 'Restaurant'
                          ? 'bg-purple-50 text-purple-800 border border-purple-200'
                          : item.targetType === 'Chef & Dish'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-sky-50 text-sky-800 border border-sky-200'
                      }`}
                    >
                      {item.targetType}
                    </span>
                    <span className="font-bold text-gray-900 truncate">{item.targetName}</span>
                    <span className="text-[11px] text-gray-400">· {item.tableLabel}</span>
                  </div>
                  <span className="inline-flex items-center gap-0.5 font-mono font-bold text-amber-700">
                    {item.rating}.0
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  </span>
                </div>
                {item.comment && <div className="text-gray-700">{item.comment}</div>}
                {item.suggestion && (
                  <div className="text-[11px] text-[#8B1E3F] font-semibold bg-[#8B1E3F]/5 border border-[#8B1E3F]/15 rounded px-2 py-1">
                    Suggestion: {item.suggestion}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
