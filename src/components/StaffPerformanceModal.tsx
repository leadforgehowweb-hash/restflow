import React from 'react';
import {
  Award,
  Banknote,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Edit3,
  Gift,
  Lock,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  Scissors,
  Star,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { PublicRestaurantState, ROLE_LABELS, StaffMember } from '../types/restaurant';
import { computeChefRecord } from '../utils/chefRecords';
import {
  computeStaffPerformance,
  formatMinutesAsHours,
} from '../utils/staffPerformance';

interface StaffPerformanceModalProps {
  staff: StaffMember | null;
  state: PublicRestaurantState;
  nowTick?: number;
  onClose: () => void;
  onOpenIdCard?: (st: StaffMember) => void;
  onOpenEditBio?: (st: StaffMember) => void;
}

export const StaffPerformanceModal: React.FC<StaffPerformanceModalProps> = ({
  staff,
  state,
  nowTick = Date.now(),
  onClose,
  onOpenIdCard,
  onOpenEditBio,
}) => {
  if (!staff) return null;

  const perf = computeStaffPerformance(staff, state, nowTick);
  const isFemale = staff.gender === 'female';
  const currency = state.settings.currency;

  const initials = staff.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const pctColor = (pct: number) =>
    pct >= 88
      ? 'text-emerald-700'
      : pct >= 74
      ? 'text-amber-700'
      : 'text-rose-700';

  const barColor = (pct: number) =>
    pct >= 88
      ? 'bg-emerald-600'
      : pct >= 74
      ? 'bg-amber-500'
      : 'bg-rose-600';

  const breakdownRows = [
    {
      label: 'Hazri / Attendance · حاضری فیصد',
      pct: perf.attendancePct,
      sub: `${perf.presentDaysMonth} days this month · ${perf.leaveCountYear} Chuttian/yr`,
    },
    {
      label: 'On-Time Punctuality · وقت کی پابندی',
      pct: perf.punctualityPct,
      sub:
        perf.lateDaysCount > 0
          ? `${perf.lateDaysCount} late check-in(s)`
          : 'Zero late arrivals recorded',
    },
    {
      label:
        staff.role === 'chef'
          ? 'Dish Preparation & Kitchen Quality · ڈش کوالٹی'
          : 'Guest Yes / Service Accuracy · سروس تصدیق',
      pct: perf.serviceExecutionPct,
      sub:
        staff.role === 'waiter'
          ? `${perf.yesCount} Yes / ${perf.noCount} No verified (${perf.callsHandled} calls)`
          : `${staff.ordersHandled} orders handled`,
    },
    {
      label: 'Response Speed SLA · رفتار',
      pct: perf.speedPct,
      sub:
        staff.role === 'chef'
          ? 'Kitchen prep timer compliance'
          : `Avg response: ${staff.avgResponseSec || 15}s`,
    },
    {
      label: 'Guest Star Rating · مہمانوں کے ستارے',
      pct: perf.ratingPct,
      sub: `${perf.avgStars}★ average (${perf.reviewsCount} reviews)`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5 my-auto max-h-[92vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Identity + Total Score Percentage Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
          <div className="flex items-start gap-3.5 min-w-0">
            {staff.photoUrl ? (
              <img
                src={staff.photoUrl}
                alt={staff.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#8B1E3F]/25 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#8B1E3F]/10 text-[#8B1E3F] font-extrabold text-xl flex items-center justify-center border border-[#8B1E3F]/20 shrink-0">
                {initials}
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-extrabold text-gray-900">{staff.name}</h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-gray-900 text-white">
                  {staff.employeeCode || staff.id.toUpperCase()}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#8B1E3F]/10 text-[#8B1E3F]">
                  {ROLE_LABELS[staff.role]} · {isFemale ? 'Female' : 'Gents'}
                </span>
              </div>

              <div className="text-xs text-gray-600">
                {isFemale ? 'D/O' : 'S/O'}: <strong>{staff.fatherName || '—'}</strong> · CNIC:{' '}
                <span className="font-mono">{staff.cnic || 'On File'}</span> · Blood:{' '}
                <strong>{staff.bloodGroup || '—'}</strong>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {perf.isCheckedInToday ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Hazir Today · On Duty</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-700 border border-gray-200 text-[11px] font-semibold">
                    <Lock className="w-3 h-3" />
                    <span>{perf.isOnLeaveToday ? 'On Leave Today' : 'Off Duty / Not Checked In'}</span>
                  </span>
                )}
                <span className="text-[11px] text-gray-500">
                  Reviews: <strong className="text-gray-900">{perf.reviewsCount}</strong> · Tips:{' '}
                  <strong className="text-gray-900 font-mono">
                    {currency}
                    {staff.tipsEarned}
                  </strong>{' '}
                  · Bonus:{' '}
                  <strong className="text-[#8B1E3F] font-mono">
                    {currency}
                    {staff.bonusTotal || 0}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 shrink-0">
            {/* Big Total Overall Score % Box */}
            <div
              className={`px-4 py-2.5 rounded-2xl border-2 text-center ${
                perf.tier === 'best'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : perf.tier === 'good'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                Total Score · کل فیصد
              </div>
              <div className="text-3xl font-black font-mono tabular-nums leading-tight">
                {perf.totalPct}%
              </div>
              <div className="text-[11px] font-bold inline-flex items-center gap-1">
                <Award className="w-3 h-3" />
                <span>{perf.tierUrdu}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              aria-label="Close popup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* All Individual Percentages Breakdown */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
              All Performance Percentages Breakdown · تمام فیصد تفصیل
            </h4>
            <span className="text-xs font-bold text-[#8B1E3F] font-mono">
              Overall Total: {perf.totalPct}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {breakdownRows.map((row) => (
              <div
                key={row.label}
                className="bg-white border border-gray-200 rounded-xl p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-gray-800">{row.label}</span>
                  <span className={`font-mono font-extrabold text-sm ${pctColor(row.pct)}`}>
                    {row.pct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    style={{ width: `${row.pct}%` }}
                    className={`h-full rounded-full transition-all ${barColor(row.pct)}`}
                  />
                </div>
                <div className="text-[11px] text-gray-500">{row.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Salary, Work-% Pay, Advance, Reward & Katoti Breakdown */}
        <div className="bg-emerald-50/40 border border-emerald-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>Salary, Work % Pay, Advance, Reward &amp; Katoti · تنخواہ، ایڈوانس، انعام اور کٹوتی</span>
            </h4>
            <span className="text-xs font-bold font-mono text-emerald-900">
              Work Pay Applied: {perf.salary.earnedPctApplied}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="bg-white border border-gray-200 rounded-xl p-3">
              <div className="text-[11px] text-gray-500">Total Base Salary · کل تنخواہ</div>
              <div className="text-base font-extrabold font-mono text-gray-900 mt-0.5 tabular-nums">
                {currency}
                {perf.salary.baseSalary.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5">Monthly fixed package</div>
            </div>

            <div className="bg-white border border-sky-200 rounded-xl p-3">
              <div className="text-[11px] text-sky-800 font-semibold">
                Earned by Work ({perf.salary.earnedPctApplied}%) · کام کے مطابق
              </div>
              <div className="text-base font-extrabold font-mono text-sky-900 mt-0.5 tabular-nums">
                {currency}
                {perf.salary.earnedSalary.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5">
                Score {perf.totalPct}% (Full pay ≥ {state.settings.payrollRules?.goodWorkerMinPct ?? 75}%)
              </div>
            </div>

            <div className="bg-white border border-emerald-200 rounded-xl p-3">
              <div className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1">
                <Gift className="w-3 h-3" />
                <span>Total Reward · انعام / بونس</span>
              </div>
              <div className="text-base font-extrabold font-mono text-emerald-700 mt-0.5 tabular-nums">
                +{currency}
                {perf.salary.totalReward.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5">
                Auto: {currency}
                {perf.salary.autoReward.toLocaleString()} · Bonus: {currency}
                {perf.salary.manualBonus.toLocaleString()}
              </div>
            </div>

            <div className="bg-white border border-rose-200 rounded-xl p-3">
              <div className="text-[11px] text-rose-800 font-semibold flex items-center gap-1">
                <Scissors className="w-3 h-3" />
                <span>Total Katoti · پیسوں کی کٹوتی</span>
              </div>
              <div className="text-base font-extrabold font-mono text-rose-700 mt-0.5 tabular-nums">
                -{currency}
                {perf.salary.totalDeduction.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5">
                Leave: {currency}
                {perf.salary.leaveCut} · Late: {currency}
                {perf.salary.lateCut} · Perf: {currency}
                {perf.salary.lowPerfCut} · Fine: {currency}
                {perf.salary.extraDeduction}
              </div>
            </div>

            <div className="bg-white border border-amber-200 rounded-xl p-3">
              <div className="text-[11px] text-amber-800 font-semibold">
                Advance Taken · لیا گیا ایڈوانس
              </div>
              <div className="text-base font-extrabold font-mono text-amber-800 mt-0.5 tabular-nums">
                -{currency}
                {perf.salary.advanceTaken.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5">Already drawn by worker</div>
            </div>

            <div className="bg-[#8B1E3F] text-white rounded-xl p-3 shadow-xs">
              <div className="text-[11px] text-white/85 font-semibold flex items-center gap-1">
                <Banknote className="w-3.5 h-3.5" />
                <span>Net Payable · بقیہ تنخواہ</span>
              </div>
              <div className="text-lg font-black font-mono mt-0.5 tabular-nums">
                {currency}
                {perf.salary.netPayable.toLocaleString()}
              </div>
              <div className="text-[10px] text-white/80 mt-0.5">
                Work Pay + Reward − Katoti − Advance
              </div>
            </div>
          </div>
        </div>

        {/* Duty Hours (Weekly / Monthly / Yearly) & Schedule */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white border border-gray-200 rounded-xl p-3">
            <div className="text-gray-500 text-[11px]">Weekly Time · ہفتہ وار</div>
            <div className="text-base font-extrabold font-mono text-gray-900 mt-0.5">
              {formatMinutesAsHours(perf.weeklyMinutes)}
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-3">
            <div className="text-gray-500 text-[11px]">Monthly Time · ماہانہ</div>
            <div className="text-base font-extrabold font-mono text-gray-900 mt-0.5">
              {formatMinutesAsHours(perf.monthlyMinutes)}
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-3">
            <div className="text-gray-500 text-[11px]">Yearly Time · سالانہ</div>
            <div className="text-base font-extrabold font-mono text-[#8B1E3F] mt-0.5">
              {formatMinutesAsHours(perf.yearlyMinutes)}
            </div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <div className="text-amber-900 text-[11px] font-semibold">Leaves · کل چھٹیاں</div>
            <div className="text-base font-extrabold font-mono text-amber-950 mt-0.5">
              {perf.leaveCountYear} Chuttian
            </div>
          </div>
        </div>

        {/* Bio-Data, Emergency Contacts & Duty Responsibility */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="border border-gray-200 rounded-xl p-3.5 space-y-2">
            <div className="font-bold text-gray-900">Contact &amp; Address · رابطہ اور پتہ</div>
            <div className="flex items-center gap-2 text-gray-700 font-mono">
              <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span>Mobile: {staff.phone || '—'}</span>
            </div>
            <div className="flex items-center gap-2 text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 font-mono font-semibold">
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span>
                Emergency: {staff.emergencyPhone || '—'}
                {staff.emergencyContactName ? ` (${staff.emergencyContactName})` : ''}
              </span>
            </div>
            <div className="flex items-start gap-2 text-gray-600">
              <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
              <span>{staff.address || 'Address not on file'}</span>
            </div>
          </div>

          <div className="border border-gray-200 rounded-xl p-3.5 space-y-2">
            <div className="font-bold text-gray-900">Duty &amp; Table Assignment · آج کی ڈیوٹی</div>
            <div className="flex items-center gap-2 text-gray-700">
              <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span>
                In <strong>{staff.dutyInTime || '09:00'}</strong> – Chutti{' '}
                <strong>{staff.dutyOutTime || '18:00'}</strong> · Off:{' '}
                <strong>{staff.weeklyOffDay || 'Sunday'}</strong>
              </span>
            </div>
            <div className="text-[#8B1E3F] font-semibold">
              Section / Zone: {staff.assignedDutyZone || 'Main Hall'}
              {staff.assignedTableFrom && staff.assignedTableTo
                ? ` (Tables T${staff.assignedTableFrom}–T${staff.assignedTableTo})`
                : ''}
            </div>
            {staff.assignedDutyNote && (
              <div className="text-gray-600 bg-gray-50 rounded-lg p-2 border border-gray-100">
                Responsibility: <strong>{staff.assignedDutyNote}</strong>
              </div>
            )}
          </div>
        </div>

        {/* If Chef: Show Dishes Prepared by this Chef + S/M/L Counts */}
        {staff.role === 'chef' && (() => {
          const chefRec = computeChefRecord(staff, state);
          return (
            <div className="border border-amber-200 bg-amber-50/50 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-950 flex items-center gap-1.5">
                  <ChefHat className="w-4 h-4 text-[#8B1E3F]" />
                  <span>
                    Dishes Cooked by {staff.name} · اس شیف کی ڈشز ({chefRec.totalDishesCooked} total)
                  </span>
                </span>
                <div className="flex items-center gap-2 font-mono font-bold text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900">
                    S: {chefRec.sizeCounts.S}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                    M: {chefRec.sizeCounts.M}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                    L: {chefRec.sizeCounts.L}
                  </span>
                </div>
              </div>

              {chefRec.dishBreakdown.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {chefRec.dishBreakdown.map((d) => (
                    <div
                      key={d.menuItemId}
                      className="bg-white border border-amber-200 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 truncate">{d.name}</div>
                        {d.urduName && (
                          <div className="text-[11px] font-semibold text-[#8B1E3F]">
                            {d.urduName}
                          </div>
                        )}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-gray-700 shrink-0">
                        S:{d.S} · M:{d.M} · L:{d.L} ·{' '}
                        <span className="text-emerald-700 font-black">{d.totalQty}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {perf.assignedDishes.length === 0 ? (
                <div className="text-xs text-gray-600">No dishes assigned yet in Menu &amp; Tables.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {perf.assignedDishes.map((dish) => (
                    <div
                      key={dish.id}
                      className="bg-white border border-amber-200 rounded-lg p-2 flex items-center gap-2.5 text-xs"
                    >
                      {dish.imageUrl ? (
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                          <UtensilsCrossed className="w-4 h-4 text-gray-400" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-gray-900 truncate">{dish.name}</div>
                        <div className="text-[11px] text-gray-500">
                          {dish.station} · {currency}
                          {dish.price}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Recent Guest Reviews & Suggestions */}
        <div className="border border-gray-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-gray-900 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>Recent Guest Reviews &amp; Suggestions · مہمانوں کے ریویوز</span>
            </span>
            <span className="font-mono text-amber-600 font-bold flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span>
                {perf.avgStars} / 5.0 ({perf.reviewsCount})
              </span>
            </span>
          </div>

          {perf.recentReviews.length === 0 ? (
            <div className="text-xs text-gray-500 py-2">
              Abhi tak is staff member ke liye koi review nahi aaya.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {perf.recentReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-xs space-y-1"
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
                  {rev.suggestion && (
                    <p className="text-[11px] text-[#8B1E3F] font-medium">
                      Suggestion: {rev.suggestion}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenIdCard && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenIdCard(staff);
                }}
                className="px-3.5 py-2 rounded-lg border border-[#8B1E3F]/30 bg-[#8B1E3F]/5 text-[#8B1E3F] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>View / Print ID Card</span>
              </button>
            )}
            {onOpenEditBio && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditBio(staff);
                }}
                className="px-3.5 py-2 rounded-lg border border-gray-200 text-gray-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Bio &amp; Duty</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
