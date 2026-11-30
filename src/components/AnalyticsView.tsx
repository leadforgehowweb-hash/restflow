import React, { useMemo, useState } from 'react';
import { Permission, PublicRestaurantState } from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { computeStaffPerformance } from '../utils/staffPerformance';
import { downloadCsv } from '../utils/exportReports';
import { ReceiptPayload, ThermalReceiptModal } from './ThermalReceiptModal';
import { AnalyticsKpiStrip } from './analytics/AnalyticsKpiStrip';
import { WaiterServiceLeaderboard } from './analytics/WaiterServiceLeaderboard';
import { RevenueAndMixSection } from './analytics/RevenueAndMixSection';
import { TopDishesAndReceiptsSection } from './analytics/TopDishesAndReceiptsSection';
import { ChefAndFeedbackSection } from './analytics/ChefAndFeedbackSection';

interface AnalyticsViewProps {
  state: PublicRestaurantState;
  hasPermission?: (p: Permission) => boolean;
  apiCall?: ApiCallFn;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  state,
  hasPermission,
  apiCall,
}) => {
  const [receiptPayload, setReceiptPayload] = useState<ReceiptPayload | null>(null);
  const currency = state.settings.currency;
  const canReward = hasPermission ? hasPermission('rbac:manage') : false;

  const todayStats = useMemo(() => {
    const paidTips = state.payments.reduce((s, p) => s + p.tipAmount, 0);
    const paidTotal = state.payments.reduce((s, p) => s + p.total, 0);
    const paidTax = state.payments.reduce(
      (s, p) => s + (p.gstAmount || 0) + (p.serviceChargeAmount || 0),
      0
    );
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayExpenses = (state.expenses || [])
      .filter((e) => e.createdAt >= startOfToday.getTime())
      .reduce((s, e) => s + e.amount, 0);
    const netCashEstimate = paidTotal - todayExpenses;
    const pendingOpenValue = state.orders
      .filter((o) => o.status !== 'rejected' && o.status !== 'served')
      .reduce((s, o) => s + o.total, 0);

    const aov = state.payments.length > 0 ? Math.round(paidTotal / state.payments.length) : 0;

    const reviews = state.payments
      .map((p) => p.review)
      .filter((r): r is NonNullable<typeof r> => r !== null);
    const avgRating =
      reviews.length > 0
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        : '5.0';

    return {
      paidTips,
      paidTotal,
      paidTax,
      todayExpenses,
      netCashEstimate,
      pendingOpenValue,
      orderCount: state.payments.length,
      aov,
      avgRating,
      reviewCount: reviews.length,
    };
  }, [state.payments, state.orders, state.expenses]);

  const chefAnalytics = useMemo(() => {
    const chefs = state.staff.filter((s) => s.role === 'chef');
    const now = Date.now();
    return chefs
      .map((chef) => {
        const perf = computeStaffPerformance(chef, state, now);
        const reviews = (state.chefReviews || []).filter((r) => r.chefId === chef.id);
        return {
          chef,
          totalPct: perf.totalPct,
          reviewsCount: reviews.length,
          avgStars:
            reviews.length > 0
              ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
              : perf.avgStars,
          dishes: state.menu.filter((m) => m.chefId === chef.id),
        };
      })
      .sort((a, b) => b.totalPct - a.totalPct);
  }, [state]);

  const combinedSuggestionsFeed = useMemo(() => {
    const items: {
      id: string;
      targetType: 'Restaurant' | 'Chef & Dish' | 'Waiter';
      targetName: string;
      tableLabel: string;
      rating: number;
      comment: string;
      suggestion: string;
      createdAt: number;
    }[] = [];

    for (const rf of state.restaurantFeedbacks || []) {
      items.push({
        id: rf.id,
        targetType: 'Restaurant',
        targetName: state.settings.restaurantName || 'Spice Garden',
        tableLabel: rf.tableLabel,
        rating: rf.rating,
        comment: rf.comment,
        suggestion: rf.suggestion || '',
        createdAt: rf.createdAt,
      });
    }
    for (const cr of state.chefReviews || []) {
      items.push({
        id: cr.id,
        targetType: 'Chef & Dish',
        targetName: `${cr.chefName}${cr.dishName ? ` (${cr.dishName})` : ''}`,
        tableLabel: cr.tableLabel,
        rating: cr.rating,
        comment: cr.comment,
        suggestion: cr.suggestion || '',
        createdAt: cr.createdAt,
      });
    }
    for (const wr of state.waiterReviews || []) {
      items.push({
        id: wr.id,
        targetType: 'Waiter',
        targetName: wr.waiterName,
        tableLabel: wr.tableLabel,
        rating: wr.rating,
        comment: wr.comment,
        suggestion: wr.suggestion || '',
        createdAt: wr.createdAt,
      });
    }
    return items.sort((a, b) => b.createdAt - a.createdAt).slice(0, 12);
  }, [state.restaurantFeedbacks, state.chefReviews, state.waiterReviews, state.settings.restaurantName]);

  const topDishes = useMemo(() => {
    const map: Record<string, { name: string; qty: number; revenue: number; category: string }> = {};
    const addItems = (items: { name: string; qty: number; lineTotal: number }[]) => {
      for (const i of items) {
        const menuDish = state.menu.find((m) => m.name === i.name);
        if (!map[i.name]) {
          map[i.name] = {
            name: i.name,
            qty: 0,
            revenue: 0,
            category: menuDish?.category || 'Mains',
          };
        }
        map[i.name].qty += i.qty;
        map[i.name].revenue += i.lineTotal;
      }
    };
    state.payments.forEach((p) => addItems(p.items));
    state.orders.filter((o) => o.status !== 'rejected').forEach((o) => addItems(o.items));
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 7);
  }, [state.payments, state.orders, state.menu]);

  const exportCsv = () => {
    downloadCsv(
      `howweb-sales-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Receipt',
        'Branch',
        'Type',
        'Table / Token',
        'Customer',
        'Method',
        'Split Ways',
        'Subtotal',
        'GST Tax',
        'Service Charge',
        'Tip',
        'Loyalty Disc',
        'Total',
        'Paid At',
        'Review Rating',
      ],
      state.payments.map((p) => [
        p.receiptNumber,
        p.branchName || 'Main Branch',
        p.orderType || 'dine_in',
        p.tableLabel,
        p.customerPhone || '',
        p.method,
        p.splitWays,
        p.subtotal,
        p.gstAmount || 0,
        p.serviceChargeAmount || 0,
        p.tipAmount,
        p.loyaltyDiscount || 0,
        p.total,
        new Date(p.paidAt).toISOString(),
        p.review ? p.review.rating : '',
      ])
    );
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      <AnalyticsKpiStrip currency={currency} {...todayStats} />

      <WaiterServiceLeaderboard
        currency={currency}
        staff={state.staff}
        waiterServiceLogs={state.waiterServiceLogs || []}
        waiterReviews={state.waiterReviews || []}
        canReward={canReward}
        apiCall={apiCall}
      />

      <RevenueAndMixSection
        currency={currency}
        paidTotal={todayStats.paidTotal}
        historicalSales={state.historicalSales}
        payments={state.payments}
        onExportCsv={exportCsv}
      />

      <TopDishesAndReceiptsSection
        currency={currency}
        topDishes={topDishes}
        staff={state.staff}
        payments={state.payments}
        onOpenReceipt={setReceiptPayload}
      />

      <ChefAndFeedbackSection
        chefAnalytics={chefAnalytics}
        totalChefReviews={(state.chefReviews || []).length}
        combinedSuggestionsFeed={combinedSuggestionsFeed}
        canReward={canReward}
        apiCall={apiCall}
      />

      {receiptPayload && (
        <ThermalReceiptModal
          payload={receiptPayload}
          settings={state.settings}
          branches={state.branches}
          onClose={() => setReceiptPayload(null)}
        />
      )}
    </div>
  );
};
