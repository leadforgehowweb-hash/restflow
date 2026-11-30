import React from 'react';
import {
  Banknote,
  Check,
  Gift,
  History,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  PayrollRuleSettings,
  PublicRestaurantState,
  ROLE_LABELS,
  SalaryTransaction,
  StaffMember,
} from '../../types/restaurant';
import { computeStaffPerformance } from '../../utils/staffPerformance';
import { getInitials } from './staffHelpers';

interface PayrollManagementTabProps {
  state: PublicRestaurantState;
  filteredStaff: StaffMember[];
  nowTick: number;
  canManageRbac: boolean;
  ruleForm: PayrollRuleSettings;
  setRuleForm: React.Dispatch<React.SetStateAction<PayrollRuleSettings>>;
  onSavePayrollRules: (e: React.FormEvent) => void;
  onResetPayrollRules: () => void;
  onOpenTxModal: (tx: {
    staff: StaffMember;
    type: SalaryTransaction['type'];
    amount: string;
    note: string;
  }) => void;
  onSetPerfTarget: (s: StaffMember) => void;
}

export const PayrollManagementTab: React.FC<PayrollManagementTabProps> = ({
  state,
  filteredStaff,
  nowTick,
  canManageRbac,
  ruleForm,
  setRuleForm,
  onSavePayrollRules,
  onResetPayrollRules,
  onOpenTxModal,
  onSetPerfTarget,
}) => {
  const currency = state.settings.currency;
  const payrollRows = filteredStaff.map((st) =>
    computeStaffPerformance(st, state, nowTick)
  );
  const totBase = payrollRows.reduce((s, r) => s + r.salary.baseSalary, 0);
  const totAdv = payrollRows.reduce((s, r) => s + r.salary.advanceTaken, 0);
  const totReward = payrollRows.reduce((s, r) => s + r.salary.totalReward, 0);
  const totCut = payrollRows.reduce((s, r) => s + r.salary.totalDeduction, 0);
  const totNet = payrollRows.reduce((s, r) => s + r.salary.netPayable, 0);
  const weightSum =
    (Number(ruleForm.attendanceWeightPct) || 0) +
    (Number(ruleForm.punctualityWeightPct) || 0) +
    (Number(ruleForm.serviceWeightPct) || 0) +
    (Number(ruleForm.speedWeightPct) || 0) +
    (Number(ruleForm.ratingWeightPct) || 0);

  return (
    <div className="space-y-6">
      {/* 5 Payroll Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-gray-500">
            Total Base Payroll · کل تنخواہ
          </div>
          <div className="text-xl font-black font-mono text-gray-900 mt-1 tabular-nums">
            {currency}
            {totBase.toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            {payrollRows.length} worker(s) shown
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-amber-900">
            Advance Taken · کل ایڈوانس
          </div>
          <div className="text-xl font-black font-mono text-amber-800 mt-1 tabular-nums">
            {currency}
            {totAdv.toLocaleString()}
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">Drawn before salary day</div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-emerald-900">
            Rewards &amp; Bonus · کل انعام
          </div>
          <div className="text-xl font-black font-mono text-emerald-700 mt-1 tabular-nums">
            +{currency}
            {totReward.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            Auto +{ruleForm.bestRewardBonusPct}% for ≥{ruleForm.bestWorkerMinPct}% + Manual
          </div>
        </div>

        <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-rose-900">
            Total Katoti · کل کٹوتی
          </div>
          <div className="text-xl font-black font-mono text-rose-700 mt-1 tabular-nums">
            -{currency}
            {totCut.toLocaleString()}
          </div>
          <div className="text-[11px] text-rose-700 mt-0.5">
            Leave + Late + Low % + Fines
          </div>
        </div>

        <div className="bg-[#8B1E3F] text-white rounded-xl p-4 col-span-2 lg:col-span-1">
          <div className="text-[11px] font-semibold text-white/85">
            Net Payable · بقیہ ادائیگی
          </div>
          <div className="text-xl font-black font-mono mt-1 tabular-nums">
            {currency}
            {totNet.toLocaleString()}
          </div>
          <div className="text-[11px] text-white/80 mt-0.5">
            Final cash/bank payout
          </div>
        </div>
      </div>

      {/* Admin Configurable Percentage, Reward & Katoti Rules */}
      <form
        onSubmit={onSavePayrollRules}
        className="bg-white border border-gray-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                Admin Payroll Percentages, Reward &amp; Katoti Rules · فیصد اور کٹوتی سیٹنگز
              </span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Admin khud har kaam ki percentage weights, Best Worker reward %, aur leave/late/low-performance katoti % set kar sakta hai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border ${
                weightSum === 100
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              Weight Sum: {weightSum}%
            </span>
            <button
              type="button"
              disabled={!canManageRbac}
              onClick={onResetPayrollRules}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="submit"
              disabled={!canManageRbac}
              className="px-4 py-1.5 rounded-lg bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Rules · محفوظ کریں</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          {/* Block 1: Performance Score Weights */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2.5">
            <div className="font-bold text-gray-900">
              1. Work Score Weights (%) · کام کے نمبر
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-gray-600 block mb-1">Hazri Weight %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.attendanceWeightPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      attendanceWeightPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-600 block mb-1">Punctuality %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.punctualityWeightPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      punctualityWeightPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-600 block mb-1">Service / Dish %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.serviceWeightPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      serviceWeightPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-600 block mb-1">Speed SLA %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.speedWeightPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      speedWeightPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[11px] text-gray-600 block mb-1">
                  Guest Star Rating Weight %
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.ratingWeightPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      ratingWeightPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Block 2: Full Salary & Best Worker Reward Rules */}
          <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
            <div className="font-bold text-emerald-950">
              2. Salary Pay &amp; Reward Rules · تنخواہ و انعام
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="text-[11px] text-emerald-900 block mb-1">
                  Full 100% Salary Min Score (%) · پوری تنخواہ حد
                </label>
                <input
                  type="number"
                  min={40}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.goodWorkerMinPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      goodWorkerMinPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-emerald-900 block mb-1">
                  Best Worker Min Score (%) · بہترین ورکر حد
                </label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.bestWorkerMinPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      bestWorkerMinPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-emerald-900 block mb-1">
                  Auto Best Worker Reward (% of Base Salary)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canManageRbac}
                  value={ruleForm.bestRewardBonusPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      bestRewardBonusPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Block 3: Katoti / Deduction Rules */}
          <div className="bg-rose-50/50 border border-rose-200 rounded-xl p-3.5 space-y-2.5">
            <div className="font-bold text-rose-950">
              3. Katoti / Deduction Rules · پیسوں کی کٹوتی
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-rose-900 block mb-1">
                  Low Perf Trigger (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={95}
                  disabled={!canManageRbac}
                  value={ruleForm.lowPerfPenaltyTriggerPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      lowPerfPenaltyTriggerPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-rose-900 block mb-1">
                  Low Perf Katoti %
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  disabled={!canManageRbac}
                  value={ruleForm.lowPerfDeductionPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      lowPerfDeductionPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-rose-900 block mb-1">
                  Free Leaves Allowed
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  disabled={!canManageRbac}
                  value={ruleForm.freeLeaveAllowanceDays}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      freeLeaveAllowanceDays: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-rose-900 block mb-1">
                  Extra Leave Cut %
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  disabled={!canManageRbac}
                  value={ruleForm.perExtraLeaveCutPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      perExtraLeaveCutPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-rose-900 block mb-1">
                  Late In Cut %
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  disabled={!canManageRbac}
                  value={ruleForm.perLateCutPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      perLateCutPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-rose-900 block mb-1">
                  Max Total Cut Cap %
                </label>
                <input
                  type="number"
                  min={5}
                  max={80}
                  disabled={!canManageRbac}
                  value={ruleForm.maxTotalDeductionPct}
                  onChange={(e) =>
                    setRuleForm((p) => ({
                      ...p,
                      maxTotalDeductionPct: Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Worker Salary, Performance Pay, Advance, Reward & Katoti Table */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 overflow-x-auto space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-gray-900">
            Worker Salary, Advance &amp; Work-% Sheet ({payrollRows.length})
          </h3>
          <span className="text-xs text-gray-500">
            Kisi bhi worker par click kar ke uski mukammal % aur salary report dekhein.
          </span>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2.5 pr-3">Worker &amp; Work %</th>
              <th className="py-2.5 px-3 text-right">Total Salary · کل تنخواہ</th>
              <th className="py-2.5 px-3 text-right">Earned by Work %</th>
              <th className="py-2.5 px-3 text-right">Reward · انعام</th>
              <th className="py-2.5 px-3 text-right">Katoti · کٹوتی</th>
              <th className="py-2.5 px-3 text-right">Advance · ایڈوانس</th>
              <th className="py-2.5 px-3 text-right">Net Payable · بقیہ</th>
              <th className="py-2.5 pl-3 text-right">Manage Payroll</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payrollRows.map((p) => (
              <tr
                key={p.staff.id}
                onClick={() => onSetPerfTarget(p.staff)}
                className="hover:bg-[#8B1E3F]/[0.04] cursor-pointer transition-colors"
              >
                <td className="py-3 pr-3">
                  <div className="flex items-center gap-2.5">
                    {p.staff.photoUrl ? (
                      <img
                        src={p.staff.photoUrl}
                        alt={p.staff.name}
                        className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold flex items-center justify-center shrink-0">
                        {getInitials(p.staff.name)}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-gray-900 flex items-center gap-1.5">
                        <span>{p.staff.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                            p.tier === 'best'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : p.tier === 'good'
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {p.totalPct}%
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-gray-500">
                        {p.staff.employeeCode || p.staff.id} · {ROLE_LABELS[p.staff.role]}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 tabular-nums">
                  {currency}
                  {p.salary.baseSalary.toLocaleString()}
                </td>

                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  <div className="font-bold text-sky-800">
                    {currency}
                    {p.salary.earnedSalary.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    {p.salary.earnedPctApplied}% applied
                  </div>
                </td>

                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  <div className="font-bold text-emerald-700">
                    +{currency}
                    {p.salary.totalReward.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    Auto {p.salary.autoReward} + {p.salary.manualBonus}
                  </div>
                </td>

                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  <div className="font-bold text-rose-700">
                    -{currency}
                    {p.salary.totalDeduction.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    Lv {p.salary.leaveCut} · Lt {p.salary.lateCut} · Fn {p.salary.extraDeduction}
                  </div>
                </td>

                <td className="py-3 px-3 text-right font-mono font-bold text-amber-800 tabular-nums">
                  -{currency}
                  {p.salary.advanceTaken.toLocaleString()}
                </td>

                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-[#8B1E3F]/10 text-[#8B1E3F] font-black text-sm">
                    {currency}
                    {p.salary.netPayable.toLocaleString()}
                  </span>
                </td>

                <td className="py-3 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={!canManageRbac}
                      onClick={() =>
                        onOpenTxModal({
                          staff: p.staff,
                          type: 'advance',
                          amount: '2000',
                          note: 'Salary advance',
                        })
                      }
                      className="px-2 py-1 rounded-md border border-amber-200 bg-amber-50 text-amber-900 font-semibold text-[11px] hover:bg-amber-100 disabled:opacity-40"
                    >
                      +Advance
                    </button>
                    <button
                      type="button"
                      disabled={!canManageRbac}
                      onClick={() =>
                        onOpenTxModal({
                          staff: p.staff,
                          type: 'deduction',
                          amount: '500',
                          note: 'Katoti / fine',
                        })
                      }
                      className="px-2 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-800 font-semibold text-[11px] hover:bg-rose-100 disabled:opacity-40"
                    >
                      Katoti
                    </button>
                    <button
                      type="button"
                      disabled={!canManageRbac}
                      onClick={() =>
                        onOpenTxModal({
                          staff: p.staff,
                          type: 'reward',
                          amount: '1000',
                          note: 'Performance reward',
                        })
                      }
                      className="px-2 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold text-[11px] hover:bg-emerald-100 disabled:opacity-40 inline-flex items-center gap-0.5"
                    >
                      <Gift className="w-3 h-3" />
                      <span>Reward</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canManageRbac}
                      onClick={() =>
                        onOpenTxModal({
                          staff: p.staff,
                          type: 'salary_update',
                          amount: String(p.salary.baseSalary),
                          note: 'Base salary revision',
                        })
                      }
                      className="px-2 py-1 rounded-md border border-gray-200 bg-white text-gray-800 font-semibold text-[11px] hover:bg-gray-50 disabled:opacity-40 inline-flex items-center gap-0.5"
                    >
                      <Banknote className="w-3 h-3" />
                      <span>Salary</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Salary, Advance & Deduction Ledger */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <History className="w-4 h-4 text-[#8B1E3F]" />
            <span>Recent Salary, Advance, Reward &amp; Katoti Ledger · لین دین ریکارڈ</span>
          </h3>
          <span className="text-xs text-gray-500">
            {(state.salaryTransactions || []).length} record(s)
          </span>
        </div>

        {(state.salaryTransactions || []).length === 0 ? (
          <div className="text-xs text-gray-500 py-4 text-center">
            Abhi tak koi advance ya deduction record nahi hua.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
                  <th className="py-2 pr-3">Worker</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3 text-right">Amount</th>
                  <th className="py-2 px-3">Note / Reason</th>
                  <th className="py-2 px-3">By</th>
                  <th className="py-2 pl-3 text-right">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(state.salaryTransactions || []).slice(0, 20).map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 pr-3 font-bold text-gray-900">{tx.staffName}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                          tx.type === 'reward'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : tx.type === 'advance'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : tx.type === 'deduction'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-sky-50 text-sky-800 border-sky-200'
                        }`}
                      >
                        {tx.type === 'advance'
                          ? 'Advance Taken'
                          : tx.type === 'advance_repay'
                          ? 'Advance Repaid'
                          : tx.type === 'deduction'
                          ? 'Katoti / Deduction'
                          : tx.type === 'reward'
                          ? 'Reward / Bonus'
                          : 'Salary Updated'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-gray-900 tabular-nums">
                      {currency}
                      {tx.amount.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-gray-600">{tx.note || '—'}</td>
                    <td className="py-2 px-3 text-gray-500">{tx.actorName}</td>
                    <td className="py-2 pl-3 text-right font-mono text-[11px] text-gray-500">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
