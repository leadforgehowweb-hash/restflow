import crypto from 'crypto';
import {
  ChefReview,
  DishPrepMode,
  MenuItem,
  PortionSize,
  PromoDeal,
  WaiterReview,
} from '../../src/types/restaurant';
import { StoreContext } from './types';

export function createMenuAndReviewsService(ctx: StoreContext) {
  const upsertMenuItem = (input: Partial<MenuItem> & { id?: string }): MenuItem => {
    const resolvedChef = input.chefId ? ctx.getStaffById(input.chefId) : undefined;
    const chefId = input.chefId ?? resolvedChef?.id ?? null;
    const chefName = resolvedChef?.name ?? input.chefName ?? null;
    const sanitizedPrepMode: DishPrepMode | undefined =
      input.prepMode === 'pre_made'
        ? 'pre_made'
        : input.prepMode === 'cook_to_order'
        ? 'cook_to_order'
        : undefined;
    if (input.id) {
      const existing = ctx.state.menu.find((m) => m.id === input.id);
      if (existing) {
        Object.assign(existing, input, {
          chefId,
          chefName,
          prepMode: sanitizedPrepMode ?? existing.prepMode ?? 'cook_to_order',
        });
        ctx.schedulePersist();
        return existing;
      }
    }
    const price = Number(input.price || 180);
    const created: MenuItem = {
      id: `menu-${crypto.randomUUID().slice(0, 6)}`,
      name: input.name?.trim() || 'Chef Special',
      category: input.category || 'Starters',
      price,
      description: input.description?.trim() || 'Prepared fresh to order.',
      spiceLevel: input.spiceLevel ?? 1,
      allergens: input.allergens || [],
      sizes: input.sizes || {
        S: Math.round(price * 0.8),
        M: price,
        L: Math.round(price * 1.3),
      },
      deal: input.deal ?? null,
      station: input.station || 'Main',
      chefId,
      chefName,
      available: input.available ?? true,
      prepMinutes: input.prepMinutes ?? (sanitizedPrepMode === 'pre_made' ? 3 : 12),
      prepMode: sanitizedPrepMode || 'cook_to_order',
      recipe: input.recipe || [],
    };
    ctx.state.menu.unshift(created);
    ctx.schedulePersist();
    return created;
  };

  const upsertDeal = (input: Partial<PromoDeal> & { id?: string }): PromoDeal => {
    const items = Array.isArray(input.items)
      ? input.items.filter((i) => i.menuItemId && i.qty > 0)
      : [];
    const computedOriginal = items.reduce((sum, bi) => {
      const dish = ctx.state.menu.find((m) => m.id === bi.menuItemId);
      if (!dish) return sum;
      const sz: PortionSize = bi.size && ['S', 'M', 'L'].includes(bi.size) ? bi.size : 'M';
      return sum + (dish.sizes[sz] ?? dish.price) * bi.qty;
    }, 0);

    const originalPrice = Number(input.originalPrice || computedOriginal || 500);
    const dealPrice = Math.max(1, Number(input.dealPrice || Math.round(originalPrice * 0.8)));
    const pctOff =
      originalPrice > dealPrice ? Math.round(((originalPrice - dealPrice) / originalPrice) * 100) : 0;

    if (input.id) {
      const existing = ctx.state.deals.find((d) => d.id === input.id);
      if (existing) {
        Object.assign(existing, {
          ...input,
          items: items.length > 0 ? items : existing.items,
          originalPrice,
          dealPrice,
          badge: input.badge?.trim() || (pctOff > 0 ? `Save ${pctOff}%` : existing.badge),
        });
        ctx.schedulePersist();
        return existing;
      }
    }

    const firstDishImage =
      items.length > 0 ? ctx.state.menu.find((m) => m.id === items[0].menuItemId)?.imageUrl : undefined;
    const autoDescription = items
      .map((bi) => {
        const dish = ctx.state.menu.find((m) => m.id === bi.menuItemId);
        return dish ? `${bi.qty}x ${dish.name}` : '';
      })
      .filter(Boolean)
      .join(' + ');

    const created: PromoDeal = {
      id: `deal-${crypto.randomUUID().slice(0, 6)}`,
      title: input.title?.trim() || 'Special Combo Deal',
      urduTitle: input.urduTitle?.trim() || undefined,
      description: input.description?.trim() || autoDescription || 'Special restaurant combo meal.',
      urduDescription: input.urduDescription?.trim() || undefined,
      badge: input.badge?.trim() || (pctOff > 0 ? `Save ${pctOff}%` : 'Special Deal'),
      items,
      originalPrice,
      dealPrice,
      imageUrl: input.imageUrl?.trim() || firstDishImage,
      active: input.active ?? true,
      featured: input.featured ?? true,
    };
    ctx.state.deals.unshift(created);
    ctx.schedulePersist();
    return created;
  };

  const deleteDeal = (dealId: string): boolean => {
    const before = ctx.state.deals.length;
    ctx.state.deals = ctx.state.deals.filter((d) => d.id !== dealId);
    if (ctx.state.deals.length === before) return false;
    ctx.schedulePersist();
    return true;
  };

  const submitWaiterReview = (input: {
    tableId: string;
    waiterId: string;
    rating: number;
    comment?: string;
    suggestion?: string;
  }): { ok: true; review: WaiterReview } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    const waiter =
      ctx.getStaffById(input.waiterId) ||
      ctx.state.staff.find((s) => s.role === 'waiter') ||
      ctx.state.staff[0];
    if (!waiter) return { ok: false, error: 'Waiter not found.' };

    const review: WaiterReview = {
      id: `wrev-${crypto.randomUUID().slice(0, 8)}`,
      waiterId: waiter.id,
      waiterName: waiter.name,
      tableId: table.id,
      tableLabel: table.label,
      rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
      comment: String(input.comment || '').trim().slice(0, 280),
      suggestion: String(input.suggestion || '').trim().slice(0, 280) || undefined,
      createdAt: Date.now(),
    };
    ctx.state.waiterReviews.unshift(review);
    if (ctx.state.waiterReviews.length > 500) {
      ctx.state.waiterReviews = ctx.state.waiterReviews.slice(0, 500);
    }
    waiter.reviewsCount = (waiter.reviewsCount || 0) + 1;
    table.rewards.points += 15;
    ctx.schedulePersist();
    return { ok: true, review };
  };

  const submitChefReview = (input: {
    tableId: string;
    chefId: string;
    dishId?: string | null;
    rating: number;
    comment?: string;
    suggestion?: string;
  }): { ok: true; review: ChefReview } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    const chef =
      ctx.getStaffById(input.chefId) ||
      ctx.state.staff.find((s) => s.role === 'chef') ||
      ctx.state.staff[0];
    if (!chef) return { ok: false, error: 'Chef not found.' };
    const dish = input.dishId ? ctx.state.menu.find((m) => m.id === input.dishId) : undefined;

    const review: ChefReview = {
      id: `crev-${crypto.randomUUID().slice(0, 8)}`,
      chefId: chef.id,
      chefName: chef.name,
      dishId: dish?.id || null,
      dishName: dish?.name || null,
      tableId: table.id,
      tableLabel: table.label,
      rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
      comment: String(input.comment || '').trim().slice(0, 280),
      suggestion: String(input.suggestion || '').trim().slice(0, 280) || undefined,
      createdAt: Date.now(),
    };
    if (!Array.isArray(ctx.state.chefReviews)) ctx.state.chefReviews = [];
    ctx.state.chefReviews.unshift(review);
    if (ctx.state.chefReviews.length > 500) {
      ctx.state.chefReviews = ctx.state.chefReviews.slice(0, 500);
    }
    chef.reviewsCount = (chef.reviewsCount || 0) + 1;
    table.rewards.points += 15;
    ctx.schedulePersist();
    return { ok: true, review };
  };

  const submitUnifiedGuestReview = (input: {
    tableId: string;
    restaurant?: { rating: number; comment?: string; suggestion?: string } | null;
    chef?: { chefId: string; dishId?: string | null; rating: number; comment?: string; suggestion?: string } | null;
    waiter?: { waiterId: string; rating: number; comment?: string; suggestion?: string } | null;
  }): { ok: true; submittedCount: number } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    let submittedCount = 0;

    if (input.restaurant && input.restaurant.rating > 0) {
      if (!Array.isArray(ctx.state.restaurantFeedbacks)) ctx.state.restaurantFeedbacks = [];
      ctx.state.restaurantFeedbacks.unshift({
        id: `rfb-${crypto.randomUUID().slice(0, 8)}`,
        tableId: table.id,
        tableLabel: table.label,
        rating: Math.max(1, Math.min(5, Math.round(Number(input.restaurant.rating) || 5))),
        comment: String(input.restaurant.comment || '').trim().slice(0, 320),
        suggestion: String(input.restaurant.suggestion || '').trim().slice(0, 320) || undefined,
        createdAt: Date.now(),
      });
      if (ctx.state.restaurantFeedbacks.length > 500) {
        ctx.state.restaurantFeedbacks = ctx.state.restaurantFeedbacks.slice(0, 500);
      }
      submittedCount += 1;
    }

    if (input.chef && input.chef.chefId) {
      const res = submitChefReview({
        tableId: table.id,
        chefId: input.chef.chefId,
        dishId: input.chef.dishId,
        rating: input.chef.rating,
        comment: input.chef.comment,
        suggestion: input.chef.suggestion,
      });
      if (res.ok) submittedCount += 1;
    }

    if (input.waiter && input.waiter.waiterId) {
      const res = submitWaiterReview({
        tableId: table.id,
        waiterId: input.waiter.waiterId,
        rating: input.waiter.rating,
        comment: input.waiter.comment,
        suggestion: input.waiter.suggestion,
      });
      if (res.ok) submittedCount += 1;
    }

    if (submittedCount === 0) {
      return { ok: false, error: 'Please rate at least one section (Restaurant, Chef, or Waiter).' };
    }
    ctx.schedulePersist();
    return { ok: true, submittedCount };
  };

  const submitReview = (paymentId: string, rating: number, comment: string): boolean => {
    const payment = ctx.state.payments.find((p) => p.id === paymentId);
    if (!payment) return false;
    payment.review = {
      rating: Math.max(1, Math.min(5, Math.round(rating))),
      comment: comment.trim().slice(0, 300),
      createdAt: Date.now(),
    };
    ctx.schedulePersist();
    return true;
  };

  return {
    upsertMenuItem,
    upsertDeal,
    deleteDeal,
    submitWaiterReview,
    submitChefReview,
    submitUnifiedGuestReview,
    submitReview,
  };
}
