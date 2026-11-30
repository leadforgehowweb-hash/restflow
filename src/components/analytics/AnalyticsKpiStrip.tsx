import React from 'react';
import { Star } from 'lucide-react';

interface AnalyticsKpiStripProps {
  currency: string;
  paidTotal: number;
  pendingOpenValue: number;
  netCashEstimate: number;
  todayExpenses: number;
  orderCount: number;
  paidTax: number;
  aov: number;
  paidTips: number;
  avgRating: string;
  reviewCount: number;
}

export const AnalyticsKpiStrip: React.FC<AnalyticsKpiStripProps> = ({
  currency,
  paidTotal,
  pendingOpenValue,
  netCashEstimate,
  todayExpenses,
  orderCount,
  paidTax,
  aov,
  paidTips,
  avgRating,
  reviewCount,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Today Settled Revenue</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
          {currency}
          {paidTotal.toLocaleString()}
        </div>
        <div className="text-xs text-emerald-700 mt-1 font-medium">
          +{currency}
          {pendingOpenValue.toLocaleString()} open on floor
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Expenses · Net Estimate</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
          {currency}
          {netCashEstimate.toLocaleString()}
        </div>
        <div className="text-xs text-rose-600 mt-1 font-medium">
          -{currency}
          {todayExpenses.toLocaleString()} kharchay today
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Settled Checks</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
          {orderCount}
        </div>
        <div className="text-xs text-gray-500 mt-1">Tax collected: {currency}{paidTax.toLocaleString()}</div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Average Order Value</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
          {currency}
          {aov.toLocaleString()}
        </div>
        <div className="text-xs text-gray-500 mt-1">Per table / token check</div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Staff Tips Collected</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
          {currency}
          {paidTips.toLocaleString()}
        </div>
        <div className="text-xs text-gray-500 mt-1">Via Split &amp; Pay</div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Guest Review Score</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1 flex items-center gap-1.5">
          <span>{avgRating}</span>
          <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
        </div>
        <div className="text-xs text-gray-500 mt-1">
          From {reviewCount} verified receipts
        </div>
      </div>
    </div>
  );
};
