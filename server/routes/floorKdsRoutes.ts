import { Express } from 'express';
import { store } from '../store';
import { AuthedRequest, BroadcastFn, requireStaffPermission } from '../middleware/auth';

export function registerFloorKdsMenuRoutes(app: Express, broadcastState: BroadcastFn) {
  // Orders Accept / Reject
  app.post('/api/orders/:id/accept', requireStaffPermission('orders:accept'), (req: AuthedRequest, res) => {
    const result = store.acceptOrder(req.params.id, req.staffId!);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('order:accepted', { orderId: result.order.id, tableId: result.order.tableId });
    res.json({ order: result.order, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/orders/:id/reject', requireStaffPermission('orders:accept'), (req: AuthedRequest, res) => {
    const ok = store.rejectOrder(req.params.id);
    if (!ok) {
      res.status(400).json({ error: 'Cannot reject this order.' });
      return;
    }
    broadcastState('order:rejected', { orderId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/orders/:id/waiter-pickup', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canServe =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'floor:manage') ||
      store.hasPermission(req.staffId!, 'orders:accept') ||
      store.hasPermission(req.staffId!, 'kds:bump');
    if (!canServe) {
      res.status(403).json({ error: 'Role cannot mark ready orders picked up / served.' });
      return;
    }
    const isAdminOrManager =
      store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    const actingWaiterId =
      isAdminOrManager &&
      typeof req.body?.waiterId === 'string' &&
      store.getStaffById(req.body.waiterId)
        ? req.body.waiterId
        : req.staffId!;

    const result = store.markOrderPickedUpByWaiter(req.params.id, actingWaiterId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    broadcastState('order:picked_up', {
      orderId: result.order.id,
      tableId: result.order.tableId,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      fullyServed: result.fullyServed,
    });
    res.json({
      ok: true,
      order: result.order,
      servedCount: result.servedCount,
      fullyServed: result.fullyServed,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      employeeCode: result.employeeCode,
      tableLabel: result.tableLabel,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  // Kitchen Display System (KDS)
  app.post('/api/kds/orders/:id/bump', requireStaffPermission('kds:bump'), (req: AuthedRequest, res) => {
    const station = typeof req.body?.station === 'string' ? req.body.station : undefined;
    const filterChefId =
      typeof req.body?.filterChefId === 'string' && req.body.filterChefId.trim()
        ? req.body.filterChefId.trim()
        : undefined;
    const isAdminOrManager =
      store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    const actingChefId =
      isAdminOrManager && typeof req.body?.chefId === 'string' && store.getStaffById(req.body.chefId)
        ? req.body.chefId
        : req.staffId!;
    const ok = store.bumpOrderTicket(req.params.id, station, actingChefId, filterChefId);
    if (!ok) {
      res.status(400).json({ error: 'Ticket or matching chef/station items not found.' });
      return;
    }
    broadcastState('kds:bumped', { orderId: req.params.id, station, filterChefId });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post(
    '/api/kds/orders/:orderId/items/:itemId',
    requireStaffPermission('kds:bump'),
    (req: AuthedRequest, res) => {
      const status = req.body?.status;
      if (!['queued', 'preparing', 'ready', 'served'].includes(status)) {
        res.status(400).json({ error: 'Invalid item status.' });
        return;
      }
      const isAdminOrManager =
        store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
      const actingChefId =
        isAdminOrManager && typeof req.body?.chefId === 'string' && store.getStaffById(req.body.chefId)
          ? req.body.chefId
          : req.staffId!;
      const ok = store.advanceOrderItemStatus(
        req.params.orderId,
        req.params.itemId,
        status,
        actingChefId
      );
      if (!ok) {
        res.status(404).json({ error: 'Order item not found.' });
        return;
      }
      broadcastState('kds:item_updated', { orderId: req.params.orderId, itemId: req.params.itemId });
      res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
    }
  );

  app.post(
    '/api/kds/orders/:orderId/items/:itemId/assign-chef',
    requireStaffPermission('menu:edit'),
    (req: AuthedRequest, res) => {
      const chefId = typeof req.body?.chefId === 'string' ? req.body.chefId.trim() : '';
      if (!chefId) {
        res.status(400).json({ error: 'Chef ID is required.' });
        return;
      }
      const ok = store.assignOrderItemChef(req.params.orderId, req.params.itemId, chefId);
      if (!ok) {
        res.status(400).json({ error: 'Order item or valid chef not found.' });
        return;
      }
      broadcastState('kds:item_chef_assigned', {
        orderId: req.params.orderId,
        itemId: req.params.itemId,
        chefId,
      });
      res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
    }
  );

  app.post('/api/settings/kds-timer', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const minutes = Number(req.body?.kdsTargetMinutes);
    if (Number.isNaN(minutes) || minutes < 1) {
      res.status(400).json({ error: 'Valid target minutes (2–120) required.' });
      return;
    }
    const saved = store.setKdsTargetMinutes(minutes);
    broadcastState('settings:kds_timer_updated', { kdsTargetMinutes: saved });
    res.json({ kdsTargetMinutes: saved, state: store.getScopedStateForStaff(req.staffId!) });
  });

  // Floor & Tables
  app.post('/api/tables/:id/arrived', requireStaffPermission('floor:manage'), (req: AuthedRequest, res) => {
    const isAdminOrManager =
      store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    const actingWaiterId =
      isAdminOrManager &&
      typeof req.body?.waiterId === 'string' &&
      store.getStaffById(req.body.waiterId)
        ? req.body.waiterId
        : req.staffId!;
    const result = store.markWaiterArrived(req.params.id, actingWaiterId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    broadcastState('waiter:arrived', {
      tableId: req.params.id,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      employeeCode: result.employeeCode,
    });
    res.json({
      ok: true,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      employeeCode: result.employeeCode,
      tableLabel: result.tableLabel,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/waiter/scan-table', requireStaffPermission('floor:manage'), (req: AuthedRequest, res) => {
    const isAdminOrManager =
      store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    const waiterId =
      isAdminOrManager &&
      typeof req.body?.waiterId === 'string' &&
      store.getStaffById(req.body.waiterId)
        ? req.body.waiterId
        : req.staffId!;
    const tableIds: string[] = Array.isArray(req.body?.tableIds)
      ? req.body.tableIds.map(String)
      : req.body?.tableId
      ? [String(req.body.tableId)]
      : [];
    const result = store.claimTablesForWaiter(waiterId, tableIds);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('waiter:tables_claimed', { waiterId, count: result.count });
    res.json({ count: result.count, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.patch('/api/tables/:id', requireStaffPermission('floor:manage'), (req: AuthedRequest, res) => {
    const ok = store.updateTable(req.params.id, req.body || {});
    if (!ok) {
      res.status(404).json({ error: 'Table not found.' });
      return;
    }
    broadcastState('table:updated', { tableId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post(
    '/api/tables/:id/checkin-decision',
    requireStaffPermission('floor:manage'),
    (req: AuthedRequest, res) => {
      const approve = Boolean(req.body?.approve);
      const result = store.decideGuestCheckIn(req.params.id, approve);
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      broadcastState('table:checkin_decided', { tableId: req.params.id, approve });
      res.json({
        ok: true,
        approved: result.approved,
        state: store.getScopedStateForStaff(req.staffId!),
      });
    }
  );

  app.post(
    '/api/tables/:id/rotate-lock',
    requireStaffPermission('floor:manage'),
    (req: AuthedRequest, res) => {
      const lockOnly = Boolean(req.body?.lockOnly);
      const unlock = Boolean(req.body?.unlock);
      const result = store.rotateTableAccess(req.params.id, { lockOnly, unlock });
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      broadcastState('table:lock_updated', { tableId: req.params.id, locked: result.locked });
      res.json({
        ok: true,
        tablePin: result.tablePin,
        locked: result.locked,
        state: store.getScopedStateForStaff(req.staffId!),
      });
    }
  );

  app.post(
    '/api/settings/table-lock',
    requireStaffPermission('menu:edit'),
    (req: AuthedRequest, res) => {
      const enabled = store.setRequireTableSessionLock(Boolean(req.body?.enabled));
      broadcastState('settings:table_lock_updated', { enabled });
      res.json({
        ok: true,
        requireTableSessionLock: enabled,
        state: store.getScopedStateForStaff(req.staffId!),
      });
    }
  );

  app.post('/api/tables/:id/message', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canMsg =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'orders:accept') ||
      store.hasPermission(req.staffId!, 'floor:manage') ||
      store.hasPermission(req.staffId!, 'floor:view') ||
      store.hasPermission(req.staffId!, 'kds:bump');
    if (!canMsg) {
      res.status(403).json({ error: 'Role is not allowed to message guests.' });
      return;
    }
    const { message, orderId } = req.body || {};
    const result = store.sendGuestMessage({
      tableId: req.params.id,
      orderId: typeof orderId === 'string' ? orderId : null,
      message: String(message || ''),
      staffId: req.staffId!,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('guest:message', {
      tableId: req.params.id,
      guestMessageId: result.guestMessage.id,
    });
    res.json({
      ok: true,
      guestMessage: result.guestMessage,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/tables/transfer', requireStaffPermission('floor:manage'), (req: AuthedRequest, res) => {
    const { fromTableId, toTableId, mode } = req.body || {};
    const result = store.transferOrMergeTable({
      fromTableId: String(fromTableId || ''),
      toTableId: String(toTableId || ''),
      mode: mode === 'merge' ? 'merge' : 'move',
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('table:transferred', { fromTableId, toTableId, mode });
    res.json({ ok: true, movedOrders: result.movedOrders, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/tables', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const seats = Number(req.body?.seats || 4);
    const zone =
      typeof req.body?.zone === 'string' && req.body.zone.trim()
        ? req.body.zone.trim()
        : store.getPublicState().tableZones[0] || 'Main Hall';
    const table = store.addTable({ seats, zone });
    broadcastState('table:created', { tableId: table.id });
    res.json({ table, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/table-zones', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const name = String(req.body?.name || '');
    const result = store.addTableZone(name);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('table_zones:updated', {});
    res.json({ zones: result.zones, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.patch('/api/table-zones', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const oldName = String(req.body?.oldName || '');
    const newName = String(req.body?.newName || '');
    const result = store.renameTableZone(oldName, newName);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('table_zones:updated', {});
    res.json({ zones: result.zones, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.delete('/api/table-zones', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const name = String(req.body?.name || '');
    const moveToZone = typeof req.body?.moveToZone === 'string' ? req.body.moveToZone : undefined;
    const result = store.deleteTableZone(name, moveToZone);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('table_zones:updated', {});
    res.json({ zones: result.zones, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/tables/assign-zone', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const { zone, fromNumber, toNumber, tableIds } = req.body || {};
    const result = store.assignTablesZone({
      zone: String(zone || ''),
      fromNumber: typeof fromNumber === 'number' ? fromNumber : Number(fromNumber),
      toNumber: typeof toNumber === 'number' ? toNumber : Number(toNumber),
      tableIds: Array.isArray(tableIds) ? tableIds.map(String) : undefined,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('tables:zone_assigned', { updatedCount: result.updatedCount });
    res.json({ updatedCount: result.updatedCount, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/tables/set-count', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const targetCount = Number(req.body?.targetCount);
    const defaultZone = typeof req.body?.defaultZone === 'string' ? req.body.defaultZone : undefined;
    const result = store.setTotalTables(targetCount, defaultZone);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('tables:count_updated', { total: result.total });
    res.json({ total: result.total, state: store.getScopedStateForStaff(req.staffId!) });
  });

  // Menu & Deals
  app.post('/api/menu', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const item = store.upsertMenuItem(req.body || {});
    broadcastState('menu:updated', { menuItemId: item.id });
    res.json({ item, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/deals', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const deal = store.upsertDeal(req.body || {});
    broadcastState('deal:updated', { dealId: deal.id });
    res.json({ deal, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.delete('/api/deals/:id', requireStaffPermission('menu:edit'), (req: AuthedRequest, res) => {
    const ok = store.deleteDeal(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Deal not found.' });
      return;
    }
    broadcastState('deal:deleted', { dealId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  // Takeaway (Parcel) & Home Delivery + Riders
  app.post('/api/orders/direct', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canOrder =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'orders:accept') ||
      store.hasPermission(req.staffId!, 'floor:manage') ||
      store.hasPermission(req.staffId!, 'billing:pay');
    if (!canOrder) {
      res.status(403).json({ error: 'Role cannot create Takeaway / Delivery orders.' });
      return;
    }
    const { orderType, items, customerName, customerPhone, deliveryAddress, deliveryFee, riderId } =
      req.body || {};
    const result = store.createDirectOrder({
      orderType: orderType === 'delivery' ? 'delivery' : 'takeaway',
      items: Array.isArray(items) ? items : [],
      customerName: typeof customerName === 'string' ? customerName : undefined,
      customerPhone: typeof customerPhone === 'string' ? customerPhone : undefined,
      deliveryAddress: typeof deliveryAddress === 'string' ? deliveryAddress : undefined,
      deliveryFee: deliveryFee !== undefined ? Number(deliveryFee) : undefined,
      riderId: typeof riderId === 'string' ? riderId : null,
      staffId: req.staffId!,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('order:direct_created', { orderId: result.order.id, tokenNumber: result.order.tokenNumber });
    res.json({ ok: true, order: result.order, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.patch('/api/orders/:id/delivery', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canManage =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'floor:manage') ||
      store.hasPermission(req.staffId!, 'orders:accept') ||
      store.hasPermission(req.staffId!, 'billing:pay');
    if (!canManage) {
      res.status(403).json({ error: 'Role cannot update delivery rider or status.' });
      return;
    }
    const { deliveryStatus, riderId, deliveryFee } = req.body || {};
    const result = store.updateOrderDelivery(req.params.id, {
      deliveryStatus: ['pending', 'out_for_delivery', 'delivered'].includes(deliveryStatus)
        ? deliveryStatus
        : undefined,
      riderId: riderId !== undefined ? (riderId ? String(riderId) : null) : undefined,
      deliveryFee: deliveryFee !== undefined ? Number(deliveryFee) : undefined,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('order:delivery_updated', { orderId: result.order.id });
    res.json({ ok: true, order: result.order, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/riders', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canManage =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'floor:manage') ||
      store.hasPermission(req.staffId!, 'menu:edit');
    if (!canManage) {
      res.status(403).json({ error: 'Role cannot manage delivery riders.' });
      return;
    }
    const result = store.upsertRider(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('riders:updated', { riderId: result.rider.id });
    res.json({ ok: true, rider: result.rider, state: store.getScopedStateForStaff(req.staffId!) });
  });
}
