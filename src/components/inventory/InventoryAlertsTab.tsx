import React from 'react';
import { Check } from 'lucide-react';
import { InventoryItem } from '../../types/restaurant';

interface InventoryAlertsTabProps {
  currency: string;
  outOfStockItems: InventoryItem[];
  lowStockItems: InventoryItem[];
  warningSoonItems: InventoryItem[];
  canAdjust: boolean;
  onAddNewWithLimit: () => void;
  onOpenStockIn: (item: InventoryItem) => void;
  onEditItem: (item: InventoryItem) => void;
}

export const InventoryAlertsTab: React.FC<InventoryAlertsTabProps> = ({
  currency,
  outOfStockItems,
  lowStockItems,
  warningSoonItems,
  canAdjust,
  onAddNewWithLimit,
  onOpenStockIn,
  onEditItem,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-extrabold text-amber-950">
            Pre-Depletion Stock Notification System · اسٹاک ختم ہونے سے پہلے الرٹ سسٹم
          </div>
          <div className="text-xs text-amber-900 mt-0.5">
            Jab bhi kisi item ka balance us ki Alert Limit (Par Level) se kam ya barabar hoga, top bar bell aur live toast alert chal parega.
          </div>
        </div>
        <button
          type="button"
          disabled={!canAdjust}
          onClick={onAddNewWithLimit}
          className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-40"
        >
          + Add Item with Custom Alert Limit
        </button>
      </div>

      {outOfStockItems.length === 0 &&
      lowStockItems.length === 0 &&
      warningSoonItems.length === 0 ? (
        <div className="py-10 text-center space-y-2 border border-dashed border-emerald-200 rounded-xl bg-emerald-50/40">
          <Check className="w-8 h-8 text-emerald-600 mx-auto" />
          <div className="text-sm font-bold text-emerald-900">
            Tamam Store Items Optimal Hain!
          </div>
          <div className="text-xs text-emerald-700">
            Koi bhi item apni minimum alert limit se neeche nahi hai.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...outOfStockItems, ...lowStockItems, ...warningSoonItems].map((item) => {
            const isOut = item.quantity <= 0;
            const isLow = item.quantity > 0 && item.quantity <= item.parLevel;
            const suggestedOrder = Math.max(
              1,
              Number((item.parLevel * 2 - item.quantity).toFixed(2))
            );
            const estBuyCost = Math.round(suggestedOrder * item.unitCost);

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  isOut
                    ? 'bg-red-50/60 border-red-200'
                    : isLow
                    ? 'bg-amber-50/60 border-amber-200'
                    : 'bg-yellow-50/50 border-yellow-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md mb-1 ${
                        isOut
                          ? 'bg-red-600 text-white'
                          : isLow
                          ? 'bg-amber-600 text-white'
                          : 'bg-yellow-500 text-gray-950'
                      }`}
                    >
                      {isOut
                        ? 'Out of Stock · بالکل ختم'
                        : isLow
                        ? 'Low Stock Alert · جلد منگوائیں'
                        : 'Running Low Soon · ختم ہونے کے قریب'}
                    </span>
                    <div className="text-sm font-extrabold text-gray-900">
                      {item.name} {item.urduName ? `(${item.urduName})` : ''}
                    </div>
                    <div className="text-xs text-gray-600">
                      Supplier: {item.supplier} · {item.category}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-mono font-extrabold text-gray-900">
                      {item.quantity} {item.unit}
                    </div>
                    <div className="text-[11px] text-gray-600">
                      Alert at: {item.parLevel} {item.unit}
                    </div>
                  </div>
                </div>

                <div className="bg-white/90 border border-gray-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-gray-600">
                    Suggested Purchase:{' '}
                    <strong className="font-mono text-gray-900">
                      +{suggestedOrder} {item.unit}
                    </strong>
                  </span>
                  <span className="font-mono font-bold text-gray-800">
                    Est. {currency}
                    {estBuyCost.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canAdjust}
                    onClick={() => onOpenStockIn(item)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold disabled:opacity-40"
                  >
                    + Stock IN ({item.unit})
                  </button>
                  <button
                    type="button"
                    disabled={!canAdjust}
                    onClick={() => onEditItem(item)}
                    className="px-3 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Edit Alert Limit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
