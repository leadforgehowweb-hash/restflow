import React from 'react';
import { ChefHat, MessageSquare, Star } from 'lucide-react';
import { PublicRestaurantState } from '../../types/restaurant';
import { computeAllChefRecords } from '../../utils/chefRecords';

interface KdsChefRecordsViewProps {
  state: PublicRestaurantState;
  isDark: boolean;
}

export const KdsChefRecordsView: React.FC<KdsChefRecordsViewProps> = ({ state, isDark }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
      {computeAllChefRecords(state).map((rec) => (
        <div
          key={rec.chef.id}
          className={`rounded-2xl border p-5 space-y-4 ${
            isDark
              ? 'bg-slate-900 border-slate-800 text-slate-100'
              : 'bg-white border-gray-200 text-gray-900'
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b pb-3 border-slate-700/40">
            <div className="flex items-center gap-3 min-w-0">
              {rec.chef.photoUrl ? (
                <img
                  src={rec.chef.photoUrl}
                  alt={rec.chef.name}
                  className="w-12 h-12 rounded-xl object-cover border border-amber-400/50 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#8B1E3F] text-white font-black flex items-center justify-center shrink-0">
                  <ChefHat className="w-6 h-6" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-base font-black truncate">{rec.chef.name}</div>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                  {rec.chef.employeeCode || rec.chef.id} · {rec.chef.assignedDutyZone || 'Kitchen'}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-lg font-black text-amber-400 inline-flex items-center gap-1">
                <span>{rec.avgRating}</span>
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              </div>
              <div className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                {rec.reviewsCount} reviews
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div
              className={`rounded-xl p-2.5 border ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="text-[10px] font-bold opacity-75">Total · کل</div>
              <div className="text-xl font-black font-mono tabular-nums">
                {rec.totalDishesCooked}
              </div>
            </div>
            <div
              className={`rounded-xl p-2.5 border ${
                isDark
                  ? 'bg-sky-950/60 border-sky-700/60 text-sky-200'
                  : 'bg-sky-50 border-sky-200 text-sky-900'
              }`}
            >
              <div className="text-[10px] font-bold">Small (S)</div>
              <div className="text-xl font-black font-mono tabular-nums">{rec.sizeCounts.S}</div>
            </div>
            <div
              className={`rounded-xl p-2.5 border ${
                isDark
                  ? 'bg-amber-950/60 border-amber-700/60 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="text-[10px] font-bold">Medium (M)</div>
              <div className="text-xl font-black font-mono tabular-nums">{rec.sizeCounts.M}</div>
            </div>
            <div
              className={`rounded-xl p-2.5 border ${
                isDark
                  ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="text-[10px] font-bold">Large (L)</div>
              <div className="text-xl font-black font-mono tabular-nums">{rec.sizeCounts.L}</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider opacity-80">
              Dishes Prepared · بنائی گئی ڈشز
            </div>
            {rec.dishBreakdown.length === 0 ? (
              <div className="text-xs opacity-60">Abhi tak koi dish complete nahi hui.</div>
            ) : (
              <div className="space-y-1.5">
                {rec.dishBreakdown.map((d) => (
                  <div
                    key={d.menuItemId}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{d.name}</div>
                      {d.urduName && (
                        <div
                          className={`text-[11px] font-semibold ${
                            isDark ? 'text-amber-300' : 'text-[#8B1E3F]'
                          }`}
                        >
                          {d.urduName}
                        </div>
                      )}
                    </div>
                    <div className="font-mono font-bold text-[11px] shrink-0 whitespace-nowrap">
                      S:{d.S} · M:{d.M} · L:{d.L} ·{' '}
                      <span className="text-sm font-black text-emerald-400">{d.totalQty}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-700/40">
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              <span>Feedback &amp; Suggestions · فیڈبیک اور تجاویز</span>
            </div>
            {rec.reviews.length === 0 ? (
              <div className="text-xs opacity-60">No guest reviews yet.</div>
            ) : (
              <div className="space-y-2">
                {rec.reviews.slice(0, 3).map((rv) => (
                  <div
                    key={rv.id}
                    className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>
                        {rv.tableLabel}
                        {rv.dishName ? ` · ${rv.dishName}` : ''}
                      </span>
                      <span className="font-mono text-amber-400">{rv.rating}.0 ★</span>
                    </div>
                    {rv.comment && <div className="opacity-90">{rv.comment}</div>}
                    {rv.suggestion && (
                      <div
                        className={`text-[11px] font-semibold ${
                          isDark ? 'text-amber-300' : 'text-[#8B1E3F]'
                        }`}
                      >
                        Suggestion: {rv.suggestion}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
