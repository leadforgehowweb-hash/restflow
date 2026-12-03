import crypto from 'crypto';
import {
  DeliveryRider,
  DeliveryStatus,
  DishPrepMode,
  GuestMessage,
  MenuItem,
  Order,
  OrderItem,
  OrderType,
  PortionSize,
  TableState,
} from '../../src/types/restaurant';
import { generateTablePin } from './crypto';
import { StoreContext } from './types';

function buildOrderItemsFromCart(
  ctx: StoreContext,
  cartItems: {
    menuItemId?: string;
    dealId?: string;
    size?: PortionSize;
    qty: number;
    notes?: string;
  }[],
  maxBundleQty: number
):
  | { ok: true; orderItems: OrderItem[]; subtotal: number; discountTotal: number }
  | { ok: false; error: string } {
  const orderItems: OrderItem[] = [];
  let subtotal = 0;
  let discountTotal = 0;

  for (const reqItem of cartItems) {
    const bundleQty = Math.max(1, Math.min(maxBundleQty, Math.floor(Number(reqItem.qty) || 1)));

    if (reqItem.dealId) {
      const deal = ctx.state.deals.find((d) => d.id === reqItem.dealId);
      if (!deal || !deal.active) {
        return { ok: false, error: 'Selected deal is no longer available.' };
      }
      const resolvedDishes = deal.items
        .map((bi) => {
          const dish = ctx.state.menu.find((m) => m.id === bi.menuItemId);
          return dish ? { dish, bi } : null;
        })
        .filter(
          (x): x is { dish: MenuItem; bi: { menuItemId: string; qty: number; size?: PortionSize } } =>
            Boolean(x)
        );

      if (resolvedDishes.length === 0) {
        return { ok: false, error: `${deal.title} has no valid menu dishes.` };
      }

      const totalDealGross = Math.max(deal.dealPrice, deal.originalPrice) * bundleQty;
      const totalDealNet = deal.dealPrice * bundleQty;
      const totalDealDisc = Math.max(0, totalDealGross - totalDealNet);
      subtotal += totalDealGross;
      discountTotal += totalDealDisc;

      const dealDiscountPct =
        totalDealGross > 0 ? Math.round((totalDealDisc / totalDealGross) * 100) : 0;

      const rawDishTotals = resolvedDishes.map(({ dish, bi }) => {
        const sz: PortionSize = bi.size && ['S', 'M', 'L'].includes(bi.size) ? bi.size : 'M';
        return (dish.sizes[sz] ?? dish.price) * bi.qty * bundleQty;
      });
      const rawSum = rawDishTotals.reduce((a, b) => a + b, 0) || 1;
      let allocated = 0;

      resolvedDishes.forEach(({ dish, bi }, idx) => {
        const sz: PortionSize = bi.size && ['S', 'M', 'L'].includes(bi.size) ? bi.size : 'M';
        const itemQty = Math.max(1, bi.qty * bundleQty);
        const unitPrice = dish.sizes[sz] ?? dish.price;
        const lineTotal =
          idx === resolvedDishes.length - 1
            ? Math.max(0, totalDealNet - allocated)
            : Math.round((rawDishTotals[idx] / rawSum) * totalDealNet);
        allocated += lineTotal;

        const dishPrepMode: DishPrepMode =
          dish.prepMode === 'pre_made' ? 'pre_made' : 'cook_to_order';
        orderItems.push({
          id: `oi-${crypto.randomUUID().slice(0, 8)}`,
          menuItemId: dish.id,
          name: `${dish.name} (${deal.title})`,
          size: sz,
          spiceLevel: dish.spiceLevel,
          qty: itemQty,
          unitPrice,
          discountPct: dealDiscountPct,
          lineTotal,
          station: dish.station,
          prepMode: dishPrepMode,
          status: dishPrepMode === 'pre_made' ? 'ready' : 'queued',
          notes: `Deal: ${deal.title}`,
          ...(dishPrepMode === 'pre_made'
            ? {
                preparedByStaffId: dish.chefId ?? null,
                preparedByStaffName: dish.chefName ?? null,
                preparedAt: Date.now(),
              }
            : {}),
        });
      });
      continue;
    }

    const dish = ctx.state.menu.find((m) => m.id === reqItem.menuItemId);
    if (!dish) return { ok: false, error: 'Menu item no longer exists.' };
    if (!dish.available) return { ok: false, error: `${dish.name} is currently sold out.` };
    const size: PortionSize =
      reqItem.size && ['S', 'M', 'L'].includes(reqItem.size) ? reqItem.size : 'M';
    const unitPrice = dish.sizes[size] ?? dish.price;
    const discountPct = dish.deal?.discountPct ?? 0;
    const gross = unitPrice * bundleQty;
    const disc = Math.round((gross * discountPct) / 100);
    const lineTotal = gross - disc;

    subtotal += gross;
    discountTotal += disc;

    const dishPrepMode: DishPrepMode =
      dish.prepMode === 'pre_made' ? 'pre_made' : 'cook_to_order';
    orderItems.push({
      id: `oi-${crypto.randomUUID().slice(0, 8)}`,
      menuItemId: dish.id,
      name: dish.name,
      size,
      spiceLevel: dish.spiceLevel,
      qty: bundleQty,
      unitPrice,
      discountPct,
      lineTotal,
      station: dish.station,
      prepMode: dishPrepMode,
      status: dishPrepMode === 'pre_made' ? 'ready' : 'queued',
      notes: reqItem.notes ? String(reqItem.notes).slice(0, 120) : undefined,
      ...(dishPrepMode === 'pre_made'
        ? {
            preparedByStaffId: dish.chefId ?? null,
            preparedByStaffName: dish.chefName ?? null,
            preparedAt: Date.now(),
          }
        : {}),
    });
  }

  return { ok: true, orderItems, subtotal, discountTotal };
}

function deductOrderRecipeInventory(
  ctx: StoreContext,
  order: Order,
  actorLabel: string,
  now: number
) {
  for (const item of order.items) {
    const dish = ctx.state.menu.find((m) => m.id === item.menuItemId);
    if (!dish) continue;
    for (const ingReq of dish.recipe) {
      const inv = ctx.state.inventory.find((i) => i.id === ingReq.ingredientId);
      if (!inv) continue;
      const prevQty = inv.quantity;
      const deduction = Number((ingReq.qty * item.qty).toFixed(2));
      inv.quantity = Math.max(0, Number((inv.quantity - deduction).toFixed(2)));
      inv.totalOutQty = Number(((inv.totalOutQty || 0) + deduction).toFixed(2));
      inv.totalOutAmount = Math.round((inv.totalOutAmount || 0) + deduction * inv.unitCost);
      inv.lastUpdatedAt = now;
      ctx.state.inventoryLogs.unshift({
        id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
        ingredientId: inv.id,
        ingredientName: inv.name,
        unit: inv.unit,
        direction: 'out',
        delta: -deduction,
        previousQuantity: prevQty,
        newQuantity: inv.quantity,
        unitCost: inv.unitCost,
        totalValue: Math.round(deduction * inv.unitCost),
        reason: 'Order Deduction',
        actorName: actorLabel,
        createdAt: now,
      });
      ctx.syncMenuAvailabilityForIngredient(inv.id, inv.quantity);
    }
  }
}

export function createFloorOrderService(ctx: StoreContext) {
  const syncOrderWaiter = (order: Order, fallbackStaffId?: string) => {
    if (order.orderType === 'takeaway' || order.orderType === 'delivery') return;
    const table = ctx.state.tables.find((t) => t.id === order.tableId);
    const assignedId = table?.assignedWaiterId || order.waiterId || fallbackStaffId || null;
    const assignedStaff = assignedId ? ctx.getStaffById(assignedId) : undefined;
    if (assignedStaff) {
      order.waiterId = assignedStaff.id;
      order.waiterName = assignedStaff.name;
      order.waiterEmployeeCode = assignedStaff.employeeCode || null;
    } else if (!assignedId) {
      order.waiterId = null;
      order.waiterName = null;
      order.waiterEmployeeCode = null;
    }
  };

  const setKdsTargetMinutes = (minutes: number): number => {
    const clamped = Math.max(2, Math.min(120, Math.round(Number(minutes) || 15)));
    ctx.state.settings.kdsTargetMinutes = clamped;
    ctx.schedulePersist();
    return clamped;
  };

  const placeGuestOrder = (
    tableId: string,
    cartItems: { menuItemId?: string; dealId?: string; size?: PortionSize; qty: number; notes?: string }[],
    options?: { isStaffPreview?: boolean }
  ): { ok: true; order: Order } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return { ok: false, error: 'Order must contain at least one item.' };
    }
    const lockEnabled = ctx.state.settings.requireTableSessionLock !== false;
    if (!options?.isStaffPreview && lockEnabled) {
      if (table.status === 'free') {
        return {
          ok: false,
          error: 'Table session is closed. Ask your waiter to activate your table first.',
        };
      }
      if (table.guestAccessLocked) {
        return {
          ok: false,
          error: 'QR ordering is locked on this table by staff.',
        };
      }
    }

    const built = buildOrderItemsFromCart(ctx, cartItems, 20);
    if (!built.ok) return built;

    if (table.status === 'free') {
      table.status = 'waiting_order';
      table.seatedAt = Date.now();
      table.vacatedAt = null;
      table.guestCount = Math.max(1, table.guestCount || 2);
      table.guestGroupLabel =
        table.guestGroupLabel === 'Available' ? 'Walk-in Guests' : table.guestGroupLabel;
    } else if (table.status === 'occupied') {
      table.status = 'waiting_order';
    }

    const assignedWaiter = table.assignedWaiterId
      ? ctx.getStaffById(table.assignedWaiterId)
      : undefined;

    const order: Order = {
      id: `ord-${ctx.state.nextOrderSeq}`,
      orderNumber: `#${ctx.state.nextOrderSeq}`,
      orderType: 'dine_in',
      source: 'guest_mobile',
      tableId: table.id,
      tableLabel: table.label,
      sessionId: table.currentSessionId,
      items: built.orderItems,
      status: 'pending_staff',
      createdAt: Date.now(),
      acceptedAt: null,
      readyAt: null,
      pickedUpAt: null,
      completedAt: null,
      acceptedByStaffId: null,
      waiterId: assignedWaiter?.id ?? null,
      waiterName: assignedWaiter?.name ?? null,
      waiterEmployeeCode: assignedWaiter?.employeeCode ?? null,
      subtotal: built.subtotal,
      discountTotal: built.discountTotal,
      total: built.subtotal - built.discountTotal,
    };

    ctx.state.nextOrderSeq += 1;
    ctx.state.orders.unshift(order);
    table.rewards.points += 25;
    ctx.schedulePersist();
    return { ok: true, order };
  };

  const acceptOrder = (
    orderId: string,
    staffId: string
  ): { ok: true; order: Order } | { ok: false; error: string } => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    if (order.status !== 'pending_staff') return { ok: false, error: 'Order has already been processed.' };

    const now = Date.now();
    for (const item of order.items) {
      const dishMeta = ctx.state.menu.find((m) => m.id === item.menuItemId);
      const isPreMade = item.prepMode === 'pre_made' || dishMeta?.prepMode === 'pre_made';
      item.prepMode = isPreMade ? 'pre_made' : 'cook_to_order';
      if (isPreMade && item.status !== 'served') {
        const wasNotReady = item.status !== 'ready';
        item.status = 'ready';
        item.preparedAt = item.preparedAt || now;
        const assignedChef = dishMeta?.chefId ? ctx.getStaffById(dishMeta.chefId) : undefined;
        if (assignedChef) {
          item.preparedByStaffId = item.preparedByStaffId || assignedChef.id;
          item.preparedByStaffName = item.preparedByStaffName || assignedChef.name;
          if (wasNotReady) assignedChef.ordersHandled = (assignedChef.ordersHandled || 0) + item.qty;
        }
      }
    }

    const allAlreadyReady =
      order.items.length > 0 && order.items.every((i) => i.status === 'ready' || i.status === 'served');
    order.status = allAlreadyReady ? 'ready' : 'in_kitchen';
    order.acceptedAt = now;
    order.readyAt = allAlreadyReady ? now : null;
    order.acceptedByStaffId = staffId;

    const staffMember = ctx.getStaffById(staffId);
    if (staffMember) staffMember.ordersHandled += 1;

    const table = ctx.state.tables.find((t) => t.id === order.tableId);
    if (table) {
      if (!table.waiterCall.active) table.status = 'occupied';
      if (!table.assignedWaiterId) table.assignedWaiterId = staffId;
    }
    syncOrderWaiter(order, staffId);

    deductOrderRecipeInventory(ctx, order, `${staffMember?.name ?? 'Staff'} (Order ${order.orderNumber})`, now);
    ctx.schedulePersist();
    return { ok: true, order };
  };

  const rejectOrder = (orderId: string): boolean => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'pending_staff') return false;
    order.status = 'rejected';
    const table = ctx.state.tables.find((t) => t.id === order.tableId);
    if (table && table.status === 'waiting_order') table.status = 'occupied';
    ctx.schedulePersist();
    return true;
  };

  const advanceOrderItemStatus = (
    orderId: string,
    itemId: string,
    nextStatus: 'queued' | 'preparing' | 'ready' | 'served',
    actorStaffId?: string
  ): boolean => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const item = order.items.find((i) => i.id === itemId);
    if (!item) return false;

    const prevStatus = item.status;
    item.status = nextStatus;

    const menuMeta = ctx.state.menu.find((m) => m.id === item.menuItemId);
    const actor = actorStaffId ? ctx.getStaffById(actorStaffId) : undefined;
    const existingChef = item.preparedByStaffId ? ctx.getStaffById(item.preparedByStaffId) : undefined;
    const resolvedChef =
      (actor && actor.role === 'chef' ? actor : undefined) ||
      (existingChef && existingChef.role === 'chef' ? existingChef : undefined) ||
      (menuMeta?.chefId ? ctx.getStaffById(menuMeta.chefId) : undefined) ||
      actor;

    if (resolvedChef && (nextStatus === 'preparing' || nextStatus === 'ready' || nextStatus === 'served')) {
      if (!item.preparedByStaffId || resolvedChef.role === 'chef') {
        item.preparedByStaffId = resolvedChef.id;
        item.preparedByStaffName = resolvedChef.name;
      }
      if (nextStatus === 'ready' || nextStatus === 'served') {
        item.preparedAt = item.preparedAt || Date.now();
        if (prevStatus !== 'ready' && prevStatus !== 'served') {
          resolvedChef.ordersHandled = (resolvedChef.ordersHandled || 0) + item.qty;
        }
      }
    }

    const now = Date.now();
    const allServed = order.items.every((i) => i.status === 'served');
    const allReadyOrServed = order.items.every((i) => i.status === 'ready' || i.status === 'served');
    syncOrderWaiter(order);
    if (allServed) {
      order.status = 'served';
      order.readyAt = order.readyAt || now;
      order.pickedUpAt = order.pickedUpAt || now;
      order.completedAt = order.completedAt || now;
    } else if (allReadyOrServed) {
      order.status = 'ready';
      order.readyAt = order.readyAt || now;
    } else {
      order.status = 'in_kitchen';
      order.readyAt = null;
    }

    ctx.schedulePersist();
    return true;
  };

  const assignOrderItemChef = (orderId: string, itemId: string, chefId: string): boolean => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const item = order.items.find((i) => i.id === itemId);
    if (!item) return false;
    const chef = ctx.getStaffById(chefId);
    if (!chef || chef.role !== 'chef') return false;
    item.preparedByStaffId = chef.id;
    item.preparedByStaffName = chef.name;
    ctx.schedulePersist();
    return true;
  };

  const bumpOrderTicket = (
    orderId: string,
    station?: string,
    actorStaffId?: string,
    filterChefId?: string
  ): boolean => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const targetItems = order.items.filter((i) => {
      if (station && i.station !== station) return false;
      if (filterChefId) {
        const menuMeta = ctx.state.menu.find((m) => m.id === i.menuItemId);
        const ownerChefId = i.preparedByStaffId || menuMeta?.chefId || null;
        if (ownerChefId !== filterChefId) return false;
      }
      return true;
    });
    if (targetItems.length === 0) return false;

    const hasQueued = targetItems.some((i) => i.status === 'queued');
    const hasPreparing = targetItems.some((i) => i.status === 'preparing');
    const nextStatus = hasQueued ? 'preparing' : hasPreparing ? 'ready' : 'served';
    const actor = actorStaffId ? ctx.getStaffById(actorStaffId) : undefined;

    for (const item of targetItems) {
      const shouldAdvance =
        (nextStatus === 'preparing' && item.status === 'queued') ||
        (nextStatus === 'ready' && (item.status === 'queued' || item.status === 'preparing')) ||
        nextStatus === 'served';
      if (shouldAdvance) {
        const prevStatus = item.status;
        item.status = nextStatus;
        const menuMeta = ctx.state.menu.find((m) => m.id === item.menuItemId);
        const existingChef = item.preparedByStaffId ? ctx.getStaffById(item.preparedByStaffId) : undefined;
        const chefOwner =
          (actor && actor.role === 'chef' ? actor : undefined) ||
          (existingChef && existingChef.role === 'chef' ? existingChef : undefined) ||
          (menuMeta?.chefId ? ctx.getStaffById(menuMeta.chefId) : undefined) ||
          actor;
        if (chefOwner) {
          if (!item.preparedByStaffId || chefOwner.role === 'chef') {
            item.preparedByStaffId = chefOwner.id;
            item.preparedByStaffName = chefOwner.name;
          }
          if (nextStatus === 'ready' || nextStatus === 'served') {
            item.preparedAt = item.preparedAt || Date.now();
            if (prevStatus !== 'ready' && prevStatus !== 'served') {
              chefOwner.ordersHandled = (chefOwner.ordersHandled || 0) + item.qty;
            }
          }
        }
      }
    }

    const now = Date.now();
    const allServed = order.items.every((i) => i.status === 'served');
    const allReady = order.items.every((i) => i.status === 'ready' || i.status === 'served');
    syncOrderWaiter(order);
    if (allServed) {
      order.status = 'served';
      order.readyAt = order.readyAt || now;
      order.pickedUpAt = order.pickedUpAt || now;
      order.completedAt = order.completedAt || now;
    } else if (allReady) {
      order.status = 'ready';
      order.readyAt = order.readyAt || now;
    }
    ctx.schedulePersist();
    return true;
  };

  const markOrderPickedUpByWaiter = (
    orderId: string,
    staffId: string
  ):
    | {
        ok: true;
        order: Order;
        servedCount: number;
        fullyServed: boolean;
        waiterId: string;
        waiterName: string;
        employeeCode: string;
        tableLabel: string;
      }
    | { ok: false; status: number; error: string } => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, status: 404, error: 'Order not found.' };
    if (order.status === 'rejected' || order.status === 'served') {
      return { ok: false, status: 400, error: 'Order is already completed or closed.' };
    }

    const readyItems = order.items.filter((i) => i.status === 'ready');
    const fallbackUnserved = order.status === 'ready' ? order.items.filter((i) => i.status !== 'served') : [];
    const toServe = readyItems.length > 0 ? readyItems : fallbackUnserved;

    if (toServe.length === 0) {
      return {
        ok: false,
        status: 400,
        error: 'No ready dishes waiting for pickup on this order yet.',
      };
    }

    const now = Date.now();
    const actingStaff = ctx.getStaffById(staffId);
    const table = ctx.state.tables.find((t) => t.id === order.tableId);

    for (const item of toServe) {
      item.status = 'served';
      item.preparedAt = item.preparedAt || now;
    }

    if (table && !table.assignedWaiterId && actingStaff?.role === 'waiter') {
      table.assignedWaiterId = actingStaff.id;
    }
    syncOrderWaiter(order, staffId);

    const waiterId = actingStaff?.id || order.waiterId || staffId;
    const waiterName = actingStaff?.name || order.waiterName || 'Waiter';
    const employeeCode = actingStaff?.employeeCode || order.waiterEmployeeCode || waiterId.toUpperCase();

    order.servedByWaiterId = waiterId;
    order.servedByWaiterName = waiterName;
    order.servedByEmployeeCode = employeeCode;
    order.pickedUpAt = now;

    const fullyServed = order.items.every((i) => i.status === 'served');
    if (fullyServed) {
      order.status = 'served';
      order.readyAt = order.readyAt || now;
      order.completedAt = order.completedAt || now;
    }

    if (table && table.status === 'waiting_order') {
      const stillPending = ctx.state.orders.some(
        (o) => o.tableId === table.id && o.sessionId === table.currentSessionId && o.status === 'pending_staff'
      );
      if (!stillPending) table.status = 'occupied';
    }

    ctx.schedulePersist();
    return {
      ok: true,
      order,
      servedCount: toServe.length,
      fullyServed,
      waiterId,
      waiterName,
      employeeCode,
      tableLabel: order.tableLabel || order.tableId,
    };
  };

  const callWaiter = (tableId: string, reason?: string): boolean => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    table.status = 'needs_help';
    table.waiterCall = {
      active: true,
      reason: reason?.trim() || 'Guest assistance requested',
      requestedAt: Date.now(),
      arrived: false,
      arrivedAt: null,
      arrivedByStaffId: null,
      arrivedByStaffName: null,
      arrivedByEmployeeCode: null,
      arrivedByPhotoUrl: null,
      guestConfirmed: null,
      guestConfirmedAt: null,
    };
    ctx.schedulePersist();
    return true;
  };

  const markWaiterArrived = (
    tableId: string,
    staffId: string
  ):
    | { ok: true; waiterId: string; waiterName: string; employeeCode: string; tableLabel: string }
    | { ok: false; status: number; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, status: 404, error: 'Table not found.' };

    if (!table.waiterCall.active && table.waiterCall.arrived && table.waiterCall.guestConfirmed === null) {
      return {
        ok: false,
        status: 409,
        error: `Already accepted by ${table.waiterCall.arrivedByStaffName || 'another waiter'} (${
          table.waiterCall.arrivedByEmployeeCode || 'Staff'
        }).`,
      };
    }

    const now = Date.now();
    const requestedAt = table.waiterCall.requestedAt || now;
    const actingStaff = ctx.getStaffById(staffId) || ctx.getStaffById(table.assignedWaiterId || '');
    const waiterId = actingStaff?.id || staffId;
    const waiterName = actingStaff?.name || 'Waiter';
    const employeeCode = actingStaff?.employeeCode || waiterId.toUpperCase();
    const photoUrl = actingStaff?.photoUrl || null;
    const responseSec = Math.max(1, Math.round((now - requestedAt) / 1000));

    if (actingStaff) {
      actingStaff.avgResponseSec =
        actingStaff.avgResponseSec > 0
          ? Math.round((actingStaff.avgResponseSec * 3 + responseSec) / 4)
          : responseSec;
    }
    if (actingStaff?.role === 'waiter') table.assignedWaiterId = actingStaff.id;

    ctx.state.waiterServiceLogs.unshift({
      id: `wlog-${crypto.randomUUID().slice(0, 8)}`,
      waiterId,
      waiterName,
      tableId: table.id,
      tableLabel: table.label,
      reason: table.waiterCall.reason || 'Guest assistance',
      requestedAt,
      arrivedAt: now,
      responseSec,
      guestConfirmed: 'pending',
    });
    if (ctx.state.waiterServiceLogs.length > 500) {
      ctx.state.waiterServiceLogs = ctx.state.waiterServiceLogs.slice(0, 500);
    }

    table.waiterCall = {
      active: false,
      reason: table.waiterCall.reason,
      requestedAt: table.waiterCall.requestedAt,
      arrived: true,
      arrivedAt: now,
      arrivedByStaffId: waiterId,
      arrivedByStaffName: waiterName,
      arrivedByEmployeeCode: employeeCode,
      arrivedByPhotoUrl: photoUrl,
      guestConfirmed: null,
      guestConfirmedAt: null,
    };
    const hasPendingOrder = ctx.state.orders.some(
      (o) => o.tableId === tableId && o.sessionId === table.currentSessionId && o.status === 'pending_staff'
    );
    table.status = hasPendingOrder ? 'waiting_order' : table.seatedAt ? 'occupied' : 'free';
    ctx.schedulePersist();
    return { ok: true, waiterId, waiterName, employeeCode, tableLabel: table.label };
  };

  const confirmWaiterArrival = (
    tableId: string,
    confirmed: boolean
  ): { ok: true; confirmed: boolean } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    const now = Date.now();
    const latestPendingLog = ctx.state.waiterServiceLogs.find(
      (l) => l.tableId === tableId && l.guestConfirmed === 'pending'
    );
    if (latestPendingLog) latestPendingLog.guestConfirmed = confirmed ? 'yes' : 'no';

    if (confirmed) {
      table.waiterCall = {
        ...table.waiterCall,
        active: false,
        arrived: true,
        guestConfirmed: 'yes',
        guestConfirmedAt: now,
      };
      table.rewards.points += 10;
    } else {
      const baseReason = (table.waiterCall.reason || 'Guest assistance').replace(
        /\s*\(Guest tapped No.*?\)$/i,
        ''
      );
      table.status = 'needs_help';
      table.waiterCall = {
        ...table.waiterCall,
        active: true,
        reason: `${baseReason} (Guest tapped No - still waiting)`,
        requestedAt: table.waiterCall.requestedAt || now,
        arrived: false,
        arrivedAt: null,
        arrivedByStaffId: null,
        arrivedByStaffName: null,
        arrivedByEmployeeCode: null,
        arrivedByPhotoUrl: null,
        guestConfirmed: 'no',
        guestConfirmedAt: now,
      };
    }

    ctx.schedulePersist();
    return { ok: true, confirmed };
  };

  const claimTablesForWaiter = (
    waiterId: string,
    tableIds: string[]
  ): { ok: true; count: number } | { ok: false; error: string } => {
    const staff = ctx.getStaffById(waiterId);
    if (!staff) return { ok: false, error: 'Waiter account not found.' };
    const set = new Set(tableIds);
    let count = 0;
    for (const t of ctx.state.tables) {
      if (set.has(t.id)) {
        t.assignedWaiterId = staff.id;
        count += 1;
      }
    }
    if (count === 0) return { ok: false, error: 'No matching tables found to scan/claim.' };
    for (const ord of ctx.state.orders) {
      if (
        set.has(ord.tableId) &&
        ord.orderType !== 'takeaway' &&
        ord.orderType !== 'delivery' &&
        (ord.status === 'pending_staff' || ord.status === 'in_kitchen' || ord.status === 'ready')
      ) {
        ord.waiterId = staff.id;
        ord.waiterName = staff.name;
        ord.waiterEmployeeCode = staff.employeeCode || null;
      }
    }
    ctx.schedulePersist();
    return { ok: true, count };
  };

  const updateTable = (
    tableId: string,
    patch: {
      status?: 'free' | 'occupied';
      assignedWaiterId?: string | null;
      guestCount?: number;
      guestGroupLabel?: string;
      zone?: string;
      seats?: number;
      label?: string;
      guestAccessLocked?: boolean;
    }
  ): boolean => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    if (patch.assignedWaiterId !== undefined) {
      table.assignedWaiterId = patch.assignedWaiterId;
      const wStaff = patch.assignedWaiterId ? ctx.getStaffById(patch.assignedWaiterId) : undefined;
      for (const ord of ctx.state.orders) {
        if (
          ord.tableId === table.id &&
          ord.orderType !== 'takeaway' &&
          ord.orderType !== 'delivery' &&
          (ord.status === 'pending_staff' || ord.status === 'in_kitchen' || ord.status === 'ready')
        ) {
          ord.waiterId = wStaff?.id ?? null;
          ord.waiterName = wStaff?.name ?? null;
          ord.waiterEmployeeCode = wStaff?.employeeCode ?? null;
        }
      }
    }
    if (patch.guestCount !== undefined) table.guestCount = Math.max(0, patch.guestCount);
    if (patch.guestGroupLabel !== undefined) table.guestGroupLabel = patch.guestGroupLabel;
    if (typeof patch.guestAccessLocked === 'boolean') {
      table.guestAccessLocked = patch.guestAccessLocked;
    }
    if (typeof patch.zone === 'string' && patch.zone.trim()) {
      const cleanZone = patch.zone.trim();
      table.zone = cleanZone;
      if (!ctx.state.tableZones.includes(cleanZone)) ctx.state.tableZones.push(cleanZone);
    }
    if (typeof patch.seats === 'number' && !Number.isNaN(patch.seats)) {
      table.seats = Math.max(1, Math.min(24, Math.round(patch.seats)));
    }
    if (typeof patch.label === 'string' && patch.label.trim()) table.label = patch.label.trim();
    if (patch.status === 'free') {
      const wasOccupied = table.status !== 'free';
      table.status = 'free';
      table.seatedAt = null;
      table.vacatedAt = wasOccupied ? Date.now() : table.vacatedAt || Date.now();
      table.guestCount = 0;
      table.guestGroupLabel = 'Available';
      table.waiterCall = { active: false, reason: '', requestedAt: null, arrived: false, arrivedAt: null };
      table.currentSessionId = `sess-${table.id.toLowerCase()}-${Date.now().toString(36)}`;
      table.tablePin = generateTablePin();
      table.guestSessionNonce = crypto.randomBytes(6).toString('hex');
      table.guestAccessEpoch = (table.guestAccessEpoch || 1) + 1;
      table.guestAccessLocked = false;
      table.guestCheckInRequest = null;
      table.approvedCheckInRequestId = null;
    } else if (patch.status === 'occupied') {
      const wasFree = table.status === 'free';
      table.status = 'occupied';
      table.seatedAt = table.seatedAt || Date.now();
      table.vacatedAt = null;
      if (table.guestCount === 0) table.guestCount = 2;
      if (table.guestGroupLabel === 'Available') table.guestGroupLabel = 'Walk-in Guests';
      if (wasFree) {
        table.tablePin = generateTablePin();
        table.guestSessionNonce = crypto.randomBytes(6).toString('hex');
        table.guestAccessEpoch = (table.guestAccessEpoch || 1) + 1;
        table.guestAccessLocked = false;
        table.guestCheckInRequest = null;
        table.approvedCheckInRequestId = null;
      }
    }
    ctx.schedulePersist();
    return true;
  };

  const addTable = (input: { seats: number; zone: string }): TableState => {
    const nextNum = ctx.state.tables.reduce((max, t) => Math.max(max, t.number), 0) + 1;
    const cleanZone = input.zone?.trim() || ctx.state.tableZones[0] || 'Main Hall';
    if (!ctx.state.tableZones.includes(cleanZone)) ctx.state.tableZones.push(cleanZone);
    const id = `T${nextNum}`;
    const newTable: TableState = {
      id,
      number: nextNum,
      label: `Table ${String(nextNum).padStart(2, '0')}`,
      seats: Math.max(2, Math.min(24, input.seats || 4)),
      zone: cleanZone,
      status: 'free',
      assignedWaiterId: null,
      guestCount: 0,
      guestGroupLabel: 'Available',
      seatedAt: null,
      vacatedAt: Date.now(),
      qrActive: true,
      currentSessionId: `sess-${id.toLowerCase()}-${Date.now().toString(36)}`,
      tablePin: generateTablePin(),
      guestSessionNonce: crypto.randomBytes(6).toString('hex'),
      guestAccessEpoch: 1,
      guestAccessLocked: false,
      guestCheckInRequest: null,
      approvedCheckInRequestId: null,
      waiterCall: { active: false, reason: '', requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 0, nextRewardAt: 500, rewardName: 'Free Choco Lava Cake', redeemedCount: 0 },
    };
    ctx.state.tables.push(newTable);
    ctx.schedulePersist();
    return newTable;
  };

  const addTableZone = (name: string): { ok: true; zones: string[] } | { ok: false; error: string } => {
    const clean = name.trim();
    if (!clean) return { ok: false, error: 'Section name cannot be empty.' };
    if (ctx.state.tableZones.some((z) => z.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, error: `Section "${clean}" already exists.` };
    }
    ctx.state.tableZones.push(clean);
    ctx.schedulePersist();
    return { ok: true, zones: ctx.state.tableZones };
  };

  const renameTableZone = (
    oldName: string,
    newName: string
  ): { ok: true; zones: string[] } | { ok: false; error: string } => {
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();
    if (!cleanOld || !cleanNew) {
      return { ok: false, error: 'Both existing and new section names are required.' };
    }
    const idx = ctx.state.tableZones.findIndex((z) => z === cleanOld);
    if (idx === -1) return { ok: false, error: 'Section not found.' };
    if (
      cleanOld.toLowerCase() !== cleanNew.toLowerCase() &&
      ctx.state.tableZones.some((z) => z.toLowerCase() === cleanNew.toLowerCase())
    ) {
      return { ok: false, error: `Section "${cleanNew}" already exists.` };
    }
    ctx.state.tableZones[idx] = cleanNew;
    for (const t of ctx.state.tables) {
      if (t.zone === cleanOld) t.zone = cleanNew;
    }
    ctx.schedulePersist();
    return { ok: true, zones: ctx.state.tableZones };
  };

  const deleteTableZone = (
    name: string,
    moveToZone?: string
  ): { ok: true; zones: string[] } | { ok: false; error: string } => {
    const clean = name.trim();
    if (ctx.state.tableZones.length <= 1) {
      return { ok: false, error: 'At least one table section must remain.' };
    }
    const remaining = ctx.state.tableZones.filter((z) => z !== clean);
    if (remaining.length === ctx.state.tableZones.length) {
      return { ok: false, error: 'Section not found.' };
    }
    const fallback = moveToZone && remaining.includes(moveToZone) ? moveToZone : remaining[0];
    ctx.state.tableZones = remaining;
    for (const t of ctx.state.tables) {
      if (t.zone === clean) t.zone = fallback;
    }
    ctx.schedulePersist();
    return { ok: true, zones: ctx.state.tableZones };
  };

  const assignTablesZone = (input: {
    zone: string;
    fromNumber?: number;
    toNumber?: number;
    tableIds?: string[];
  }): { ok: true; updatedCount: number } | { ok: false; error: string } => {
    const cleanZone = input.zone?.trim();
    if (!cleanZone) return { ok: false, error: 'Target section name is required.' };
    if (!ctx.state.tableZones.includes(cleanZone)) ctx.state.tableZones.push(cleanZone);
    let updatedCount = 0;
    if (Array.isArray(input.tableIds) && input.tableIds.length > 0) {
      const idSet = new Set(input.tableIds);
      for (const t of ctx.state.tables) {
        if (idSet.has(t.id)) {
          t.zone = cleanZone;
          updatedCount += 1;
        }
      }
    } else if (typeof input.fromNumber === 'number' && typeof input.toNumber === 'number') {
      const start = Math.min(input.fromNumber, input.toNumber);
      const end = Math.max(input.fromNumber, input.toNumber);
      for (const t of ctx.state.tables) {
        if (t.number >= start && t.number <= end) {
          t.zone = cleanZone;
          updatedCount += 1;
        }
      }
    } else {
      return { ok: false, error: 'Provide a table range or table selection.' };
    }
    if (updatedCount === 0) return { ok: false, error: 'No matching tables found in that range.' };
    ctx.schedulePersist();
    return { ok: true, updatedCount };
  };

  const setTotalTables = (
    targetCount: number,
    defaultZone?: string
  ): { ok: true; total: number } | { ok: false; error: string } => {
    const target = Math.floor(Number(targetCount));
    if (Number.isNaN(target) || target < 1 || target > 500) {
      return { ok: false, error: 'Total tables must be between 1 and 500.' };
    }
    const zoneFallback = defaultZone?.trim() || ctx.state.tableZones[0] || 'Main Hall';
    if (!ctx.state.tableZones.includes(zoneFallback)) ctx.state.tableZones.push(zoneFallback);

    const currentCount = ctx.state.tables.length;
    if (target > currentCount) {
      const existingNums = new Set(ctx.state.tables.map((t) => t.number));
      let added = 0;
      let num = 1;
      while (ctx.state.tables.length < target && num <= 1000) {
        if (!existingNums.has(num)) {
          const id = `T${num}`;
          ctx.state.tables.push({
            id,
            number: num,
            label: `Table ${String(num).padStart(2, '0')}`,
            seats: num % 5 === 0 ? 6 : num % 2 === 0 ? 4 : 2,
            zone: zoneFallback,
            status: 'free',
            assignedWaiterId: null,
            guestCount: 0,
            guestGroupLabel: 'Available',
            seatedAt: null,
            vacatedAt: Date.now(),
            qrActive: true,
            currentSessionId: `sess-t${num}-1`,
            tablePin: generateTablePin(),
            guestSessionNonce: crypto.randomBytes(6).toString('hex'),
            guestAccessEpoch: 1,
            guestAccessLocked: false,
            guestCheckInRequest: null,
            approvedCheckInRequestId: null,
            waiterCall: { active: false, reason: '', requestedAt: null, arrived: false, arrivedAt: null },
            rewards: { points: 0, nextRewardAt: 500, rewardName: 'Free Choco Lava Cake', redeemedCount: 0 },
          });
          existingNums.add(num);
          added += 1;
        }
        num += 1;
      }
      if (added > 0) ctx.state.tables.sort((a, b) => a.number - b.number);
    } else if (target < currentCount) {
      const sortedDesc = [...ctx.state.tables].sort((a, b) => b.number - a.number);
      const toRemove = new Set<string>();
      let remaining = currentCount;
      for (const t of sortedDesc) {
        if (remaining <= target) break;
        const hasOrders = ctx.state.orders.some(
          (o) => o.tableId === t.id && o.sessionId === t.currentSessionId && o.status !== 'rejected'
        );
        if (t.status === 'free' && !hasOrders) {
          toRemove.add(t.id);
          remaining -= 1;
        }
      }
      if (toRemove.size > 0) ctx.state.tables = ctx.state.tables.filter((t) => !toRemove.has(t.id));
    }

    ctx.schedulePersist();
    return { ok: true, total: ctx.state.tables.length };
  };

  const transferOrMergeTable = (input: {
    fromTableId: string;
    toTableId: string;
    mode: 'move' | 'merge';
  }): { ok: true; movedOrders: number } | { ok: false; error: string } => {
    if (input.fromTableId === input.toTableId) {
      return { ok: false, error: 'Source and target table cannot be the same.' };
    }
    const fromTable = ctx.state.tables.find((t) => t.id === input.fromTableId);
    const toTable = ctx.state.tables.find((t) => t.id === input.toTableId);
    if (!fromTable || !toTable) return { ok: false, error: 'Source or target table not found.' };
    if (fromTable.status === 'free') return { ok: false, error: `${fromTable.label} is already free.` };
    if (input.mode === 'move' && toTable.status !== 'free') {
      return { ok: false, error: `${toTable.label} is occupied. Use "Merge" to combine bills.` };
    }

    const activeOrders = ctx.state.orders.filter(
      (o) => o.tableId === fromTable.id && o.sessionId === fromTable.currentSessionId && o.status !== 'rejected'
    );

    if (toTable.status === 'free') {
      toTable.status = fromTable.status === 'waiting_order' ? 'waiting_order' : 'occupied';
      toTable.seatedAt = fromTable.seatedAt || Date.now();
      toTable.vacatedAt = null;
      toTable.guestCount = Math.max(1, fromTable.guestCount || 2);
      toTable.guestGroupLabel = fromTable.guestGroupLabel || 'Transferred Party';
      toTable.assignedWaiterId = toTable.assignedWaiterId || fromTable.assignedWaiterId;
    } else {
      toTable.guestCount = (toTable.guestCount || 0) + (fromTable.guestCount || 0);
      if (fromTable.guestGroupLabel && !toTable.guestGroupLabel.includes(fromTable.guestGroupLabel)) {
        toTable.guestGroupLabel = `${toTable.guestGroupLabel} + ${fromTable.guestGroupLabel}`.slice(0, 60);
      }
      if (fromTable.status === 'waiting_order') toTable.status = 'waiting_order';
    }

    for (const ord of activeOrders) {
      ord.tableId = toTable.id;
      ord.tableLabel = toTable.label;
      ord.sessionId = toTable.currentSessionId;
    }

    fromTable.status = 'free';
    fromTable.seatedAt = null;
    fromTable.vacatedAt = Date.now();
    fromTable.guestCount = 0;
    fromTable.guestGroupLabel = 'Available';
    fromTable.waiterCall = { active: false, reason: '', requestedAt: null, arrived: false, arrivedAt: null };
    fromTable.currentSessionId = `sess-${fromTable.id.toLowerCase()}-${Date.now().toString(36)}`;
    fromTable.tablePin = generateTablePin();
    fromTable.guestSessionNonce = crypto.randomBytes(6).toString('hex');
    fromTable.guestAccessEpoch = (fromTable.guestAccessEpoch || 1) + 1;
    fromTable.guestAccessLocked = false;
    fromTable.guestCheckInRequest = null;
    fromTable.approvedCheckInRequestId = null;

    ctx.schedulePersist();
    return { ok: true, movedOrders: activeOrders.length };
  };

  const createDirectOrder = (input: {
    orderType: 'takeaway' | 'delivery';
    items: { menuItemId?: string; dealId?: string; size?: PortionSize; qty: number; notes?: string }[];
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    deliveryFee?: number;
    riderId?: string | null;
    staffId: string;
  }): { ok: true; order: Order } | { ok: false; error: string } => {
    if (!Array.isArray(input.items) || input.items.length === 0) {
      return { ok: false, error: 'Add at least one menu dish or deal.' };
    }
    const orderType: OrderType = input.orderType === 'delivery' ? 'delivery' : 'takeaway';
    const cleanName =
      String(input.customerName || '').trim() ||
      (orderType === 'delivery' ? 'Delivery Customer' : 'Walk-in Parcel');
    const cleanPhone = String(input.customerPhone || '').trim();
    const cleanAddress =
      orderType === 'delivery' ? String(input.deliveryAddress || '').trim() : undefined;
    if (orderType === 'delivery' && !cleanAddress) {
      return { ok: false, error: 'Delivery address is required for Home Delivery.' };
    }

    const built = buildOrderItemsFromCart(ctx, input.items, 30);
    if (!built.ok) return built;
    if (built.orderItems.length === 0) return { ok: false, error: 'No valid dishes in order.' };

    const tokenSeq = ctx.state.nextTokenSeq || 203;
    ctx.state.nextTokenSeq = tokenSeq + 1;
    const tokenNumber = orderType === 'delivery' ? `DL-${tokenSeq}` : `TK-${tokenSeq}`;
    const orderNumber = `#${ctx.state.nextOrderSeq}`;
    ctx.state.nextOrderSeq += 1;

    const rider = input.riderId ? (ctx.state.riders || []).find((r) => r.id === input.riderId) : undefined;
    if (rider && orderType === 'delivery') rider.status = 'on_delivery';

    const now = Date.now();
    const allPreMade = built.orderItems.every((i) => i.status === 'ready');
    const branch = ctx.getActiveBranch();
    const deliveryFee =
      orderType === 'delivery' ? Math.max(0, Math.round(Number(input.deliveryFee ?? 100))) : 0;

    const order: Order = {
      id: `ord-${tokenSeq}-${crypto.randomUUID().slice(0, 4)}`,
      orderNumber,
      orderType,
      source: 'pos',
      tokenNumber,
      tableId: orderType === 'delivery' ? 'DELIVERY' : 'TAKEAWAY',
      tableLabel: `${orderType === 'delivery' ? 'Delivery' : 'Takeaway'} #${tokenNumber} · ${cleanName}`,
      sessionId: `${orderType}-${tokenSeq}`,
      items: built.orderItems,
      status: allPreMade ? 'ready' : 'in_kitchen',
      createdAt: now,
      acceptedAt: now,
      readyAt: allPreMade ? now : null,
      pickedUpAt: null,
      completedAt: allPreMade ? now : null,
      acceptedByStaffId: input.staffId,
      subtotal: built.subtotal,
      discountTotal: built.discountTotal,
      total: Math.max(0, built.subtotal - built.discountTotal),
      customerName: cleanName,
      customerPhone: cleanPhone || undefined,
      deliveryAddress: cleanAddress,
      deliveryFee,
      deliveryStatus: orderType === 'delivery' ? 'pending' : undefined,
      riderId: rider?.id || null,
      riderName: rider?.name || null,
      branchId: branch.id,
      branchName: branch.name,
      paidAt: null,
      receiptNumber: null,
    };

    const staffMember = ctx.getStaffById(input.staffId);
    if (staffMember) staffMember.ordersHandled += 1;
    deductOrderRecipeInventory(ctx, order, `${staffMember?.name ?? 'POS'} (${tokenNumber})`, now);

    if (cleanPhone) {
      if (!Array.isArray(ctx.state.customers)) ctx.state.customers = [];
      const norm = cleanPhone.replace(/[^0-9]/g, '');
      const existingCust = ctx.state.customers.find(
        (c) => c.phone.replace(/[^0-9]/g, '') === norm && norm.length >= 6
      );
      if (!existingCust) {
        ctx.state.customers.unshift({
          id: `cust-${crypto.randomUUID().slice(0, 6)}`,
          name: cleanName,
          phone: cleanPhone,
          address: cleanAddress,
          visitCount: 0,
          totalSpent: 0,
          loyaltyPoints: 0,
          createdAt: now,
        });
      } else if (cleanAddress && !existingCust.address) {
        existingCust.address = cleanAddress;
      }
    }

    ctx.state.orders.unshift(order);
    ctx.schedulePersist();
    return { ok: true, order };
  };

  const updateOrderDelivery = (
    orderId: string,
    patch: { deliveryStatus?: DeliveryStatus; riderId?: string | null; deliveryFee?: number }
  ): { ok: true; order: Order } | { ok: false; error: string } => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    if (patch.riderId !== undefined) {
      if (order.riderId && order.riderId !== patch.riderId) {
        const oldRider = (ctx.state.riders || []).find((r) => r.id === order.riderId);
        if (oldRider && oldRider.status === 'on_delivery') oldRider.status = 'available';
      }
      if (!patch.riderId) {
        order.riderId = null;
        order.riderName = null;
      } else {
        const newRider = (ctx.state.riders || []).find((r) => r.id === patch.riderId);
        if (!newRider) return { ok: false, error: 'Rider not found.' };
        order.riderId = newRider.id;
        order.riderName = newRider.name;
        if (order.deliveryStatus !== 'delivered') newRider.status = 'on_delivery';
      }
    }
    if (patch.deliveryStatus) {
      const prev = order.deliveryStatus;
      order.deliveryStatus = patch.deliveryStatus;
      const assigned = order.riderId
        ? (ctx.state.riders || []).find((r) => r.id === order.riderId)
        : undefined;
      if (patch.deliveryStatus === 'out_for_delivery' && assigned) {
        assigned.status = 'on_delivery';
      } else if (patch.deliveryStatus === 'delivered') {
        if (order.status !== 'served') {
          order.status = 'served';
          order.completedAt = order.completedAt || Date.now();
          for (const it of order.items) it.status = 'served';
        }
        if (assigned) {
          assigned.status = 'available';
          if (prev !== 'delivered') assigned.deliveriesCompleted += 1;
        }
      }
    }
    if (typeof patch.deliveryFee === 'number' && Number.isFinite(patch.deliveryFee) && patch.deliveryFee >= 0) {
      order.deliveryFee = Math.round(patch.deliveryFee);
    }
    ctx.schedulePersist();
    return { ok: true, order };
  };

  const upsertRider = (input: {
    id?: string;
    name: string;
    phone: string;
    vehicleNumber: string;
    status?: DeliveryRider['status'];
  }): { ok: true; rider: DeliveryRider } | { ok: false; error: string } => {
    if (!Array.isArray(ctx.state.riders)) ctx.state.riders = [];
    const name = String(input.name || '').trim();
    if (!name) return { ok: false, error: 'Rider name is required.' };
    if (input.id) {
      const existing = ctx.state.riders.find((r) => r.id === input.id);
      if (!existing) return { ok: false, error: 'Rider not found.' };
      existing.name = name;
      existing.phone = String(input.phone || existing.phone).trim();
      existing.vehicleNumber = String(input.vehicleNumber || existing.vehicleNumber).trim().toUpperCase();
      if (input.status) existing.status = input.status;
      ctx.schedulePersist();
      return { ok: true, rider: existing };
    }
    const created: DeliveryRider = {
      id: `rid-${crypto.randomUUID().slice(0, 6)}`,
      name,
      phone: String(input.phone || '').trim() || '+92 300 0000000',
      vehicleNumber: String(input.vehicleNumber || '').trim().toUpperCase() || 'LHR-NEW',
      status: input.status || 'available',
      deliveriesCompleted: 0,
    };
    ctx.state.riders.unshift(created);
    ctx.schedulePersist();
    return { ok: true, rider: created };
  };

  const sendGuestMessage = (input: {
    tableId: string;
    orderId?: string | null;
    message: string;
    staffId: string;
  }): { ok: true; guestMessage: GuestMessage } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    const cleanText = String(input.message || '').trim().slice(0, 280);
    if (!cleanText) return { ok: false, error: 'Message cannot be empty.' };
    const staff = ctx.getStaffById(input.staffId);
    if (!staff) return { ok: false, error: 'Staff member not found.' };
    const linkedOrder = input.orderId
      ? ctx.state.orders.find((o) => o.id === input.orderId && o.tableId === table.id)
      : undefined;

    if (!Array.isArray(ctx.state.guestMessages)) ctx.state.guestMessages = [];
    const msg: GuestMessage = {
      id: `gmsg-${crypto.randomUUID().slice(0, 8)}`,
      tableId: table.id,
      tableLabel: table.label,
      sessionId: table.currentSessionId,
      orderId: linkedOrder?.id || null,
      orderNumber: linkedOrder?.orderNumber || null,
      senderStaffId: staff.id,
      senderName: staff.name,
      senderRole: staff.role,
      message: cleanText,
      createdAt: Date.now(),
      readByGuest: false,
      readAt: null,
    };
    ctx.state.guestMessages.unshift(msg);
    if (ctx.state.guestMessages.length > 250) {
      ctx.state.guestMessages = ctx.state.guestMessages.slice(0, 250);
    }
    ctx.schedulePersist();
    return { ok: true, guestMessage: msg };
  };

  const markGuestMessagesRead = (tableId: string): boolean => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    if (!Array.isArray(ctx.state.guestMessages)) return true;
    const now = Date.now();
    let changed = false;
    for (const m of ctx.state.guestMessages) {
      if (m.tableId === table.id && m.sessionId === table.currentSessionId && !m.readByGuest) {
        m.readByGuest = true;
        m.readAt = now;
        changed = true;
      }
    }
    if (changed) ctx.schedulePersist();
    return true;
  };

  const unlockGuestWithPin = (
    tableId: string,
    pin: string
  ):
    | { ok: true; table: TableState; sessionId: string; accessNonce: string }
    | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    if (table.guestAccessLocked) {
      return {
        ok: false,
        error: 'QR access on this table is locked by staff. Ask your waiter to unlock it.',
      };
    }
    const cleanPin = String(pin || '').trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      return { ok: false, error: 'Enter the 4-digit Table Code shown by your waiter.' };
    }
    if (cleanPin !== String(table.tablePin || '')) {
      return {
        ok: false,
        error: 'Incorrect 4-digit Table Code. Check with your waiter at the restaurant.',
      };
    }
    if (table.status === 'free') {
      table.status = 'occupied';
      table.seatedAt = Date.now();
      table.vacatedAt = null;
      table.guestCount = Math.max(1, table.guestCount || 2);
      table.guestGroupLabel =
        table.guestGroupLabel === 'Available' ? 'Walk-in Guests' : table.guestGroupLabel;
    }
    table.guestSessionNonce = table.guestSessionNonce || crypto.randomBytes(6).toString('hex');
    table.guestCheckInRequest = null;
    table.approvedCheckInRequestId = null;
    ctx.schedulePersist();
    return {
      ok: true,
      table,
      sessionId: table.currentSessionId,
      accessNonce: table.guestSessionNonce,
    };
  };

  const requestGuestCheckIn = (
    tableId: string,
    guestCount?: number
  ): { ok: true; requestId: string } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    if (table.guestAccessLocked) {
      return { ok: false, error: 'QR ordering on this table is currently locked by staff.' };
    }
    const requestId = crypto.randomBytes(12).toString('hex');
    const cleanGuests =
      typeof guestCount === 'number' && Number.isFinite(guestCount) && guestCount > 0
        ? Math.min(20, Math.round(guestCount))
        : undefined;
    table.guestCheckInRequest = {
      requestId,
      guestCount: cleanGuests,
      requestedAt: Date.now(),
      status: 'pending',
    };
    table.approvedCheckInRequestId = null;
    ctx.schedulePersist();
    return { ok: true, requestId };
  };

  const decideGuestCheckIn = (
    tableId: string,
    approve: boolean
  ): { ok: true; approved: boolean } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    if (approve) {
      if (table.status === 'free') {
        table.status = 'occupied';
        table.seatedAt = Date.now();
        table.vacatedAt = null;
        table.guestCount = table.guestCheckInRequest?.guestCount || Math.max(1, table.guestCount || 2);
        table.guestGroupLabel =
          table.guestGroupLabel === 'Available' ? 'Walk-in Guests' : table.guestGroupLabel;
      }
      table.guestAccessLocked = false;
      table.guestSessionNonce = table.guestSessionNonce || crypto.randomBytes(6).toString('hex');
      if (table.guestCheckInRequest?.requestId) {
        table.approvedCheckInRequestId = table.guestCheckInRequest.requestId;
        table.guestCheckInRequest = {
          ...table.guestCheckInRequest,
          status: 'approved',
        };
      } else {
        table.guestCheckInRequest = null;
        table.approvedCheckInRequestId = null;
      }
    } else {
      table.approvedCheckInRequestId = null;
      table.guestCheckInRequest = {
        requestedAt: table.guestCheckInRequest?.requestedAt || Date.now(),
        guestCount: table.guestCheckInRequest?.guestCount,
        status: 'declined',
      };
    }
    ctx.schedulePersist();
    return { ok: true, approved: approve };
  };

  const claimApprovedGuestCheckIn = (
    tableId: string,
    requestId: string
  ):
    | { ok: true; table: TableState; sessionId: string; accessNonce: string }
    | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    if (table.status === 'free' || table.guestAccessLocked) {
      return { ok: false, error: 'Table session is not active.' };
    }
    if (!requestId || !table.approvedCheckInRequestId || table.approvedCheckInRequestId !== requestId) {
      return { ok: false, error: 'Activation request was not approved or was already claimed.' };
    }
    table.guestSessionNonce = table.guestSessionNonce || crypto.randomBytes(6).toString('hex');
    table.approvedCheckInRequestId = null;
    table.guestCheckInRequest = null;
    ctx.schedulePersist();
    return {
      ok: true,
      table,
      sessionId: table.currentSessionId,
      accessNonce: table.guestSessionNonce,
    };
  };

  const rotateTableAccess = (
    tableId: string,
    options?: { lockOnly?: boolean; unlock?: boolean }
  ): { ok: true; tablePin: string; locked: boolean } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    if (options?.unlock) {
      table.guestAccessLocked = false;
      if (table.status === 'free') {
        table.status = 'occupied';
        table.seatedAt = Date.now();
        table.vacatedAt = null;
        table.guestCount = Math.max(1, table.guestCount || 2);
        table.guestGroupLabel = 'Walk-in Guests';
      }
    } else {
      table.tablePin = generateTablePin();
      table.guestSessionNonce = crypto.randomBytes(6).toString('hex');
      table.guestAccessEpoch = (table.guestAccessEpoch || 1) + 1;
      table.guestAccessLocked = Boolean(options?.lockOnly);
      table.guestCheckInRequest = null;
      table.approvedCheckInRequestId = null;
    }
    ctx.schedulePersist();
    return {
      ok: true,
      tablePin: table.tablePin || '0000',
      locked: Boolean(table.guestAccessLocked),
    };
  };

  const setRequireTableSessionLock = (enabled: boolean): boolean => {
    ctx.state.settings.requireTableSessionLock = Boolean(enabled);
    ctx.schedulePersist();
    return Boolean(ctx.state.settings.requireTableSessionLock);
  };

  const verifyGuestTableSession = (
    tableId: string,
    sessionId: string,
    accessNonce: string
  ): boolean => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    if (table.status === 'free' || table.guestAccessLocked) return false;
    return (
      table.currentSessionId === sessionId &&
      Boolean(table.guestSessionNonce) &&
      table.guestSessionNonce === accessNonce
    );
  };

  return {
    setKdsTargetMinutes,
    placeGuestOrder,
    acceptOrder,
    rejectOrder,
    advanceOrderItemStatus,
    assignOrderItemChef,
    bumpOrderTicket,
    markOrderPickedUpByWaiter,
    callWaiter,
    markWaiterArrived,
    confirmWaiterArrival,
    claimTablesForWaiter,
    updateTable,
    addTable,
    addTableZone,
    renameTableZone,
    deleteTableZone,
    assignTablesZone,
    setTotalTables,
    transferOrMergeTable,
    createDirectOrder,
    updateOrderDelivery,
    upsertRider,
    sendGuestMessage,
    markGuestMessagesRead,
    unlockGuestWithPin,
    requestGuestCheckIn,
    decideGuestCheckIn,
    claimApprovedGuestCheckIn,
    rotateTableAccess,
    setRequireTableSessionLock,
    verifyGuestTableSession,
  };
}
