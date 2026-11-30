import crypto from 'crypto';
import { InventoryItem, InventoryLog, InventoryLogReason } from '../../src/types/restaurant';
import { StoreContext } from './types';

export function syncMenuAvailabilityForIngredientHelper(
  ctx: Pick<StoreContext, 'state'>,
  ingredientId: string,
  nextQty: number
) {
  if (nextQty > 0) {
    for (const dish of ctx.state.menu) {
      const usesIt = dish.recipe.some((r) => r.ingredientId === ingredientId);
      if (usesIt) {
        const allOk = dish.recipe.every((r) => {
          const ing = ctx.state.inventory.find((x) => x.id === r.ingredientId);
          return ing ? ing.quantity > 0 : true;
        });
        if (allOk) dish.available = true;
      }
    }
  } else {
    for (const dish of ctx.state.menu) {
      if (dish.recipe.some((r) => r.ingredientId === ingredientId)) {
        dish.available = false;
      }
    }
  }
}

export function createInventoryService(ctx: StoreContext) {
  const adjustInventory = (
    ingredientId: string,
    delta: number,
    reason: InventoryLog['reason'],
    actorName: string
  ): boolean => {
    const item = ctx.state.inventory.find((i) => i.id === ingredientId);
    if (!item) return false;
    const prevQty = item.quantity;
    const nextQty = Math.max(0, Number((item.quantity + delta).toFixed(2)));
    const actualDelta = Number((nextQty - prevQty).toFixed(2));
    item.quantity = nextQty;
    item.lastUpdatedAt = Date.now();
    if (actualDelta >= 0) {
      if (reason === 'Restock' || reason === 'Stock IN (Purchase)') {
        item.lastRestockedAt = Date.now();
      }
      item.totalInQty = Number(((item.totalInQty || 0) + actualDelta).toFixed(2));
      item.totalInAmount = Math.round((item.totalInAmount || 0) + actualDelta * item.unitCost);
    } else {
      const outQty = Math.abs(actualDelta);
      item.totalOutQty = Number(((item.totalOutQty || 0) + outQty).toFixed(2));
      item.totalOutAmount = Math.round((item.totalOutAmount || 0) + outQty * item.unitCost);
    }
    ctx.state.inventoryLogs.unshift({
      id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
      ingredientId: item.id,
      ingredientName: item.name,
      unit: item.unit,
      direction: actualDelta >= 0 ? 'in' : 'out',
      delta: actualDelta,
      previousQuantity: prevQty,
      newQuantity: nextQty,
      unitCost: item.unitCost,
      totalValue: Math.round(Math.abs(actualDelta) * item.unitCost),
      reason,
      actorName,
      createdAt: Date.now(),
    });
    ctx.syncMenuAvailabilityForIngredient(ingredientId, nextQty);
    ctx.schedulePersist();
    return true;
  };

  const upsertInventoryItem = (
    input: {
      id?: string;
      name: string;
      urduName?: string;
      sku?: string;
      category?: string;
      unit: string;
      quantity?: number;
      parLevel: number;
      unitCost: number;
      supplier?: string;
      notes?: string;
    },
    actorName: string
  ): { ok: true; item: InventoryItem } | { ok: false; error: string } => {
    const cleanName = String(input.name || '').trim();
    const cleanUnit = String(input.unit || '').trim().slice(0, 24);
    const cleanCategory = String(input.category || 'Dry Goods').trim() || 'Dry Goods';
    if (!cleanName) return { ok: false, error: 'Item name is required.' };
    if (!cleanUnit) {
      return { ok: false, error: 'Unit is required (e.g. kg, L, pcs, dozen, bundle).' };
    }
    const parLevel = Math.max(0, Number(Number(input.parLevel || 0).toFixed(2)));
    const unitCost = Math.max(0, Number(Number(input.unitCost || 0).toFixed(2)));
    const quantity = Math.max(0, Number(Number(input.quantity ?? 0).toFixed(2)));
    const now = Date.now();

    if (input.id) {
      const existing = ctx.state.inventory.find((i) => i.id === input.id);
      if (!existing) return { ok: false, error: 'Inventory item not found.' };
      const prevQty = existing.quantity;
      existing.name = cleanName;
      existing.urduName = input.urduName?.trim() || existing.urduName || undefined;
      existing.sku = input.sku?.trim() || existing.sku;
      existing.category = cleanCategory;
      existing.unit = cleanUnit;
      existing.parLevel = parLevel;
      existing.unitCost = unitCost;
      existing.supplier = input.supplier?.trim() || existing.supplier || 'General Market';
      existing.notes = input.notes?.trim() || undefined;
      existing.lastUpdatedAt = now;

      if (typeof input.quantity === 'number' && !Number.isNaN(input.quantity) && quantity !== prevQty) {
        const diff = Number((quantity - prevQty).toFixed(2));
        existing.quantity = quantity;
        if (diff > 0) {
          existing.totalInQty = Number(((existing.totalInQty || 0) + diff).toFixed(2));
          existing.totalInAmount = Math.round((existing.totalInAmount || 0) + diff * unitCost);
          existing.lastRestockedAt = now;
        } else {
          const absDiff = Math.abs(diff);
          existing.totalOutQty = Number(((existing.totalOutQty || 0) + absDiff).toFixed(2));
          existing.totalOutAmount = Math.round((existing.totalOutAmount || 0) + absDiff * unitCost);
        }
        ctx.state.inventoryLogs.unshift({
          id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
          ingredientId: existing.id,
          ingredientName: existing.name,
          unit: existing.unit,
          direction: diff >= 0 ? 'in' : 'out',
          delta: diff,
          previousQuantity: prevQty,
          newQuantity: quantity,
          unitCost,
          totalValue: Math.round(Math.abs(diff) * unitCost),
          reason: 'Audit Adjustment',
          note: 'Item settings / balance updated',
          actorName,
          createdAt: now,
        });
        ctx.syncMenuAvailabilityForIngredient(existing.id, quantity);
      }

      ctx.schedulePersist();
      return { ok: true, item: existing };
    }

    const prefix = cleanCategory.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'STR';
    const seq = 100 + ctx.state.inventory.length + Math.floor(Math.random() * 90);
    const created: InventoryItem = {
      id: `ing-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      urduName: input.urduName?.trim() || undefined,
      sku: input.sku?.trim() || `${prefix}-${seq}`,
      category: cleanCategory,
      quantity,
      unit: cleanUnit,
      parLevel,
      unitCost,
      supplier: input.supplier?.trim() || 'Local Market',
      notes: input.notes?.trim() || undefined,
      totalInQty: quantity,
      totalOutQty: 0,
      totalInAmount: Math.round(quantity * unitCost),
      totalOutAmount: 0,
      lastRestockedAt: now,
      lastUpdatedAt: now,
    };
    ctx.state.inventory.unshift(created);
    if (quantity > 0) {
      ctx.state.inventoryLogs.unshift({
        id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
        ingredientId: created.id,
        ingredientName: created.name,
        unit: created.unit,
        direction: 'in',
        delta: quantity,
        previousQuantity: 0,
        newQuantity: quantity,
        unitCost,
        totalValue: Math.round(quantity * unitCost),
        reason: 'Stock IN (Purchase)',
        supplierOrParty: created.supplier,
        note: 'Opening stock added',
        actorName,
        createdAt: now,
      });
    }
    ctx.schedulePersist();
    return { ok: true, item: created };
  };

  const recordInventoryTransaction = (
    input: {
      ingredientId: string;
      direction: 'in' | 'out';
      qty: number;
      unitCost?: number;
      reason?: InventoryLogReason;
      supplierOrParty?: string;
      note?: string;
    },
    actorName: string
  ): { ok: true; item: InventoryItem; alertTriggered: boolean } | { ok: false; error: string } => {
    const item = ctx.state.inventory.find((i) => i.id === input.ingredientId);
    if (!item) return { ok: false, error: 'Inventory item not found.' };
    const qty = Number(Number(input.qty || 0).toFixed(2));
    if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: 'Quantity must be greater than 0.' };
    if (input.direction === 'out' && qty > item.quantity) {
      return {
        ok: false,
        error: `Cannot Stock OUT ${qty} ${item.unit} — only ${item.quantity} ${item.unit} available in stock.`,
      };
    }

    const effectiveRate =
      typeof input.unitCost === 'number' && !Number.isNaN(input.unitCost) && input.unitCost >= 0
        ? Number(input.unitCost.toFixed(2))
        : item.unitCost;

    const prevQty = item.quantity;
    const delta = input.direction === 'in' ? qty : -qty;
    const nextQty = Math.max(0, Number((prevQty + delta).toFixed(2)));
    const amount = Math.round(qty * effectiveRate);
    const now = Date.now();

    item.quantity = nextQty;
    item.lastUpdatedAt = now;
    if (input.direction === 'in') {
      if (effectiveRate > 0) item.unitCost = effectiveRate;
      if (input.supplierOrParty?.trim()) item.supplier = input.supplierOrParty.trim();
      item.lastRestockedAt = now;
      item.totalInQty = Number(((item.totalInQty || 0) + qty).toFixed(2));
      item.totalInAmount = Math.round((item.totalInAmount || 0) + amount);
    } else {
      item.totalOutQty = Number(((item.totalOutQty || 0) + qty).toFixed(2));
      item.totalOutAmount = Math.round((item.totalOutAmount || 0) + amount);
    }

    const safeReason: InventoryLogReason =
      input.reason ||
      (input.direction === 'in' ? 'Stock IN (Purchase)' : 'Stock OUT (Kitchen Use)');

    ctx.state.inventoryLogs.unshift({
      id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
      ingredientId: item.id,
      ingredientName: item.name,
      unit: item.unit,
      direction: input.direction,
      delta,
      previousQuantity: prevQty,
      newQuantity: nextQty,
      unitCost: effectiveRate,
      totalValue: amount,
      reason: safeReason,
      supplierOrParty: input.supplierOrParty?.trim() || undefined,
      note: input.note?.trim() || undefined,
      actorName,
      createdAt: now,
    });

    ctx.syncMenuAvailabilityForIngredient(item.id, nextQty);
    ctx.schedulePersist();
    return { ok: true, item, alertTriggered: nextQty <= item.parLevel };
  };

  const deleteInventoryItem = (ingredientId: string): boolean => {
    const idx = ctx.state.inventory.findIndex((i) => i.id === ingredientId);
    if (idx === -1) return false;
    ctx.state.inventory.splice(idx, 1);
    for (const dish of ctx.state.menu) {
      if (Array.isArray(dish.recipe)) {
        dish.recipe = dish.recipe.filter((r) => r.ingredientId !== ingredientId);
      }
    }
    ctx.schedulePersist();
    return true;
  };

  return {
    adjustInventory,
    upsertInventoryItem,
    recordInventoryTransaction,
    deleteInventoryItem,
  };
}
