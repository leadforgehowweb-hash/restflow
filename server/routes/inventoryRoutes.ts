import { Express } from 'express';
import { store } from '../store';
import { AuthedRequest, BroadcastFn, requireStaffPermission } from '../middleware/auth';

export function registerInventoryRoutes(app: Express, broadcastState: BroadcastFn) {
  app.post('/api/inventory/items', requireStaffPermission('inventory:adjust'), (req: AuthedRequest, res) => {
    const actor = store.getStaffById(req.staffId!)?.name || 'Staff';
    const result = store.upsertInventoryItem(req.body || {}, actor);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('inventory:updated', { ingredientId: result.item.id });
    res.json({ ok: true, item: result.item, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.delete('/api/inventory/items/:id', requireStaffPermission('inventory:adjust'), (req: AuthedRequest, res) => {
    const ok = store.deleteInventoryItem(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }
    broadcastState('inventory:updated', { ingredientId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/inventory/transaction', requireStaffPermission('inventory:adjust'), (req: AuthedRequest, res) => {
    const { ingredientId, direction, qty, unitCost, reason, supplierOrParty, note } = req.body || {};
    if (
      typeof ingredientId !== 'string' ||
      (direction !== 'in' && direction !== 'out') ||
      typeof qty !== 'number' ||
      Number.isNaN(qty)
    ) {
      res.status(400).json({ error: 'ingredientId, direction (in/out), and numeric qty are required.' });
      return;
    }
    const actor = store.getStaffById(req.staffId!)?.name || 'Staff';
    const result = store.recordInventoryTransaction(
      { ingredientId, direction, qty, unitCost, reason, supplierOrParty, note },
      actor
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('inventory:updated', {
      ingredientId,
      alertTriggered: result.alertTriggered,
    });
    res.json({
      ok: true,
      item: result.item,
      alertTriggered: result.alertTriggered,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/inventory/adjust', requireStaffPermission('inventory:adjust'), (req: AuthedRequest, res) => {
    const { ingredientId, delta, reason } = req.body || {};
    if (typeof ingredientId !== 'string' || typeof delta !== 'number' || Number.isNaN(delta)) {
      res.status(400).json({ error: 'ingredientId and numeric delta are required.' });
      return;
    }
    const validReasons = [
      'Stock IN (Purchase)',
      'Stock OUT (Kitchen Use)',
      'Order Deduction',
      'Restock',
      'Waste / Spoilage',
      'Audit Adjustment',
    ];
    const safeReason = validReasons.includes(reason) ? reason : 'Audit Adjustment';
    const actor = store.getStaffById(req.staffId!)?.name || 'Staff';
    const ok = store.adjustInventory(ingredientId, delta, safeReason, actor);
    if (!ok) {
      res.status(404).json({ error: 'Ingredient not found.' });
      return;
    }
    broadcastState('inventory:updated', { ingredientId });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });
}
