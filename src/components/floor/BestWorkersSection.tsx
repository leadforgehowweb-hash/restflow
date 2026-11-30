import React, { useMemo, useState } from 'react';
import { Award, ChefHat, Star, TrendingUp } from 'lucide-react';
import { PublicRestaurantState, ROLE_LABELS, StaffMember } from '../../types/restaurant';
import { computeAllStaffPerformances } from '../../utils/staffPerformance';

interface BestWorkersSectionProps {
  state: PublicRestaurantState;
  nowTick: number;
  currency: string;
  onSelectStaff: (staff: StaffMember) => void;
}

export const BestWorkersSection: React.FC<BestWorkersSectionProps> = ({
  state,
  nowTick,
  currency,
  onSelectStaff,
}) => {
  const [workerRoleFilter, setWorkerRoleFilter] = useState<'all' | 'waiter' | 'chef'>('all');

  const staffPerfList = useMemo(
    () => computeAllStaffPerformances(state, nowTick),
    [state, nowTick]
  );

  const filteredWorkerPerf = useMemo(() => {
    if (workerRoleFilter === 'all') return staffPerfList;
    return staffPerfList.filter((p) => p.staff.role === workerRoleFilter);
  }, [staffPerfList, workerRoleFilter]);

  const topOverallWorker = staffPerfList[0] || null;
  const topWaiter = useMemo(
    () => staffPerfList.find((p) => p.staff.role === 'waiter') || null,
    [staffPerfList]
  );
  const topChef = useMemo(
    () => staffPerfList.find((p) => p.staff.role === 'chef') || null,
    [staffPerfList]
  );

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-[#8B1E3F]" />
            <span>Best Workers Live Ranking &amp; Percentages · بہترین ورکرز کی لائیو فیصد</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Live Hazri, Service/Dish, Speed, aur Guest Star rating percentages — kisi bhi worker par click kar ke poora data &amp; percentage popup kholein.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg text-xs">
          {(
            [
              { id: 'all', label: `All Staff (${staffPerfList.length})` },
              {
                id: 'waiter',
                label: `Waiters (${staffPerfList.filter((p) => p.staff.role === 'waiter').length})`,
              },
              {
                id: 'chef',
                label: `Chefs (${staffPerfList.filter((p) => p.staff.role === 'chef').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWorkerRoleFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                workerRoleFilter === tab.id
                  ? 'bg-white text-[#8B1E3F] shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topOverallWorker && (
          <button
            type="button"
            onClick={() => onSelectStaff(topOverallWorker.staff)}
            className="text-left p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-800 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>#1 Best Overall Worker</span>
              </div>
              <div className="text-sm font-extrabold text-gray-900 truncate mt-1">
                {topOverallWorker.staff.name}
              </div>
              <div className="text-[11px] text-gray-600">
                {ROLE_LABELS[topOverallWorker.staff.role]} · Hazri {topOverallWorker.attendancePct}% · Rating{' '}
                {topOverallWorker.avgStars}★
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-extrabold font-mono text-emerald-800 tabular-nums">
                {topOverallWorker.totalPct}%
              </div>
              <div className="text-[10px] font-semibold text-emerald-700">Live Total</div>
            </div>
          </button>
        )}

        {topWaiter && (
          <button
            type="button"
            onClick={() => onSelectStaff(topWaiter.staff)}
            className="text-left p-4 rounded-xl border border-[#8B1E3F]/25 bg-[#8B1E3F]/5 hover:bg-[#8B1E3F]/10 transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#8B1E3F] flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                <span>Best Waiter (Live)</span>
              </div>
              <div className="text-sm font-extrabold text-gray-900 truncate mt-1">
                {topWaiter.staff.name}
              </div>
              <div className="text-[11px] text-gray-600">
                Speed {topWaiter.speedPct}% · Service {topWaiter.serviceExecutionPct}% · {topWaiter.reviewsCount} reviews
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-extrabold font-mono text-[#8B1E3F] tabular-nums">
                {topWaiter.totalPct}%
              </div>
              <div className="text-[10px] font-semibold text-[#8B1E3F]">Waiter Score</div>
            </div>
          </button>
        )}

        {topChef && (
          <button
            type="button"
            onClick={() => onSelectStaff(topChef.staff)}
            className="text-left p-4 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-50 transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800 flex items-center gap-1">
                <ChefHat className="w-3.5 h-3.5" />
                <span>Best Chef (Live)</span>
              </div>
              <div className="text-sm font-extrabold text-gray-900 truncate mt-1">
                {topChef.staff.name}
              </div>
              <div className="text-[11px] text-gray-600">
                Dish Rating {topChef.avgStars}★ ({topChef.reviewsCount}) · {topChef.assignedDishes.length} dishes
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-extrabold font-mono text-amber-900 tabular-nums">
                {topChef.totalPct}%
              </div>
              <div className="text-[10px] font-semibold text-amber-800">Chef Score</div>
            </div>
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2 pr-3">Rank &amp; Worker</th>
              <th className="py-2 px-3">Role / Status</th>
              <th className="py-2 px-3 text-right">Hazri %</th>
              <th className="py-2 px-3 text-right">Service / Dish %</th>
              <th className="py-2 px-3 text-right">Speed %</th>
              <th className="py-2 px-3 text-right">Guest Rating</th>
              <th className="py-2 px-3 text-right">Total %</th>
              <th className="py-2 px-3 text-right">Net Salary · تنخواہ</th>
              <th className="py-2 px-3 text-right">Reward / Adv / Cut</th>
              <th className="py-2 pl-3 text-right">Performance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredWorkerPerf.map((p, idx) => (
              <tr
                key={p.staff.id}
                onClick={() => onSelectStaff(p.staff)}
                className="hover:bg-[#8B1E3F]/[0.04] cursor-pointer transition-colors"
              >
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-amber-950'
                          : idx <= 2
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    {p.staff.photoUrl ? (
                      <img
                        src={p.staff.photoUrl}
                        alt={p.staff.name}
                        className="w-8 h-8 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold flex items-center justify-center text-[11px] shrink-0">
                        {p.staff.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((w) => w[0]?.toUpperCase() || '')
                          .join('')}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-gray-900">{p.staff.name}</div>
                      <div className="text-[10px] font-mono text-gray-500">
                        {p.staff.employeeCode || p.staff.id}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-gray-800">{ROLE_LABELS[p.staff.role]}</div>
                  <div className="text-[10px] text-gray-500">
                    {p.isCheckedInToday ? 'On Duty Live' : 'Off / Locked'}
                  </div>
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-800">
                  {p.attendancePct}%
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-800">
                  {p.serviceExecutionPct}%
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-800">
                  {p.speedPct}%
                </td>
                <td className="py-2.5 px-3 text-right">
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-700">
                    {p.avgStars}
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    <span className="text-gray-400">({p.ratingPct}%)</span>
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right">
                  <span className="font-mono font-extrabold text-sm text-[#8B1E3F]">
                    {p.totalPct}%
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right font-mono">
                  <div className="font-extrabold text-gray-900 tabular-nums">
                    {currency}
                    {p.salary.netPayable.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    Base: {currency}
                    {p.salary.baseSalary.toLocaleString()} ({p.salary.earnedPctApplied}%)
                  </div>
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-[10px] leading-tight">
                  <div className="text-emerald-700 font-bold">
                    +{currency}
                    {p.salary.totalReward.toLocaleString()} Reward
                  </div>
                  <div className="text-amber-700">
                    Adv {currency}
                    {p.salary.advanceTaken.toLocaleString()} · Cut {currency}
                    {p.salary.totalDeduction.toLocaleString()}
                  </div>
                </td>
                <td className="py-2.5 pl-3 text-right">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                      p.tier === 'best'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : p.tier === 'good'
                        ? 'bg-sky-50 text-sky-800 border-sky-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {p.tier === 'best'
                      ? 'Best Worker'
                      : p.tier === 'good'
                      ? 'Good'
                      : 'Needs Improvement'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
