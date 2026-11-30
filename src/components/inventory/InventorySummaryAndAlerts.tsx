import React from 'react';
import { BellRing } from 'lucide-react';
import { InventoryItem } from '../../types/restaurant';

interface InventorySummaryAndAlertsProps {
  currency: string;
  totalItems: number;
  totalInventoryValue: number;
  hisabTotals: {
    totalInAmount: number;
    totalOutAmount: number;
    totalInEntries: number;
    totalOutEntries: number;
  };
  outOfStockItems: InventoryItem[];
  lowStockItems: InventoryItem[];
  warningSoonItems: InventoryItem[];
  canAdjust: boolean;
  onOpenAlertsTab: () => void;
  onQuickIn: (item: InventoryItem) => void;
}

export const InventorySummaryAndAlerts: React.FC<InventorySummaryAndAlertsProps> = ({
  currency,
  totalItems,
  totalInventoryValue,
  hisabTotals,
  outOfStockItems,
  lowStockItems,
  warningSoonItems,
  canAdjust,
  onOpenAlertsTab,
  onQuickIn,
}) => {
  const totalAlertsCount = outOfStockItems.length + lowStockItems.length;

  return (
    <>
      {(totalAlertsCount > 0 || warningSoonItems.length > 0) && (
        <div
          className={`rounded-2xl border p-4 space-y-2.5 ${
            outOfStockItems.length > 0
              ? 'bg-red-50 border-red-200'
              : 'bg-amber-50 border-amber-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing
                className={`w-4 h-4 shrink-0 ${
                  outOfStockItems.length > 0
                    ? 'text-red-600 animate-pulse'
                    : 'text-amber-700 animate-pulse'
                }`}
              />
              <span
                className={`text-xs font-extrabold ${
                  outOfStockItems.length > 0 ? 'text-red-900' : 'text-amber-950'
                }`}
              >
                Pre-Depletion Stock Notification · سامان ختم ہونے سے پہلے الرٹ:
              </span>
              <span className="text-xs font-semibold text-gray-700">
                {outOfStockItems.length > 0 && `${outOfStockItems.length} Khatam (0) · `}
                {lowStockItems.length > 0 && `${lowStockItems.length} Low Alert · `}
                {warningSoonItems.length > 0 && `${warningSoonItems.length} Qareeb-e-Khatam`}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAlertsTab}
              className="text-xs font-extrabold text-[#8B1E3F] hover:underline"
            >
              View Full Alert Center →
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {[...outOfStockItems, ...lowStockItems, ...warningSoonItems]
              .slice(0, 8)
              .map((it) => {
                const isOut = it.quantity <= 0;
                const isLow = it.quantity > 0 && it.quantity <= it.parLevel;
                return (
                  <div
                    key={it.id}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs bg-white ${
                      isOut
                        ? 'border-red-300 text-red-900'
                        : isLow
                        ? 'border-amber-300 text-amber-900'
                        : 'border-yellow-300 text-yellow-900'
                    }`}
                  >
                    <span className="font-bold">{it.name}</span>
                    <span className="font-mono font-extrabold">
                      {it.quantity} / {it.parLevel} {it.unit}
                    </span>
                    {canAdjust && (
                      <button
                        type="button"
                        onClick={() => onQuickIn(it)}
                        className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold hover:bg-emerald-700"
                      >
                        + IN
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs text-gray-500">Total Store Items · کل سامان</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
            {totalItems}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            kg, L, pcs, dozen, bundle &amp; custom units
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs text-gray-500">Current Stock Value · موجودہ مالیت</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
            {currency}
            {totalInventoryValue.toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">Live store balance valuation</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs text-gray-500">IN / OUT Hisab · آمد و خرچ</div>
          <div className="mt-1 flex items-baseline gap-2 flex-wrap">
            <span className="text-sm font-extrabold font-mono text-emerald-700">
              +{currency}
              {hisabTotals.totalInAmount.toLocaleString()}
            </span>
            <span className="text-gray-300">/</span>
            <span className="text-sm font-extrabold font-mono text-rose-700">
              -{currency}
              {hisabTotals.totalOutAmount.toLocaleString()}
            </span>
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            {hisabTotals.totalInEntries} IN entries · {hisabTotals.totalOutEntries} OUT entries
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAlertsTab}
          className="text-left bg-white border border-gray-200 hover:border-amber-300 rounded-xl p-4 transition-colors"
        >
          <div className="text-xs text-gray-500">Low Stock Alerts · ختم ہونے والے</div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              totalAlertsCount > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {totalAlertsCount}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            {totalAlertsCount > 0
              ? `${outOfStockItems.length} out · ${lowStockItems.length} below limit`
              : 'Sab stock limit se zyada hai'}
          </div>
        </button>
      </div>
    </>
  );
};
