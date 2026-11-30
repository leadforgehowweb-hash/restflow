import {
  AttendanceRecord,
  DEFAULT_PAYROLL_RULES,
  MenuItem,
  PayrollRuleSettings,
  PublicRestaurantState,
  RoleId,
  StaffMember,
} from '../types/restaurant';

export interface StaffSalaryBreakdown {
  baseSalary: number;
  earnedPctApplied: number;
  earnedSalary: number;
  autoReward: number;
  manualBonus: number;
  totalReward: number;
  leaveCut: number;
  lateCut: number;
  lowPerfCut: number;
  extraDeduction: number;
  totalDeduction: number;
  advanceTaken: number;
  netPayable: number;
}

export interface StaffReviewSnippet {
  id: string;
  tableLabel: string;
  rating: number;
  comment: string;
  suggestion?: string;
  dishName?: string | null;
  createdAt: number;
}

export interface StaffPerformanceSummary {
  staff: StaffMember;
  isCheckedInToday: boolean;
  isOnLeaveToday: boolean;
  todayOpen: AttendanceRecord | null;
  todayLatest: AttendanceRecord | null;
  weeklyMinutes: number;
  monthlyMinutes: number;
  yearlyMinutes: number;
  presentDaysMonth: number;
  leaveCountYear: number;
  lateDaysCount: number;
  // Individual Percentages (0 - 100)
  attendancePct: number;
  punctualityPct: number;
  serviceExecutionPct: number;
  speedPct: number;
  ratingPct: number;
  // Total Overall Score Percentage (0 - 100)
  totalPct: number;
  tier: 'best' | 'good' | 'needs_work';
  tierLabel: string;
  tierUrdu: string;
  // Extra breakdown details
  avgStars: number;
  reviewsCount: number;
  callsHandled: number;
  yesCount: number;
  noCount: number;
  assignedDishes: MenuItem[];
  recentReviews: StaffReviewSnippet[];
  salary: StaffSalaryBreakdown;
}

const DEFAULT_BASE_SALARY_BY_ROLE: Record<RoleId, number> = {
  owner: 150000,
  manager: 75000,
  chef: 65000,
  cashier: 45000,
  waiter: 35000,
};

export function getLocalDateKey(ts = Date.now()): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function formatMinutesAsHours(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function computeStaffPerformance(
  st: StaffMember,
  state: PublicRestaurantState,
  nowTick = Date.now()
): StaffPerformanceSummary {
  const todayKey = getLocalDateKey(nowTick);
  const nowDate = new Date(nowTick);
  const weekStartTs = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate() - 6
  ).getTime();
  const monthStartStr = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(
    2,
    '0'
  )}-01`;
  const yearPrefix = `${nowDate.getFullYear()}-`;

  const records = (state.attendanceRecords || []).filter((r) => r.staffId === st.id);
  const todayRecords = records.filter((r) => r.date === todayKey);
  const todayOpen =
    todayRecords.find((r) => r.checkInAt !== null && r.checkOutAt === null) || null;
  const todayLatest = todayRecords[0] || null;
  const isCheckedInToday = Boolean(todayOpen);
  const isOnLeaveToday = !isCheckedInToday && todayLatest?.status === 'leave';

  let weeklyMinutes = 0;
  let monthlyMinutes = 0;
  let yearlyMinutes = 0;
  let leaveCountYear = 0;
  let presentDaysMonth = 0;
  let presentTotal = 0;
  let lateTotal = 0;

  for (const r of records) {
    const liveMins =
      r.checkInAt && !r.checkOutAt
        ? Math.max(0, Math.round((nowTick - r.checkInAt) / 60000))
        : r.workedMinutes || 0;

    if (r.status === 'leave') {
      if (r.date.startsWith(yearPrefix)) leaveCountYear += 1;
      continue;
    }

    presentTotal += 1;
    if (r.status === 'late') lateTotal += 1;

    const recDateTs = new Date(`${r.date}T12:00:00`).getTime();
    if (recDateTs >= weekStartTs) weeklyMinutes += liveMins;
    if (r.date >= monthStartStr) {
      monthlyMinutes += liveMins;
      presentDaysMonth += 1;
    }
    if (r.date.startsWith(yearPrefix)) yearlyMinutes += liveMins;
  }

  const totalAttEvents = presentTotal + leaveCountYear;
  const attendancePct =
    totalAttEvents > 0
      ? Math.max(20, Math.min(100, Math.round((presentTotal / totalAttEvents) * 100)))
      : isCheckedInToday
      ? 100
      : 85;

  const punctualityPct =
    presentTotal > 0
      ? Math.max(40, Math.min(100, Math.round(((presentTotal - lateTotal * 0.5) / presentTotal) * 100)))
      : 90;

  // Service logs for Waiters / Floor staff
  const logs = (state.waiterServiceLogs || []).filter((l) => l.waiterId === st.id);
  const yesCount = logs.filter((l) => l.guestConfirmed === 'yes').length;
  const noCount = logs.filter((l) => l.guestConfirmed === 'no').length;
  const confirmedTotal = yesCount + noCount;

  const avgRespSec =
    logs.length > 0
      ? Math.round(logs.reduce((s, l) => s + l.responseSec, 0) / logs.length)
      : st.avgResponseSec || 0;

  // Assigned dishes for Chefs
  const assignedDishes =
    st.role === 'chef'
      ? (state.menu || []).filter((m) => m.chefId === st.id)
      : [];

  // Reviews per role
  const waiterRevs = (state.waiterReviews || []).filter((r) => r.waiterId === st.id);
  const chefRevs = (state.chefReviews || []).filter((r) => r.chefId === st.id);
  const restRevs = state.restaurantFeedbacks || [];

  let recentReviews: StaffReviewSnippet[] = [];
  let avgStars = 5.0;
  let reviewsCount = st.reviewsCount || 0;

  if (st.role === 'chef') {
    reviewsCount = Math.max(chefRevs.length, st.reviewsCount || 0);
    avgStars =
      chefRevs.length > 0
        ? chefRevs.reduce((s, r) => s + r.rating, 0) / chefRevs.length
        : 4.8;
    recentReviews = chefRevs.slice(0, 6).map((r) => ({
      id: r.id,
      tableLabel: r.tableLabel,
      rating: r.rating,
      comment: r.comment,
      suggestion: r.suggestion,
      dishName: r.dishName,
      createdAt: r.createdAt,
    }));
  } else if (st.role === 'waiter') {
    reviewsCount = Math.max(waiterRevs.length, st.reviewsCount || 0);
    avgStars =
      waiterRevs.length > 0
        ? waiterRevs.reduce((s, r) => s + r.rating, 0) / waiterRevs.length
        : 4.7;
    recentReviews = waiterRevs.slice(0, 6).map((r) => ({
      id: r.id,
      tableLabel: r.tableLabel,
      rating: r.rating,
      comment: r.comment,
      suggestion: r.suggestion,
      createdAt: r.createdAt,
    }));
  } else {
    const combined = [
      ...waiterRevs.map((r) => ({
        id: r.id,
        tableLabel: r.tableLabel,
        rating: r.rating,
        comment: r.comment,
        suggestion: r.suggestion,
        createdAt: r.createdAt,
      })),
      ...restRevs.map((r) => ({
        id: r.id,
        tableLabel: r.tableLabel,
        rating: r.rating,
        comment: r.comment,
        suggestion: r.suggestion,
        createdAt: r.createdAt,
      })),
    ].sort((a, b) => b.createdAt - a.createdAt);
    reviewsCount = Math.max(waiterRevs.length, st.reviewsCount || 0);
    avgStars =
      combined.length > 0
        ? combined.reduce((s, r) => s + r.rating, 0) / combined.length
        : 4.8;
    recentReviews = combined.slice(0, 6);
  }

  const ratingPct = Math.max(20, Math.min(100, Math.round((avgStars / 5) * 100)));

  // Service / Dish Execution %
  let serviceExecutionPct = 90;
  if (st.role === 'waiter') {
    serviceExecutionPct =
      confirmedTotal > 0
        ? Math.round((yesCount / confirmedTotal) * 100)
        : st.ordersHandled > 0
        ? 92
        : 80;
  } else if (st.role === 'chef') {
    const activityScore = Math.min(100, 72 + Math.round((st.ordersHandled || 0) * 0.4));
    serviceExecutionPct = Math.round(activityScore * 0.4 + ratingPct * 0.6);
  } else {
    serviceExecutionPct = Math.min(100, 75 + Math.round((st.ordersHandled || 0) * 0.5));
  }

  // Speed %
  let speedPct = 92;
  if (st.role === 'chef') {
    speedPct = Math.min(100, 82 + Math.min(18, Math.round((st.ordersHandled || 0) / 4)));
  } else if (avgRespSec > 0) {
    if (avgRespSec <= 15) speedPct = 100;
    else if (avgRespSec <= 25) speedPct = 94;
    else if (avgRespSec <= 40) speedPct = 86;
    else if (avgRespSec <= 60) speedPct = 76;
    else speedPct = Math.max(40, 100 - Math.round((avgRespSec - 15) * 0.7));
  } else {
    speedPct = 88;
  }

  // Total Overall Score Percentage using Admin-Configurable Payroll Rules
  const rules: PayrollRuleSettings = {
    ...DEFAULT_PAYROLL_RULES,
    ...(state.settings?.payrollRules || {}),
  };

  const rawWeightSum =
    Math.max(0, rules.attendanceWeightPct) +
    Math.max(0, rules.punctualityWeightPct) +
    Math.max(0, rules.serviceWeightPct) +
    Math.max(0, rules.speedWeightPct) +
    Math.max(0, rules.ratingWeightPct);

  const wSum = rawWeightSum > 0 ? rawWeightSum : 100;
  let totalPct = Math.round(
    (attendancePct * Math.max(0, rules.attendanceWeightPct) +
      punctualityPct * Math.max(0, rules.punctualityWeightPct) +
      serviceExecutionPct * Math.max(0, rules.serviceWeightPct) +
      speedPct * Math.max(0, rules.speedWeightPct) +
      ratingPct * Math.max(0, rules.ratingWeightPct)) /
      wSum
  );
  totalPct = Math.max(0, Math.min(100, totalPct));

  const tier: StaffPerformanceSummary['tier'] =
    totalPct >= rules.bestWorkerMinPct
      ? 'best'
      : totalPct >= rules.goodWorkerMinPct
      ? 'good'
      : 'needs_work';
  const tierLabel =
    tier === 'best' ? 'Best Worker' : tier === 'good' ? 'Good Performance' : 'Needs Improvement';
  const tierUrdu =
    tier === 'best' ? 'بہترین ورکر' : tier === 'good' ? 'اچھی کارکردگی' : 'بہتری کی ضرورت';

  // Salary, Work-% Pay, Reward, Katoti (Deductions) & Advance Calculation
  const baseSalary = Math.max(
    0,
    Math.round(
      typeof st.baseSalary === 'number' && st.baseSalary > 0
        ? st.baseSalary
        : DEFAULT_BASE_SALARY_BY_ROLE[st.role] || 35000
    )
  );
  const earnedPctApplied =
    totalPct >= rules.goodWorkerMinPct ? 100 : Math.max(40, totalPct);
  const earnedSalary = Math.round((baseSalary * earnedPctApplied) / 100);

  const autoReward =
    totalPct >= rules.bestWorkerMinPct
      ? Math.round((baseSalary * Math.max(0, rules.bestRewardBonusPct)) / 100)
      : 0;
  const manualBonus = Math.max(0, Math.round(st.bonusTotal || 0));
  const totalReward = autoReward + manualBonus;

  const extraLeaves = Math.max(0, leaveCountYear - Math.max(0, rules.freeLeaveAllowanceDays));
  const rawLeaveCutPct = extraLeaves * Math.max(0, rules.perExtraLeaveCutPct);
  const rawLateCutPct = lateTotal * Math.max(0, rules.perLateCutPct);
  const rawLowPerfCutPct =
    totalPct < rules.lowPerfPenaltyTriggerPct ? Math.max(0, rules.lowPerfDeductionPct) : 0;

  const capPct = Math.max(5, Math.min(80, rules.maxTotalDeductionPct || 40));
  const totalRuleCutPct = rawLeaveCutPct + rawLateCutPct + rawLowPerfCutPct;
  const scale = totalRuleCutPct > capPct && totalRuleCutPct > 0 ? capPct / totalRuleCutPct : 1;

  const leaveCut = Math.round((baseSalary * rawLeaveCutPct * scale) / 100);
  const lateCut = Math.round((baseSalary * rawLateCutPct * scale) / 100);
  const lowPerfCut = Math.round((baseSalary * rawLowPerfCutPct * scale) / 100);
  const extraDeduction = Math.max(0, Math.round(st.extraDeduction || 0));
  const totalDeduction = leaveCut + lateCut + lowPerfCut + extraDeduction;

  const advanceTaken = Math.max(0, Math.round(st.advanceTaken || 0));
  const netPayable = Math.max(0, earnedSalary + totalReward - totalDeduction - advanceTaken);

  return {
    staff: st,
    isCheckedInToday,
    isOnLeaveToday,
    todayOpen,
    todayLatest,
    weeklyMinutes,
    monthlyMinutes,
    yearlyMinutes,
    presentDaysMonth,
    leaveCountYear,
    lateDaysCount: lateTotal,
    attendancePct,
    punctualityPct,
    serviceExecutionPct,
    speedPct,
    ratingPct,
    totalPct,
    tier,
    tierLabel,
    tierUrdu,
    avgStars: Number(avgStars.toFixed(1)),
    reviewsCount,
    callsHandled: logs.length,
    yesCount,
    noCount,
    assignedDishes,
    recentReviews,
    salary: {
      baseSalary,
      earnedPctApplied,
      earnedSalary,
      autoReward,
      manualBonus,
      totalReward,
      leaveCut,
      lateCut,
      lowPerfCut,
      extraDeduction,
      totalDeduction,
      advanceTaken,
      netPayable,
    },
  };
}

export function computeAllStaffPerformances(
  state: PublicRestaurantState,
  nowTick = Date.now()
): StaffPerformanceSummary[] {
  return (state.staff || [])
    .map((st) => computeStaffPerformance(st, state, nowTick))
    .sort(
      (a, b) =>
        b.totalPct - a.totalPct ||
        b.reviewsCount - a.reviewsCount ||
        b.staff.ordersHandled - a.staff.ordersHandled
    );
}
