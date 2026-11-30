import React from 'react';
import { Tag, Trash2 } from 'lucide-react';
import { PromoDeal } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface DealsBuilderTabProps {
  deals: PromoDeal[];
  currency: string;
  canEdit: boolean;
  apiCall: ApiCallFn;
  onEditDeal: (deal: PromoDeal) => void;
}

export const DealsBuilderTab: React.FC<DealsBuilderTabProps> = ({
  deals,
  currency,
  canEdit,
  apiCall,
  onEditDeal,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-gray-900">
            Active Combo Deals &amp; Offers ({deals.filter((d) => d.active).length} live on Guest QR Menu)
          </h3>
          <p className="text-xs text-gray-500">
            Guests see a separate Deals section inside their QR menu and can order combos in 1 tap.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {deals.map((deal) => {
          const saveAmt = Math.max(0, deal.originalPrice - deal.dealPrice);
          return (
            <div
              key={deal.id}
              className={`bg-white border rounded-xl p-4 flex gap-4 items-start ${
                deal.active ? 'border-gray-200' : 'border-gray-200 opacity-65'
              }`}
            >
              {deal.imageUrl ? (
                <img
                  src={deal.imageUrl}
                  alt={deal.title}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-xl object-cover border border-gray-200 shrink-0"
                />
              ) : (
                <div className="w-24 h-24 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0 text-[#8B1E3F]">
                  <Tag className="w-6 h-6" />
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#8B1E3F]/10 text-[#8B1E3F] text-[10px] font-bold">
                      {deal.badge}
                    </span>
                    <h4 className="text-sm font-bold text-gray-900 mt-1">{deal.title}</h4>
                    {deal.urduTitle && (
                      <div className="text-xs font-semibold text-[#8B1E3F]">
                        {deal.urduTitle}
                      </div>
                    )}
                  </div>
                  <button
                    disabled={!canEdit}
                    onClick={() =>
                      apiCall(
                        '/api/deals',
                        'POST',
                        { id: deal.id, active: !deal.active },
                        `${deal.title} ${!deal.active ? 'activated' : 'paused'}.`
                      )
                    }
                    className={`px-2 py-1 rounded text-[11px] font-bold shrink-0 ${
                      deal.active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                  >
                    {deal.active ? 'Active' : 'Paused'}
                  </button>
                </div>

                <p className="text-xs text-gray-600 leading-snug">{deal.description}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-gray-100">
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-extrabold font-mono text-gray-900">
                      {currency}
                      {deal.dealPrice}
                    </span>
                    <span className="text-xs font-mono text-gray-400 line-through">
                      {currency}
                      {deal.originalPrice}
                    </span>
                    {saveAmt > 0 && (
                      <span className="text-[11px] font-bold text-emerald-700">
                        Save {currency}
                        {saveAmt}
                      </span>
                    )}
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onEditDeal(deal)}
                        className="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() =>
                          apiCall(
                            `/api/deals/${deal.id}`,
                            'DELETE',
                            undefined,
                            `Removed deal "${deal.title}".`
                          )
                        }
                        className="p-1.5 rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50"
                        aria-label="Delete deal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
