import React, { useMemo, useState } from 'react';
import { Award } from 'lucide-react';
import { StaffMember, WaiterReview, WaiterServiceLog } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

type WaiterPeriod = 'daily' | 'weekly' | 'monthly';

interface WaiterServiceLeaderboardProps {
  currency: string;
  staff: StaffMember[];
  waiterServiceLogs: WaiterServiceLog[];
  waiterReviews: WaiterReview[];
  canReward: boolean;
  apiCall?: ApiCallFn;
}

export const WaiterServiceLeaderboard: React.FC<WaiterServiceLeaderboardProps> = ({
  currency,
  staff,
  waiterServiceLogs,
  waiterReviews,
  canReward,
  apiCall,
}) => {
  const [waiterPeriod, setWaiterPeriod] = useState<WaiterPeriod>('daily');

  const waiterAnalytics = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const cutoff =
      waiterPeriod === 'daily'
        ? now - dayMs
        : waiterPeriod === 'weekly'
        ? now - 7 * dayMs
        : now - 30 * dayMs;

    const periodLogs = waiterServiceLogs.filter((l) => l.arrivedAt >= cutoff);
    const periodReviews = waiterReviews.filter((r) => r.createdAt >= cutoff);

    const waiterStaff = staff.filter(
      (s) =>
        s.role === 'waiter' ||
        periodLogs.some((l) => l.waiterId === s.id) ||
        periodReviews.some((r) => r.waiterId === s.id)
    );

    const rows = waiterStaff.map((st) => {
      const logs = periodLogs.filter((l) => l.waiterId === st.id);
      const reviews = periodReviews.filter((r) => r.waiterId === st.id);

      const yesCount = logs.filter((l) => l.guestConfirmed === 'yes').length;
      const noCount = logs.filter((l) => l.guestConfirmed === 'no').length;
      const confirmedTotal = yesCount + noCount;
      const yesRatioPct =
        confirmedTotal > 0 ? Math.round((yesCount / confirmedTotal) * 100) : 100;

      const avgRespSec =
        logs.length > 0
          ? Math.round(logs.reduce((s, l) => s + l.responseSec, 0) / logs.length)
          : st.avgResponseSec || 0;

      const onTimeCount = logs.filter(
        (l) => l.responseSec <= 60 && l.guestConfirmed !== 'no'
      ).length;
      const onTimePct = logs.length > 0 ? Math.round((onTimeCount / logs.length) * 100) : 100;

      const avgStarNum =
        reviews.length > 0
          ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
          : 5;
      const starPct = Math.round((avgStarNum / 5) * 100);

      const serviceRatio =
        logs.length === 0 && reviews.length === 0
          ? 0
          : Math.round(yesRatioPct * 0.5 + onTimePct * 0.3 + starPct * 0.2);

      return {
        staff: st,
        callsHandled: logs.length,
        yesCount,
        noCount,
        yesRatioPct,
        avgRespSec,
        serviceRatio,
        periodReviewCount: reviews.length,
        lifetimeReviewCount: st.reviewsCount ?? reviews.length,
        avgRating: reviews.length > 0 ? avgStarNum.toFixed(1) : '—',
      };
    });

    const sorted = rows.sort(
      (a, b) =>
        b.serviceRatio - a.serviceRatio ||
        b.periodReviewCount - a.periodReviewCount ||
        a.avgRespSec - b.avgRespSec
    );

    const maxPeriodReviews = Math.max(1, ...sorted.map((r) => r.periodReviewCount));

    return {
      rows: sorted,
      totalCalls: periodLogs.length,
      totalYes: periodLogs.filter((l) => l.guestConfirmed === 'yes').length,
      totalNo: periodLogs.filter((l) => l.guestConfirmed === 'no').length,
      totalReviews: periodReviews.length,
      recentReviews: periodReviews.slice(0, 6),
      maxPeriodReviews,
    };
  }, [staff, waiterServiceLogs, waiterReviews, waiterPeriod]);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div>
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-[#8B1E3F]" />
            <span>
              Waiter Service Ratio &amp; Review Rewards · ویٹر سروس ریشو اور انعامات
            </span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Tracks Guest Yes/No arrival verification, response speed, and total Waiter Reviews collected so top waiters can be rewarded.
          </p>
        </div>

        <div className="inline-flex bg-gray-100 p-1 rounded-lg">
          {(
            [
              { id: 'daily', label: 'Daily · آج' },
              { id: 'weekly', label: 'Weekly · ہفتہ وار' },
              { id: 'monthly', label: 'Monthly · ماہانہ' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setWaiterPeriod(p.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                waiterPeriod === p.id
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="text-gray-500">Waiter Calls ({waiterPeriod})</div>
          <div className="text-lg font-bold font-mono tabular-nums text-gray-900 mt-0.5">
            {waiterAnalytics.totalCalls}
          </div>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="text-gray-500">Guest Confirmed Yes</div>
          <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
            {waiterAnalytics.totalYes}{' '}
            <span className="text-xs font-normal text-red-600">
              / {waiterAnalytics.totalNo} No
            </span>
          </div>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="text-gray-500">Period Waiter Reviews</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[#8B1E3F] mt-0.5">
            {waiterAnalytics.totalReviews}
          </div>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="text-gray-500">Top Service Ratio</div>
          <div className="text-lg font-bold font-mono tabular-nums text-gray-900 mt-0.5">
            {waiterAnalytics.rows[0]?.serviceRatio ?? 0}%
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] text-gray-500">
              <th className="py-2.5 pr-3">Waiter · ویٹر</th>
              <th className="py-2.5 px-3 text-right">Calls</th>
              <th className="py-2.5 px-3 text-right">Yes / No Verified</th>
              <th className="py-2.5 px-3 text-right">Avg Time</th>
              <th className="py-2.5 px-3 text-right">Service Ratio</th>
              <th className="py-2.5 px-3 text-right">Reviews (Period / Total)</th>
              <th className="py-2.5 px-3 text-right">Rewards Paid</th>
              {canReward && apiCall && <th className="py-2.5 pl-3 text-right">Inaam / Bonus</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {waiterAnalytics.rows.map((r, idx) => {
              const isTopReviewer =
                r.periodReviewCount > 0 &&
                r.periodReviewCount === waiterAnalytics.maxPeriodReviews;
              const ratioTone =
                r.serviceRatio >= 85
                  ? 'text-emerald-700'
                  : r.serviceRatio >= 65
                  ? 'text-amber-700'
                  : 'text-red-700';

              return (
                <tr key={r.staff.id} className="hover:bg-gray-50/70">
                  <td className="py-3 pr-3">
                    <div className="font-bold text-gray-900">
                      {idx === 0 && r.serviceRatio > 0 ? '★ ' : ''}
                      {r.staff.name}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {r.staff.role} · {isTopReviewer ? 'Top Review Collector' : r.staff.shiftStatus === 'on_duty' ? 'On duty' : 'Off duty'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-700">
                    {r.callsHandled}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    <span className="text-emerald-700 font-semibold">{r.yesCount} Yes</span>
                    <span className="text-gray-400 mx-1">/</span>
                    <span className={r.noCount > 0 ? 'text-red-600 font-semibold' : 'text-gray-400'}>
                      {r.noCount} No
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-700">
                    {r.avgRespSec > 0 ? `${r.avgRespSec}s` : '—'}
                  </td>
                  <td className={`py-3 px-3 text-right font-mono tabular-nums font-bold ${ratioTone}`}>
                    {r.serviceRatio}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    <span className="font-bold text-[#8B1E3F]">{r.periodReviewCount}</span>
                    <span className="text-gray-400"> / {r.lifetimeReviewCount}</span>
                    {r.avgRating !== '—' && (
                      <span className="ml-1.5 text-amber-600 font-semibold">
                        ({r.avgRating}★)
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-700">
                    {r.staff.rewardsGiven || 0} ({currency}
                    {(r.staff.bonusTotal || 0).toLocaleString()})
                  </td>
                  {canReward && apiCall && (
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(
                            `/api/staff/${r.staff.id}/reward`,
                            'POST',
                            { amount: 500 },
                            `Rewarded ${currency}500 bonus to ${r.staff.name}!`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#8B1E3F] hover:bg-[#731834] text-white text-[11px] font-semibold whitespace-nowrap"
                      >
                        + Reward {currency}500
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {waiterAnalytics.recentReviews.length > 0 && (
        <div className="pt-3 border-t border-gray-100 space-y-2">
          <div className="text-xs font-bold text-gray-900">
            Recent Guest Reviews for Waiters ({waiterPeriod})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {waiterAnalytics.recentReviews.map((wr) => (
              <div
                key={wr.id}
                className="p-3 rounded-lg border border-gray-200 bg-gray-50/70 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-gray-900 truncate">
                    {wr.waiterName} · {wr.tableLabel}
                  </span>
                  <span className="font-mono font-bold text-amber-600 shrink-0">
                    {wr.rating}.0 ★
                  </span>
                </div>
                <p className="text-gray-600 line-clamp-2">
                  {wr.comment || 'Positive service rating'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
