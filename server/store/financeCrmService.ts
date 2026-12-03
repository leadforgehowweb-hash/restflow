import crypto from 'crypto';
import {
  BranchProfile,
  CustomerProfile,
  ExpenseCategory,
  ExpenseRecord,
  Order,
  PaymentMethod,
  PaymentRecord,
  Reservation,
  RestaurantSettings,
  ShiftClosingReport,
  SupplierAccount,
  SupplierTransaction,
  TicTacToeGame,
} from '../../src/types/restaurant';
import { generateTablePin } from './crypto';
import { StoreContext } from './types';

function checkTicTacToeWinner(board: ('X' | 'O' | null)[]): 'X' | 'O' | 'draw' | null {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  if (board.every((cell) => cell !== null)) return 'draw';
  return null;
}

function chooseBotMove(board: ('X' | 'O' | null)[]): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  if (empty.length === 0) return -1;
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'O';
    if (checkTicTacToeWinner(copy) === 'O') return idx;
  }
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'X';
    if (checkTicTacToeWinner(copy) === 'X') return idx;
  }
  if (board[4] === null) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

export function createFinanceCrmService(ctx: StoreContext) {
  const applyCustomerPurchaseAndLoyalty = (input: {
    customerPhone?: string;
    customerName?: string;
    deliveryAddress?: string;
    netBeforeTax: number;
    redeemPoints?: number;
  }): { loyaltyDiscount: number; customer?: CustomerProfile } => {
    const cleanPhone = String(input.customerPhone || '').trim();
    if (!cleanPhone) return { loyaltyDiscount: 0 };
    if (!Array.isArray(ctx.state.customers)) ctx.state.customers = [];
    const norm = cleanPhone.replace(/[^0-9]/g, '');
    let cust = ctx.state.customers.find(
      (c) => c.phone.replace(/[^0-9]/g, '') === norm && norm.length >= 6
    );
    if (!cust) {
      cust = {
        id: `cust-${crypto.randomUUID().slice(0, 6)}`,
        name: String(input.customerName || 'Guest Customer').trim() || 'Guest Customer',
        phone: cleanPhone,
        address: input.deliveryAddress?.trim() || undefined,
        visitCount: 0,
        totalSpent: 0,
        loyaltyPoints: 0,
        createdAt: Date.now(),
      };
      ctx.state.customers.unshift(cust);
    } else {
      if (input.customerName?.trim()) cust.name = input.customerName.trim();
      if (input.deliveryAddress?.trim()) cust.address = input.deliveryAddress.trim();
    }

    const reqRedeem = Math.max(0, Math.floor(Number(input.redeemPoints || 0)));
    const maxAllowed = Math.min(cust.loyaltyPoints, Math.floor(input.netBeforeTax * 0.5));
    const loyaltyDiscount = Math.min(reqRedeem, maxAllowed);
    if (loyaltyDiscount > 0) cust.loyaltyPoints = Math.max(0, cust.loyaltyPoints - loyaltyDiscount);

    const earnedPoints = Math.max(
      5,
      Math.floor(Math.max(0, input.netBeforeTax - loyaltyDiscount) / 100) * 5
    );
    cust.loyaltyPoints += earnedPoints;
    cust.visitCount += 1;
    cust.totalSpent += Math.max(0, input.netBeforeTax - loyaltyDiscount);
    cust.lastVisitAt = Date.now();
    return { loyaltyDiscount, customer: cust };
  };

  const payTableBill = (input: {
    tableId: string;
    tipPct: number;
    customTip?: number;
    splitWays: number;
    method: PaymentMethod;
    customDiscountPct?: number;
    customerPhone?: string;
    customerName?: string;
    redeemPoints?: number;
  }): { ok: true; payment: PaymentRecord } | { ok: false; error: string } => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: 'Table not found.' };

    const activeOrders = ctx.state.orders.filter(
      (o) => o.tableId === table.id && o.sessionId === table.currentSessionId && o.status !== 'rejected'
    );
    if (activeOrders.length === 0) {
      return { ok: false, error: 'No active orders on this table to settle.' };
    }

    const items: PaymentRecord['items'] = [];
    let subtotal = 0;
    let discountTotal = 0;

    for (const order of activeOrders) {
      subtotal += order.subtotal;
      discountTotal += order.discountTotal;
      for (const item of order.items) {
        items.push({ name: item.name, size: item.size, qty: item.qty, lineTotal: item.lineTotal });
      }
      order.status = 'served';
      order.completedAt = order.completedAt || Date.now();
      order.paidAt = Date.now();
    }

    const netBeforeExtra = Math.max(0, subtotal - discountTotal);
    const extraDisc = input.customDiscountPct
      ? Math.round((netBeforeExtra * Math.min(50, Math.max(0, input.customDiscountPct))) / 100)
      : 0;
    const netSubtotal = Math.max(0, netBeforeExtra - extraDisc);

    const { loyaltyDiscount, customer } = applyCustomerPurchaseAndLoyalty({
      customerPhone: input.customerPhone,
      customerName: input.customerName || table.guestGroupLabel,
      netBeforeTax: netSubtotal,
      redeemPoints: input.redeemPoints,
    });

    const taxableBase = Math.max(0, netSubtotal - loyaltyDiscount);
    const gstPct = Math.max(0, Math.min(25, Number(ctx.state.settings.gstPct ?? 0)));
    const serviceChargePct = Math.max(0, Math.min(25, Number(ctx.state.settings.serviceChargePct ?? 0)));
    const gstAmount = Math.round((taxableBase * gstPct) / 100);
    const serviceChargeAmount = Math.round((taxableBase * serviceChargePct) / 100);

    const tipAmount =
      typeof input.customTip === 'number' && input.customTip >= 0
        ? Math.round(input.customTip)
        : Math.round((taxableBase * Math.max(0, input.tipPct)) / 100);
    const total = taxableBase + gstAmount + serviceChargeAmount + tipAmount;

    const activeBranch = ctx.getActiveBranch();
    const receiptNo = `#${ctx.state.nextReceiptSeq}`;
    for (const o of activeOrders) o.receiptNumber = receiptNo;

    const payment: PaymentRecord = {
      id: `pay-${ctx.state.nextReceiptSeq}`,
      receiptNumber: receiptNo,
      tableId: table.id,
      tableLabel: table.label,
      sessionId: table.currentSessionId,
      items,
      subtotal: netSubtotal,
      discountTotal: discountTotal + extraDisc,
      gstPct,
      gstAmount,
      serviceChargePct,
      serviceChargeAmount,
      loyaltyDiscount,
      tipAmount,
      total,
      splitWays: Math.max(1, Math.min(8, Math.floor(input.splitWays || 1))),
      method: input.method,
      paidAt: Date.now(),
      waiterId: table.assignedWaiterId,
      emailSentTo: null,
      orderType: 'dine_in',
      customerName: customer?.name || input.customerName || table.guestGroupLabel,
      customerPhone: customer?.phone || input.customerPhone,
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      review: null,
    };

    ctx.state.nextReceiptSeq += 1;
    ctx.state.payments.unshift(payment);

    if (table.assignedWaiterId && tipAmount > 0) {
      const waiter = ctx.getStaffById(table.assignedWaiterId);
      if (waiter) waiter.tipsEarned += tipAmount;
    }

    table.rewards.points += Math.max(50, Math.round(netSubtotal / 20));
    table.status = 'free';
    table.seatedAt = null;
    table.vacatedAt = Date.now();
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

    ctx.schedulePersist();
    return { ok: true, payment };
  };

  const payDirectOrder = (input: {
    orderId: string;
    method: PaymentMethod;
    tipPct?: number;
    customTip?: number;
    customDiscountPct?: number;
    redeemPoints?: number;
  }): { ok: true; payment: PaymentRecord; order: Order } | { ok: false; error: string } => {
    const order = ctx.state.orders.find((o) => o.id === input.orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    if (order.paidAt) return { ok: false, error: 'This order is already settled.' };

    const netBeforeExtra = Math.max(0, order.subtotal - order.discountTotal);
    const extraDisc = input.customDiscountPct
      ? Math.round((netBeforeExtra * Math.min(50, Math.max(0, input.customDiscountPct))) / 100)
      : 0;
    const netSubtotal = Math.max(0, netBeforeExtra - extraDisc);

    const { loyaltyDiscount } = applyCustomerPurchaseAndLoyalty({
      customerPhone: order.customerPhone,
      customerName: order.customerName,
      deliveryAddress: order.deliveryAddress,
      netBeforeTax: netSubtotal,
      redeemPoints: input.redeemPoints,
    });

    const taxableBase = Math.max(0, netSubtotal - loyaltyDiscount);
    const gstPct = Math.max(0, Math.min(25, Number(ctx.state.settings.gstPct ?? 0)));
    const serviceChargePct = Math.max(0, Math.min(25, Number(ctx.state.settings.serviceChargePct ?? 0)));
    const gstAmount = Math.round((taxableBase * gstPct) / 100);
    const serviceChargeAmount = Math.round((taxableBase * serviceChargePct) / 100);
    const deliveryFee = order.orderType === 'delivery' ? Math.max(0, Number(order.deliveryFee || 0)) : 0;
    const tipAmount =
      typeof input.customTip === 'number' && input.customTip >= 0
        ? Math.round(input.customTip)
        : Math.round((taxableBase * Math.max(0, input.tipPct || 0)) / 100);
    const total = taxableBase + gstAmount + serviceChargeAmount + deliveryFee + tipAmount;

    const receiptNo = `#${ctx.state.nextReceiptSeq}`;
    ctx.state.nextReceiptSeq += 1;
    const now = Date.now();
    const branch = ctx.getActiveBranch();

    order.paidAt = now;
    order.receiptNumber = receiptNo;
    if (order.orderType === 'takeaway' && order.status !== 'served') {
      order.status = 'served';
      order.completedAt = order.completedAt || now;
      for (const it of order.items) it.status = 'served';
    }

    const payment: PaymentRecord = {
      id: `pay-${crypto.randomUUID().slice(0, 6)}`,
      receiptNumber: receiptNo,
      tableId: order.tableId,
      tableLabel: order.tableLabel,
      sessionId: order.sessionId,
      items: order.items.map((it) => ({
        name: it.name,
        size: it.size,
        qty: it.qty,
        lineTotal: it.lineTotal,
      })),
      subtotal: netSubtotal,
      discountTotal: order.discountTotal + extraDisc,
      gstPct,
      gstAmount,
      serviceChargePct,
      serviceChargeAmount,
      deliveryFee,
      loyaltyDiscount,
      tipAmount,
      total,
      splitWays: 1,
      method: input.method,
      paidAt: now,
      waiterId: order.acceptedByStaffId,
      emailSentTo: null,
      orderType: order.orderType || 'takeaway',
      tokenNumber: order.tokenNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      deliveryAddress: order.deliveryAddress,
      riderName: order.riderName || undefined,
      branchId: order.branchId || branch.id,
      branchName: order.branchName || branch.name,
      review: null,
    };

    ctx.state.payments.unshift(payment);
    ctx.schedulePersist();
    return { ok: true, payment, order };
  };

  const sendReceiptEmail = (paymentId: string, email: string): boolean => {
    const payment = ctx.state.payments.find((p) => p.id === paymentId);
    if (!payment || !email.includes('@')) return false;
    payment.emailSentTo = email.trim();
    ctx.schedulePersist();
    return true;
  };

  const redeemTableReward = (tableId: string): boolean => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table || table.rewards.points < table.rewards.nextRewardAt) return false;
    table.rewards.points -= table.rewards.nextRewardAt;
    table.rewards.redeemedCount += 1;
    ctx.schedulePersist();
    return true;
  };

  const createReservation = (input: {
    guestName: string;
    phone: string;
    partySize: number;
    timeSlot: string;
    tableId?: string | null;
    status?: 'confirmed' | 'waitlist';
    notes?: string;
  }): Reservation => {
    const res: Reservation = {
      id: `res-${crypto.randomUUID().slice(0, 6)}`,
      guestName: input.guestName.trim(),
      phone: input.phone.trim(),
      partySize: Math.max(1, Math.min(20, input.partySize || 2)),
      timeSlot: input.timeSlot.trim() || 'Walk-in',
      tableId: input.tableId || null,
      status: input.status || (input.tableId ? 'confirmed' : 'waitlist'),
      notes: input.notes?.trim() || '',
      createdAt: Date.now(),
    };
    ctx.state.reservations.unshift(res);
    ctx.schedulePersist();
    return res;
  };

  const updateReservationStatus = (
    resId: string,
    status: Reservation['status'],
    tableId?: string | null
  ): boolean => {
    const res = ctx.state.reservations.find((r) => r.id === resId);
    if (!res) return false;
    res.status = status;
    if (tableId !== undefined) res.tableId = tableId;
    if (status === 'seated' && res.tableId) {
      const table = ctx.state.tables.find((t) => t.id === res.tableId);
      if (table) {
        table.status = 'occupied';
        table.seatedAt = Date.now();
        table.guestCount = res.partySize;
        table.guestGroupLabel = res.guestName;
      }
    }
    ctx.schedulePersist();
    return true;
  };

  const makeGameMove = (
    roomId: string,
    index: number,
    playerSymbol: 'X' | 'O',
    mode?: 'pvp_tables' | 'vs_bot',
    tableA?: string,
    tableB?: string
  ): TicTacToeGame | null => {
    let game = ctx.state.games[roomId];
    if (!game) {
      game = {
        id: roomId,
        roomLabel:
          mode === 'vs_bot'
            ? `${tableA || 'Table 07'} vs House Bot`
            : `${tableA || 'T7'} vs ${tableB || 'T3'}`,
        tableA: tableA || 'T7',
        tableB: mode === 'vs_bot' ? 'BOT' : tableB || 'T3',
        board: Array(9).fill(null),
        turn: 'X',
        winner: null,
        mode: mode || 'pvp_tables',
        updatedAt: Date.now(),
      };
      ctx.state.games[roomId] = game;
    }
    if (game.winner || index < 0 || index > 8 || game.board[index] !== null) return game;
    if (game.turn !== playerSymbol && game.mode === 'pvp_tables') return game;

    game.board[index] = game.turn;
    game.winner = checkTicTacToeWinner(game.board);
    if (!game.winner) {
      game.turn = game.turn === 'X' ? 'O' : 'X';
      if (game.mode === 'vs_bot' && game.turn === 'O') {
        const botIdx = chooseBotMove(game.board);
        if (botIdx !== -1) {
          game.board[botIdx] = 'O';
          game.winner = checkTicTacToeWinner(game.board);
          if (!game.winner) game.turn = 'X';
        }
      }
    }
    game.updatedAt = Date.now();
    ctx.schedulePersist();
    return game;
  };

  const resetGame = (
    roomId: string,
    mode: 'pvp_tables' | 'vs_bot',
    tableA: string,
    tableB: string
  ): TicTacToeGame => {
    const game: TicTacToeGame = {
      id: roomId,
      roomLabel: mode === 'vs_bot' ? `${tableA} vs House Bot` : `${tableA} vs ${tableB}`,
      tableA,
      tableB: mode === 'vs_bot' ? 'BOT' : tableB,
      board: Array(9).fill(null),
      turn: 'X',
      winner: null,
      mode,
      updatedAt: Date.now(),
    };
    ctx.state.games[roomId] = game;
    ctx.schedulePersist();
    return game;
  };

  const addExpense = (input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    source: 'Cash Drawer' | 'Bank / JazzCash';
    note?: string;
    actorName: string;
  }): { ok: true; expense: ExpenseRecord } | { ok: false; error: string } => {
    if (!Array.isArray(ctx.state.expenses)) ctx.state.expenses = [];
    const title = String(input.title || '').trim();
    const amount = Math.round(Number(input.amount || 0));
    if (!title || !Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Valid expense title and amount > 0 are required.' };
    }
    const branch = ctx.getActiveBranch();
    const expense: ExpenseRecord = {
      id: `exp-${crypto.randomUUID().slice(0, 6)}`,
      title: title.slice(0, 120),
      category: input.category || 'Misc Petty Cash',
      amount,
      source: input.source === 'Bank / JazzCash' ? 'Bank / JazzCash' : 'Cash Drawer',
      note: input.note?.trim() ? input.note.trim().slice(0, 200) : undefined,
      actorName: input.actorName || 'Staff',
      branchId: branch.id,
      branchName: branch.name,
      createdAt: Date.now(),
    };
    ctx.state.expenses.unshift(expense);
    ctx.schedulePersist();
    return { ok: true, expense };
  };

  const deleteExpense = (expenseId: string): boolean => {
    if (!Array.isArray(ctx.state.expenses)) return false;
    const before = ctx.state.expenses.length;
    ctx.state.expenses = ctx.state.expenses.filter((e) => e.id !== expenseId);
    if (ctx.state.expenses.length === before) return false;
    ctx.schedulePersist();
    return true;
  };

  const upsertSupplier = (input: {
    id?: string;
    name: string;
    phone?: string;
    category?: string;
    openingBalance?: number;
    notes?: string;
  }): { ok: true; supplier: SupplierAccount } | { ok: false; error: string } => {
    if (!Array.isArray(ctx.state.suppliers)) ctx.state.suppliers = [];
    const name = String(input.name || '').trim();
    if (!name) return { ok: false, error: 'Supplier name is required.' };
    const now = Date.now();
    if (input.id) {
      const existing = ctx.state.suppliers.find((s) => s.id === input.id);
      if (!existing) return { ok: false, error: 'Supplier not found.' };
      existing.name = name;
      existing.phone = input.phone?.trim() || existing.phone;
      existing.category = input.category?.trim() || existing.category;
      existing.notes = input.notes?.trim() || existing.notes;
      existing.updatedAt = now;
      ctx.schedulePersist();
      return { ok: true, supplier: existing };
    }
    const opening = Math.max(0, Math.round(Number(input.openingBalance || 0)));
    const created: SupplierAccount = {
      id: `sup-${crypto.randomUUID().slice(0, 6)}`,
      name,
      phone: input.phone?.trim() || undefined,
      category: input.category?.trim() || 'General Supplies',
      openingBalance: opening,
      totalCredit: 0,
      totalPaid: 0,
      balance: opening,
      notes: input.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    ctx.state.suppliers.unshift(created);
    ctx.schedulePersist();
    return { ok: true, supplier: created };
  };

  const recordSupplierTransaction = (input: {
    supplierId: string;
    type: 'credit_purchase' | 'payment';
    amount: number;
    method?: string;
    invoiceRef?: string;
    note?: string;
    actorName: string;
  }): { ok: true; supplier: SupplierAccount; transaction: SupplierTransaction } | { ok: false; error: string } => {
    if (!Array.isArray(ctx.state.suppliers)) ctx.state.suppliers = [];
    if (!Array.isArray(ctx.state.supplierTransactions)) ctx.state.supplierTransactions = [];
    const supplier = ctx.state.suppliers.find((s) => s.id === input.supplierId);
    if (!supplier) return { ok: false, error: 'Supplier account not found.' };
    const amount = Math.round(Number(input.amount || 0));
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Transaction amount must be greater than 0.' };
    }
    if (input.type === 'credit_purchase') supplier.totalCredit += amount;
    else supplier.totalPaid += amount;
    supplier.balance = supplier.openingBalance + supplier.totalCredit - supplier.totalPaid;
    supplier.updatedAt = Date.now();

    const tx: SupplierTransaction = {
      id: `stx-${crypto.randomUUID().slice(0, 6)}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      type: input.type,
      amount,
      method: input.method?.trim() || undefined,
      invoiceRef: input.invoiceRef?.trim() || undefined,
      note: input.note?.trim() || undefined,
      actorName: input.actorName || 'Admin',
      createdAt: Date.now(),
    };
    ctx.state.supplierTransactions.unshift(tx);
    ctx.schedulePersist();
    return { ok: true, supplier, transaction: tx };
  };

  const closeShiftAudit = (input: {
    openingCash?: number;
    actualCountedCash: number;
    notes?: string;
    closedByStaffName: string;
  }): { ok: true; report: ShiftClosingReport } | { ok: false; error: string } => {
    if (!Array.isArray(ctx.state.shiftClosings)) ctx.state.shiftClosings = [];
    const actualCountedCash = Math.round(Number(input.actualCountedCash));
    if (!Number.isFinite(actualCountedCash) || actualCountedCash < 0) {
      return { ok: false, error: 'Actual counted cash must be 0 or higher.' };
    }
    const openedAt = ctx.state.settings.shiftOpenedAt || Date.now() - 12 * 60 * 60 * 1000;
    const closedAt = Date.now();
    const openingCash =
      typeof input.openingCash === 'number' && Number.isFinite(input.openingCash) && input.openingCash >= 0
        ? Math.round(input.openingCash)
        : Math.round(ctx.state.settings.shiftOpeningCash ?? 10000);

    const periodPayments = ctx.state.payments.filter((p) => p.paidAt >= openedAt);
    let cashSales = 0;
    let cardSales = 0;
    let jazzCashSales = 0;
    let bankSales = 0;
    for (const p of periodPayments) {
      if (p.method === 'Cash') cashSales += p.total;
      else if (p.method === 'Card') cardSales += p.total;
      else if (p.method === 'JazzCash') jazzCashSales += p.total;
      else if (p.method === 'Bank Transfer') bankSales += p.total;
    }
    const totalSales = cashSales + cardSales + jazzCashSales + bankSales;
    const cashExpensesPaid = (ctx.state.expenses || [])
      .filter((e) => e.createdAt >= openedAt && e.source === 'Cash Drawer')
      .reduce((s, e) => s + e.amount, 0);

    const expectedCashInDrawer = openingCash + cashSales - cashExpensesPaid;
    const variance = actualCountedCash - expectedCashInDrawer;
    const branch = ctx.getActiveBranch();

    const report: ShiftClosingReport = {
      id: `shf-${crypto.randomUUID().slice(0, 6)}`,
      branchId: branch.id,
      branchName: branch.name,
      openedByStaffName: 'Shift Cashier',
      closedByStaffName: input.closedByStaffName || 'Owner',
      openedAt,
      closedAt,
      openingCash,
      cashSales,
      cardSales,
      jazzCashSales,
      bankSales,
      totalSales,
      cashExpensesPaid,
      expectedCashInDrawer,
      actualCountedCash,
      variance,
      orderCount: periodPayments.length,
      notes: input.notes?.trim() || undefined,
    };

    ctx.state.shiftClosings.unshift(report);
    ctx.state.settings.shiftOpenedAt = closedAt;
    ctx.state.settings.shiftOpeningCash = actualCountedCash;
    ctx.schedulePersist();
    return { ok: true, report };
  };

  const upsertCustomer = (input: {
    id?: string;
    name: string;
    phone: string;
    address?: string;
    notes?: string;
    loyaltyPointsDelta?: number;
  }): { ok: true; customer: CustomerProfile } | { ok: false; error: string } => {
    if (!Array.isArray(ctx.state.customers)) ctx.state.customers = [];
    const name = String(input.name || '').trim();
    const phone = String(input.phone || '').trim();
    if (!name || !phone) {
      return { ok: false, error: 'Customer name and phone number are required.' };
    }
    if (input.id) {
      const existing = ctx.state.customers.find((c) => c.id === input.id);
      if (!existing) return { ok: false, error: 'Customer not found.' };
      existing.name = name;
      existing.phone = phone;
      if (input.address !== undefined) existing.address = input.address.trim() || undefined;
      if (input.notes !== undefined) existing.notes = input.notes.trim() || undefined;
      if (typeof input.loyaltyPointsDelta === 'number' && !Number.isNaN(input.loyaltyPointsDelta)) {
        existing.loyaltyPoints = Math.max(0, existing.loyaltyPoints + Math.round(input.loyaltyPointsDelta));
      }
      ctx.schedulePersist();
      return { ok: true, customer: existing };
    }
    const created: CustomerProfile = {
      id: `cust-${crypto.randomUUID().slice(0, 6)}`,
      name,
      phone,
      address: input.address?.trim() || undefined,
      visitCount: 0,
      totalSpent: 0,
      loyaltyPoints: Math.max(0, Math.round(Number(input.loyaltyPointsDelta || 0))),
      notes: input.notes?.trim() || undefined,
      createdAt: Date.now(),
    };
    ctx.state.customers.unshift(created);
    ctx.schedulePersist();
    return { ok: true, customer: created };
  };

  const updateTaxAndBranchSettings = (input: {
    gstPct?: number;
    serviceChargePct?: number;
    activeBranchId?: string;
    shiftOpeningCash?: number;
  }): RestaurantSettings => {
    if (typeof input.gstPct === 'number' && Number.isFinite(input.gstPct)) {
      ctx.state.settings.gstPct = Math.max(0, Math.min(25, Number(input.gstPct.toFixed(2))));
    }
    if (typeof input.serviceChargePct === 'number' && Number.isFinite(input.serviceChargePct)) {
      ctx.state.settings.serviceChargePct = Math.max(0, Math.min(25, Number(input.serviceChargePct.toFixed(2))));
    }
    if (typeof input.activeBranchId === 'string' && input.activeBranchId.trim()) {
      const found = (ctx.state.branches || []).find((b) => b.id === input.activeBranchId);
      if (found) ctx.state.settings.activeBranchId = found.id;
    }
    if (
      typeof input.shiftOpeningCash === 'number' &&
      Number.isFinite(input.shiftOpeningCash) &&
      input.shiftOpeningCash >= 0
    ) {
      ctx.state.settings.shiftOpeningCash = Math.round(input.shiftOpeningCash);
    }
    ctx.schedulePersist();
    return ctx.state.settings;
  };

  const upsertBranch = (input: {
    id?: string;
    name: string;
    city: string;
    address: string;
    phone: string;
    activate?: boolean;
  }): { ok: true; branch: BranchProfile } | { ok: false; error: string } => {
    if (!Array.isArray(ctx.state.branches)) ctx.state.branches = [];
    const name = String(input.name || '').trim();
    if (!name) return { ok: false, error: 'Branch name is required.' };
    if (input.id) {
      const existing = ctx.state.branches.find((b) => b.id === input.id);
      if (!existing) return { ok: false, error: 'Branch not found.' };
      existing.name = name;
      existing.city = String(input.city || existing.city).trim();
      existing.address = String(input.address || existing.address).trim();
      existing.phone = String(input.phone || existing.phone).trim();
      if (input.activate) ctx.state.settings.activeBranchId = existing.id;
      ctx.schedulePersist();
      return { ok: true, branch: existing };
    }
    const branch: BranchProfile = {
      id: `br-${crypto.randomUUID().slice(0, 6)}`,
      name,
      city: String(input.city || 'Lahore').trim(),
      address: String(input.address || '').trim(),
      phone: String(input.phone || '').trim(),
      active: true,
    };
    ctx.state.branches.push(branch);
    if (input.activate) ctx.state.settings.activeBranchId = branch.id;
    ctx.schedulePersist();
    return { ok: true, branch };
  };

  return {
    payTableBill,
    payDirectOrder,
    sendReceiptEmail,
    redeemTableReward,
    createReservation,
    updateReservationStatus,
    makeGameMove,
    resetGame,
    addExpense,
    deleteExpense,
    upsertSupplier,
    recordSupplierTransaction,
    closeShiftAudit,
    upsertCustomer,
    updateTaxAndBranchSettings,
    upsertBranch,
  };
}
