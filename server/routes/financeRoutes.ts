import { Express } from 'express';
import { store } from '../store';
import { AuthedRequest, BroadcastFn, requireStaffPermission } from '../middleware/auth';

export function registerFinanceCrmRoutes(app: Express, broadcastState: BroadcastFn) {
  // Reservations & Waitlist
  app.post('/api/reservations', requireStaffPermission('reservations:manage'), (req: AuthedRequest, res) => {
    const { guestName, phone, partySize, timeSlot, tableId, status, notes } = req.body || {};
    if (typeof guestName !== 'string' || !guestName.trim()) {
      res.status(400).json({ error: 'Guest name is required.' });
      return;
    }
    const reservation = store.createReservation({
      guestName,
      phone: String(phone || ''),
      partySize: Number(partySize || 2),
      timeSlot: String(timeSlot || 'Walk-in'),
      tableId: tableId || null,
      status: status === 'confirmed' ? 'confirmed' : 'waitlist',
      notes: String(notes || ''),
    });
    broadcastState('reservation:created', { reservationId: reservation.id });
    res.json({ reservation, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.patch('/api/reservations/:id', requireStaffPermission('reservations:manage'), (req: AuthedRequest, res) => {
    const { status, tableId } = req.body || {};
    if (!['confirmed', 'waitlist', 'seated', 'completed', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const ok = store.updateReservationStatus(req.params.id, status, tableId);
    if (!ok) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }
    broadcastState('reservation:updated', { reservationId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  // Staff Billing (Table & Direct Order)
  app.post('/api/billing/staff-pay', requireStaffPermission('billing:pay'), (req: AuthedRequest, res) => {
    const {
      tableId,
      tipPct,
      customTip,
      splitWays,
      method,
      customDiscountPct,
      customerPhone,
      customerName,
      redeemPoints,
    } = req.body || {};
    if (customDiscountPct && Number(customDiscountPct) > 0) {
      if (!store.hasPermission(req.staffId!, 'billing:discount')) {
        res.status(403).json({ error: 'Current role cannot apply custom discounts.' });
        return;
      }
    }
    const result = store.payTableBill({
      tableId: String(tableId || ''),
      tipPct: Number(tipPct || 0),
      customTip: typeof customTip === 'number' ? customTip : undefined,
      splitWays: Number(splitWays || 1),
      method: ['Cash', 'Bank Transfer', 'Card', 'JazzCash'].includes(method) ? method : 'Card',
      customDiscountPct: Number(customDiscountPct || 0),
      customerPhone: typeof customerPhone === 'string' ? customerPhone : undefined,
      customerName: typeof customerName === 'string' ? customerName : undefined,
      redeemPoints: typeof redeemPoints === 'number' ? redeemPoints : Number(redeemPoints || 0),
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('payment:completed', { receiptNumber: result.payment.receiptNumber });
    res.json({ payment: result.payment, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/billing/order-pay', requireStaffPermission('billing:pay'), (req: AuthedRequest, res) => {
    const { orderId, method, tipPct, customTip, customDiscountPct, redeemPoints } = req.body || {};
    if (customDiscountPct && Number(customDiscountPct) > 0 && !store.hasPermission(req.staffId!, 'billing:discount')) {
      res.status(403).json({ error: 'Current role cannot apply custom discounts.' });
      return;
    }
    const result = store.payDirectOrder({
      orderId: String(orderId || ''),
      method: ['Cash', 'Bank Transfer', 'Card', 'JazzCash'].includes(method) ? method : 'Cash',
      tipPct: tipPct !== undefined ? Number(tipPct) : 0,
      customTip: typeof customTip === 'number' ? customTip : undefined,
      customDiscountPct: Number(customDiscountPct || 0),
      redeemPoints: Number(redeemPoints || 0),
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('payment:completed', { receiptNumber: result.payment.receiptNumber });
    res.json({
      ok: true,
      payment: result.payment,
      order: result.order,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  // Daily Expenses (Rozana Kharchay)
  app.post('/api/expenses', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canExpense =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'billing:pay') ||
      store.hasPermission(req.staffId!, 'analytics:view') ||
      store.hasPermission(req.staffId!, 'inventory:adjust');
    if (!canExpense) {
      res.status(403).json({ error: 'Role cannot record expenses.' });
      return;
    }
    const actor = store.getStaffById(req.staffId!)?.name || 'Staff';
    const result = store.addExpense({ ...(req.body || {}), actorName: actor });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('expenses:updated', { expenseId: result.expense.id });
    res.json({ ok: true, expense: result.expense, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.delete('/api/expenses/:id', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canDelete = store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'analytics:view');
    if (!canDelete) {
      res.status(403).json({ error: 'Role cannot delete expense entries.' });
      return;
    }
    const ok = store.deleteExpense(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Expense not found.' });
      return;
    }
    broadcastState('expenses:updated', {});
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  // Supplier Udhaar Khata
  app.post('/api/suppliers', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canSupplier =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'inventory:adjust') ||
      store.hasPermission(req.staffId!, 'billing:pay');
    if (!canSupplier) {
      res.status(403).json({ error: 'Role cannot manage supplier khata.' });
      return;
    }
    const result = store.upsertSupplier(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('suppliers:updated', { supplierId: result.supplier.id });
    res.json({ ok: true, supplier: result.supplier, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/suppliers/transaction', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canSupplier =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'inventory:adjust') ||
      store.hasPermission(req.staffId!, 'billing:pay');
    if (!canSupplier) {
      res.status(403).json({ error: 'Role cannot record supplier khata transactions.' });
      return;
    }
    const actor = store.getStaffById(req.staffId!)?.name || 'Admin';
    const result = store.recordSupplierTransaction({ ...(req.body || {}), actorName: actor });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('suppliers:updated', { supplierId: result.supplier.id });
    res.json({
      ok: true,
      supplier: result.supplier,
      transaction: result.transaction,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  // Shift Closing & Cash Drawer Audit (Z-Report)
  app.post('/api/shifts/close', requireStaffPermission('billing:pay'), (req: AuthedRequest, res) => {
    const actor = store.getStaffById(req.staffId!)?.name || 'Cashier';
    const result = store.closeShiftAudit({
      openingCash: req.body?.openingCash !== undefined ? Number(req.body.openingCash) : undefined,
      actualCountedCash: Number(req.body?.actualCountedCash ?? 0),
      notes: typeof req.body?.notes === 'string' ? req.body.notes : undefined,
      closedByStaffName: actor,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('shift:closed', { reportId: result.report.id });
    res.json({ ok: true, report: result.report, state: store.getScopedStateForStaff(req.staffId!) });
  });

  // Customer CRM & Loyalty Points
  app.post('/api/customers', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canCrm =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'floor:manage') ||
      store.hasPermission(req.staffId!, 'billing:pay');
    if (!canCrm) {
      res.status(403).json({ error: 'Role cannot manage customer CRM.' });
      return;
    }
    const result = store.upsertCustomer(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('customers:updated', { customerId: result.customer.id });
    res.json({ ok: true, customer: result.customer, state: store.getScopedStateForStaff(req.staffId!) });
  });

  // Tax (GST / Service Charge) & Multi-Branch Settings
  app.patch('/api/settings/tax-branch', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canSettings =
      store.isPrimaryOwner(req.staffId!) ||
      store.hasPermission(req.staffId!, 'menu:edit') ||
      store.hasPermission(req.staffId!, 'analytics:view');
    if (!canSettings) {
      res.status(403).json({ error: 'Role cannot change tax or branch settings.' });
      return;
    }
    const settings = store.updateTaxAndBranchSettings(req.body || {});
    broadcastState('settings:tax_branch_updated', {});
    res.json({ ok: true, settings, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/branches', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canBranch = store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    if (!canBranch) {
      res.status(403).json({ error: 'Role cannot add or edit restaurant branches.' });
      return;
    }
    const result = store.upsertBranch(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('branches:updated', { branchId: result.branch.id });
    res.json({ ok: true, branch: result.branch, state: store.getScopedStateForStaff(req.staffId!) });
  });
}
