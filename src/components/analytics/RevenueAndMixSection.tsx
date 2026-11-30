import React, { useMemo, useState } from 'react';
import { Download, TrendingUp } from 'lucide-react';
import { DailySalesPoint, PaymentRecord } from '../../types/restaurant';

interface RevenueAndMixSectionProps {
  currency: string;
  paidTotal: number;
  historicalSales: DailySalesPoint[];
  payments: PaymentRecord[];
  onExportCsv: () => void;
}

export const RevenueAndMixSection: React.FC<RevenueAndMixSectionProps> = ({
  currency,
  paidTotal,
  historicalSales,
  payments,
  onExportCsv,
}) => {
  const [range, setRange] = useState<'today' | '7d'>('7d');

  const chartSeries = useMemo(() => {
    if (range === 'today') {
      return ['11am', '1pm', '3pm', '5pm', '7pm', '9pm', 'Now'].map((label, idx) => ({
        label,
        revenue: idx === 6 ? paidTotal : [820, 1460, 940, 1326, 1710, 1200][idx] || 0,
      }));
    }
    return [
      ...historicalSales.map((d) => ({
        label: d.dateLabel,
        revenue: d.revenue,
      })),
      { label: 'Today (Live)', revenue: paidTotal },
    ];
  }, [range, historicalSales, paidTotal]);

  const maxChartRev = Math.max(1000, ...chartSeries.map((c) => c.revenue));

  const paymentBreakdown = useMemo(() => {
    const totals: Record<string, { method: string; amount: number; count: number }> = {
      JazzCash: { method: 'JazzCash', amount: 0, count: 0 },
      Card: { method: 'Card', amount: 0, count: 0 },
      'Bank Transfer': { method: 'Bank Transfer', amount: 0, count: 0 },
      Cash: { method: 'Cash', amount: 0, count: 0 },
    };
    for (const p of payments) {
      if (!totals[p.method]) totals[p.method] = { method: p.method, amount: 0, count: 0 };
      totals[p.method].amount += p.total;
      totals[p.method].count += 1;
    }
    const grand = Math.max(1, paidTotal);
    return Object.values(totals).map((t) => ({
      ...t,
      pct: Math.round((t.amount / grand) * 100),
    }));
  }, [payments, paidTotal]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#8B1E3F]" />
              <span>Real-Time Revenue Trend</span>
            </h3>
            <p className="text-xs text-gray-500">
              Includes live transactions settled at tables today
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex bg-gray-100 p-0.5 rounded-lg">
              <button
                onClick={() => setRange('today')}
                className={`px-3 py-1 rounded-md text-xs font-semibold ${
                  range === 'today' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                Today Hourly
              </button>
              <button
                onClick={() => setRange('7d')}
                className={`px-3 py-1 rounded-md text-xs font-semibold ${
                  range === '7d' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                7-Day History
              </button>
            </div>
            <button
              onClick={onExportCsv}
              className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="pt-4">
          <div className="h-56 flex items-end gap-3 border-b border-gray-200 pb-2">
            {chartSeries.map((pt, idx) => {
              const heightPct = Math.max(6, Math.round((pt.revenue / maxChartRev) * 100));
              const isLast = idx === chartSeries.length - 1;
              return (
                <div
                  key={pt.label}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-2 group"
                >
                  <span className="text-[11px] font-mono tabular-nums text-gray-500">
                    {currency}
                    {pt.revenue >= 1000 ? `${(pt.revenue / 1000).toFixed(1)}k` : pt.revenue}
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[48px] rounded-t-lg transition-all ${
                      isLast ? 'bg-[#8B1E3F]' : 'bg-gray-200 group-hover:bg-gray-300'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex gap-3 pt-2">
            {chartSeries.map((pt) => (
              <div key={pt.label} className="flex-1 text-center text-[11px] text-gray-500 truncate">
                {pt.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">Payment Methods</h3>
          <p className="text-xs text-gray-500">Today&apos;s settled table mix</p>
        </div>
        <div className="space-y-4">
          {paymentBreakdown.map((pm) => (
            <div key={pm.method} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-gray-800">
                  {pm.method} ({pm.count})
                </span>
                <span className="font-mono tabular-nums text-gray-700">
                  {currency}
                  {pm.amount.toLocaleString()} · {pm.pct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full bg-[#8B1E3F] rounded-full" style={{ width: `${pm.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
