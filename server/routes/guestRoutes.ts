import { Express } from 'express';
import { store } from '../store';
import { BroadcastFn } from '../middleware/auth';

export function registerGuestRoutes(app: Express, broadcastState: BroadcastFn) {
  app.post('/api/guest/orders', (req, res) => {
    const { tableId, items } = req.body || {};
    const result = store.placeGuestOrder(String(tableId || ''), items);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('order:created', { orderId: result.order.id, tableId });
    res.json({ order: result.order, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/call-waiter', (req, res) => {
    const { tableId, reason } = req.body || {};
    const ok = store.callWaiter(String(tableId || ''), typeof reason === 'string' ? reason : '');
    if (!ok) {
      res.status(404).json({ error: 'Table not found.' });
      return;
    }
    broadcastState('waiter:called', { tableId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/waiter-confirm', (req, res) => {
    const { tableId, confirmed } = req.body || {};
    const result = store.confirmWaiterArrival(String(tableId || ''), Boolean(confirmed));
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    broadcastState('waiter:guest_confirmed', { tableId, confirmed: result.confirmed });
    res.json({ ok: true, confirmed: result.confirmed, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/messages/read', (req, res) => {
    const { tableId } = req.body || {};
    const ok = store.markGuestMessagesRead(String(tableId || ''));
    if (!ok) {
      res.status(404).json({ error: 'Table not found.' });
      return;
    }
    broadcastState('guest:message_read', { tableId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/waiter-review', (req, res) => {
    const { tableId, waiterId, rating, comment, suggestion } = req.body || {};
    const result = store.submitWaiterReview({
      tableId: String(tableId || ''),
      waiterId: String(waiterId || ''),
      rating: Number(rating || 5),
      comment: typeof comment === 'string' ? comment : '',
      suggestion: typeof suggestion === 'string' ? suggestion : '',
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('waiter:reviewed', { reviewId: result.review.id, waiterId: result.review.waiterId });
    res.json({ review: result.review, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/chef-review', (req, res) => {
    const { tableId, chefId, dishId, rating, comment, suggestion } = req.body || {};
    const result = store.submitChefReview({
      tableId: String(tableId || ''),
      chefId: String(chefId || ''),
      dishId: typeof dishId === 'string' ? dishId : null,
      rating: Number(rating || 5),
      comment: typeof comment === 'string' ? comment : '',
      suggestion: typeof suggestion === 'string' ? suggestion : '',
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('chef:reviewed', { reviewId: result.review.id, chefId: result.review.chefId });
    res.json({ review: result.review, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/unified-review', (req, res) => {
    const { tableId, restaurant, chef, waiter } = req.body || {};
    const result = store.submitUnifiedGuestReview({
      tableId: String(tableId || ''),
      restaurant: restaurant && typeof restaurant === 'object' ? restaurant : null,
      chef: chef && typeof chef === 'object' ? chef : null,
      waiter: waiter && typeof waiter === 'object' ? waiter : null,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('review:unified_submitted', { tableId, submittedCount: result.submittedCount });
    res.json({ ok: true, submittedCount: result.submittedCount, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/pay', (req, res) => {
    const { tableId, tipPct, customTip, splitWays, method } = req.body || {};
    const result = store.payTableBill({
      tableId: String(tableId || ''),
      tipPct: Number(tipPct || 0),
      customTip: typeof customTip === 'number' ? customTip : undefined,
      splitWays: Number(splitWays || 1),
      method: ['Cash', 'Bank Transfer', 'Card', 'JazzCash'].includes(method) ? method : 'JazzCash',
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('payment:completed', { receiptNumber: result.payment.receiptNumber });
    res.json({ payment: result.payment, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/receipt-email', (req, res) => {
    const { paymentId, email } = req.body || {};
    const ok = store.sendReceiptEmail(String(paymentId || ''), String(email || ''));
    if (!ok) {
      res.status(400).json({ error: 'Valid email and receipt ID are required.' });
      return;
    }
    broadcastState('receipt:emailed', { paymentId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/review', (req, res) => {
    const { paymentId, rating, comment } = req.body || {};
    const ok = store.submitReview(String(paymentId || ''), Number(rating || 5), String(comment || ''));
    if (!ok) {
      res.status(404).json({ error: 'Receipt not found.' });
      return;
    }
    broadcastState('review:posted', { paymentId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/redeem-reward', (req, res) => {
    const ok = store.redeemTableReward(String(req.body?.tableId || ''));
    if (!ok) {
      res.status(400).json({ error: 'Not enough reward points yet.' });
      return;
    }
    broadcastState('reward:redeemed', { tableId: req.body?.tableId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/game/move', (req, res) => {
    const { roomId, index, symbol, mode, tableA, tableB } = req.body || {};
    const game = store.makeGameMove(
      String(roomId || 'T7-T3'),
      Number(index),
      symbol === 'O' ? 'O' : 'X',
      mode === 'vs_bot' ? 'vs_bot' : 'pvp_tables',
      tableA,
      tableB
    );
    if (!game) {
      res.status(400).json({ error: 'Invalid game move.' });
      return;
    }
    broadcastState('game:updated', { roomId: game.id });
    res.json({ game, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/game/reset', (req, res) => {
    const { roomId, mode, tableA, tableB } = req.body || {};
    const game = store.resetGame(
      String(roomId || 'T7-T3'),
      mode === 'vs_bot' ? 'vs_bot' : 'pvp_tables',
      String(tableA || 'T7'),
      String(tableB || 'T3')
    );
    broadcastState('game:reset', { roomId: game.id });
    res.json({ game, state: store.getGuestSafeState() });
  });
}
