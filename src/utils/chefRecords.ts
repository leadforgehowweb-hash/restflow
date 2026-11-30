import {
  ChefReview,
  MenuItem,
  Order,
  PortionSize,
  PublicRestaurantState,
  StaffMember,
} from '../types/restaurant';
import { DISH_IMAGE_FALLBACKS, URDU_DISHES } from './urduGuestCopy';

export interface ChefDishStat {
  menuItemId: string;
  name: string;
  urduName?: string;
  imageUrl?: string;
  totalQty: number;
  S: number;
  M: number;
  L: number;
}

export interface ChefRecordSummary {
  chef: StaffMember;
  totalDishesCooked: number;
  sizeCounts: Record<PortionSize, number>;
  inProgressCounts: {
    queued: number;
    preparing: number;
    readyNow: number;
  };
  assignedMenu: MenuItem[];
  dishBreakdown: ChefDishStat[];
  reviews: ChefReview[];
  reviewsCount: number;
  avgRating: number;
  feedbackCount: number;
  suggestionsList: {
    id: string;
    tableLabel: string;
    dishName?: string | null;
    suggestion: string;
    rating: number;
    createdAt: number;
  }[];
}

export function computeChefRecord(
  chef: StaffMember,
  state: PublicRestaurantState
): ChefRecordSummary {
  const menuById = new Map<string, MenuItem>();
  for (const m of state.menu || []) {
    menuById.set(m.id, m);
  }

  const assignedMenu = (state.menu || []).filter((m) => m.chefId === chef.id);
  const sizeCounts: Record<PortionSize, number> = { S: 0, M: 0, L: 0 };
  const inProgressCounts = { queued: 0, preparing: 0, readyNow: 0 };
  const dishMap = new Map<string, ChefDishStat>();

  let totalDishesCooked = 0;

  for (const order of state.orders || []) {
    if (order.status === 'rejected') continue;
    for (const item of order.items) {
      const menuMeta = menuById.get(item.menuItemId);
      const belongsToChef =
        item.preparedByStaffId === chef.id ||
        (!item.preparedByStaffId && menuMeta?.chefId === chef.id);

      if (!belongsToChef) continue;

      if (item.status === 'queued') {
        inProgressCounts.queued += item.qty;
        continue;
      }
      if (item.status === 'preparing') {
        inProgressCounts.preparing += item.qty;
        continue;
      }

      if (item.status === 'ready') {
        inProgressCounts.readyNow += item.qty;
      }

      // Count completed / cooked items ('ready' and 'served') in S/M/L dish record
      totalDishesCooked += item.qty;
      const sz: PortionSize =
        item.size === 'S' || item.size === 'L' ? item.size : 'M';
      sizeCounts[sz] += item.qty;

      const existing = dishMap.get(item.menuItemId) || {
        menuItemId: item.menuItemId,
        name: item.name,
        urduName: URDU_DISHES[item.menuItemId]?.name,
        imageUrl: menuMeta?.imageUrl || DISH_IMAGE_FALLBACKS[item.menuItemId],
        totalQty: 0,
        S: 0,
        M: 0,
        L: 0,
      };
      existing.totalQty += item.qty;
      existing[sz] += item.qty;
      dishMap.set(item.menuItemId, existing);
    }
  }

  const dishBreakdown = Array.from(dishMap.values()).sort(
    (a, b) => b.totalQty - a.totalQty
  );

  const reviews = (state.chefReviews || [])
    .filter((r) => r.chefId === chef.id)
    .sort((a, b) => b.createdAt - a.createdAt);

  const reviewsCount = reviews.length;
  const avgRating =
    reviewsCount > 0
      ? Number(
          (reviews.reduce((s, r) => s + r.rating, 0) / reviewsCount).toFixed(1)
        )
      : 5.0;

  const feedbackCount = reviews.filter((r) => Boolean(r.comment?.trim())).length;
  const suggestionsList = reviews
    .filter((r) => Boolean(r.suggestion?.trim()))
    .map((r) => ({
      id: r.id,
      tableLabel: r.tableLabel,
      dishName: r.dishName,
      suggestion: r.suggestion!.trim(),
      rating: r.rating,
      createdAt: r.createdAt,
    }));

  return {
    chef,
    totalDishesCooked,
    sizeCounts,
    inProgressCounts,
    assignedMenu,
    dishBreakdown,
    reviews,
    reviewsCount,
    avgRating,
    feedbackCount,
    suggestionsList,
  };
}

export function computeAllChefRecords(
  state: PublicRestaurantState
): ChefRecordSummary[] {
  return (state.staff || [])
    .filter((s) => s.role === 'chef')
    .map((c) => computeChefRecord(c, state))
    .sort((a, b) => b.totalDishesCooked - a.totalDishesCooked);
}
