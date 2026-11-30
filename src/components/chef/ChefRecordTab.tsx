import React from 'react';
import { ChefHat, MessageSquare, Star, UtensilsCrossed } from 'lucide-react';
import { StaffMember } from '../../types/restaurant';
import { ChefRecordSummary } from '../../utils/chefRecords';

interface ChefRecordTabProps {
  selectedChef: StaffMember;
  chefRecord: ChefRecordSummary;
}

export const ChefRecordTab: React.FC<ChefRecordTabProps> = ({
  selectedChef,
  chefRecord,
}) => {
  return (
    <div className="space-y-5">
      {/* Dishes Cooked Breakdown by S / M / L */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-gray-900">
              {selectedChef.name} — Dishes Cooked Record (S / M / L) · بنائی گئی ڈشز کا مکمل ریکارڈ
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Is chef ne kul kitni dishes pakayi aur Small (S), Medium (M), Large (L) kitni theen — live count.
            </p>
          </div>
          <div className="text-xs font-mono font-bold text-gray-600">
            Active Queue: {chefRecord.inProgressCounts.queued} queued ·{' '}
            {chefRecord.inProgressCounts.preparing} cooking
          </div>
        </div>

        {chefRecord.dishBreakdown.length === 0 ? (
          <div className="text-xs text-gray-500 py-6 text-center">
            Abhi tak koi completed dish record nahi hui.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
                  <th className="py-2 pr-3">Dish · ڈش کا نام</th>
                  <th className="py-2 px-3 text-center">Small (S)</th>
                  <th className="py-2 px-3 text-center">Medium (M)</th>
                  <th className="py-2 px-3 text-center">Large (L)</th>
                  <th className="py-2 pl-3 text-right">Total Cooked · کل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {chefRecord.dishBreakdown.map((d) => (
                  <tr key={d.menuItemId}>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        {d.imageUrl ? (
                          <img
                            src={d.imageUrl}
                            alt={d.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                            <UtensilsCrossed className="w-4 h-4 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-gray-900">{d.name}</div>
                          {d.urduName && (
                            <div className="text-[11px] font-semibold text-[#8B1E3F]">
                              {d.urduName}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-sky-800">
                      {d.S}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-amber-800">
                      {d.M}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-800">
                      {d.L}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono font-black text-sm text-gray-900">
                      {d.totalQty}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reviews, Guest Feedback & Suggestions for this Chef */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                Reviews &amp; Guest Feedback · فیڈبیک ({chefRecord.reviewsCount})
              </span>
            </h3>
            <span className="font-mono text-xs font-bold text-amber-600 inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span>{chefRecord.avgRating} / 5.0</span>
            </span>
          </div>

          {chefRecord.reviews.length === 0 ? (
            <div className="text-xs text-gray-500 py-4">
              Abhi tak is chef ke liye koi review nahi mila.
            </div>
          ) : (
            <div className="space-y-2.5">
              {chefRecord.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-gray-900">
                      {rev.tableLabel}
                      {rev.dishName ? ` · ${rev.dishName}` : ''}
                    </span>
                    <span className="font-mono font-bold text-amber-600">
                      {rev.rating}.0 ★
                    </span>
                  </div>
                  {rev.comment && <p className="text-gray-700">{rev.comment}</p>}
                  <div className="text-[10px] text-gray-400">
                    {new Date(rev.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
            <ChefHat className="w-4 h-4 text-[#8B1E3F]" />
            <span>
              Guest Suggestions for {selectedChef.name} · مہمانوں کی تجاویز (
              {chefRecord.suggestionsList.length})
            </span>
          </h3>

          {chefRecord.suggestionsList.length === 0 ? (
            <div className="text-xs text-gray-500 py-4">
              Abhi tak koi suggestion nahi likhi gayi.
            </div>
          ) : (
            <div className="space-y-2.5">
              {chefRecord.suggestionsList.map((sug) => (
                <div
                  key={sug.id}
                  className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-bold text-amber-950">
                    <span>
                      {sug.tableLabel}
                      {sug.dishName ? ` · ${sug.dishName}` : ''}
                    </span>
                    <span className="font-mono text-amber-700">{sug.rating}.0 ★</span>
                  </div>
                  <p className="text-gray-800 font-medium">{sug.suggestion}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
