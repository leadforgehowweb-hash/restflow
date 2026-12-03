import { Express } from 'express';
import { signGuestToken, store } from '../store';
import {
  AuthedRequest,
  BroadcastFn,
  clearGuestCookie,
  extractVerifiedGuestSession,
  requireValidGuestOrStaffSession,
  setGuestCookie,
  verifySameOriginOrCustomHeader,
} from '../middleware/auth';

export function registerGuestRoutes(app: Express, broadcastState: BroadcastFn) {
  app.get('/api/guest/session-status', (req, res) => {
    const tableId = String(req.query?.tableId || '').trim();
    const safeState = store.getGuestSafeState();
    const table = safeState.tables.find((t) => t.id === tableId);
    const lockRequired = safeState.settings.requireTableSessionLock !== false;
    const verified = tableId ? extractVerifiedGuestSession(req, tableId) : { valid: false, isStaffPreview: false };

    const unlocked = Boolean(
      verified.isStaffPreview ||
        (table &&
          !table.guestAccessLocked &&
          (verified.valid || (!lockRequired && table.status !== 'free')))
    );

    res.json({
      tableId,
      unlocked,
      staffPreview: verified.isStaffPreview,
      requireTableSessionLock: lockRequired,
      sessionId: table?.currentSessionId || null,
      accessEpoch: table?.guestAccessEpoch ?? 1,
      locked: Boolean(table?.guestAccessLocked),
      status: table?.status || 'free',
    });
  });

  app.post('/api/guest/unlock-pin', verifySameOriginOrCustomHeader, (req, res) => {
    const { tableId, pin } = req.body || {};
    const result = store.unlockGuestWithPin(String(tableId || ''), String(pin || ''));
    if (!result.ok) {
      res.status(403).json({ error: result.error, code: 'INVALID_TABLE_PIN' });
      return;
    }
    const guestToken = signGuestToken(result.table.id, result.sessionId, result.accessNonce);
    setGuestCookie(res, req, guestToken);
    broadcastState('table:guest_unlocked', { tableId: result.table.id });
    res.json({
      ok: true,
      guestToken,
      sessionId: result.sessionId,
      accessEpoch: result.table.guestAccessEpoch ?? 1,
      state: store.getGuestSafeState(),
    });
  });

  app.post('/api/guest/request-checkin', verifySameOriginOrCustomHeader, (req, res) => {
    const { tableId, guestCount } = req.body || {};
    const parsedCount = guestCount !== undefined ? Number(guestCount) : undefined;
    const result = store.requestGuestCheckIn(String(tableId || ''), parsedCount);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('table:checkin_requested', { tableId });
    res.json({
      ok: true,
      requestId: result.requestId,
      state: store.getGuestSafeState(),
    });
  });

  app.post('/api/guest/claim-approved', verifySameOriginOrCustomHeader, (req, res) => {
    const { tableId, requestId } = req.body || {};
    const result = store.claimApprovedGuestCheckIn(String(tableId || ''), String(requestId || ''));
    if (!result.ok) {
      res.status(403).json({ error: result.error, code: 'SESSION_LOCKED' });
      return;
    }
    const guestToken = signGuestToken(result.table.id, result.sessionId, result.accessNonce);
    setGuestCookie(res, req, guestToken);
    broadcastState('table:guest_unlocked', { tableId: result.table.id });
    res.json({
      ok: true,
      guestToken,
      sessionId: result.sessionId,
      accessEpoch: result.table.guestAccessEpoch ?? 1,
      state: store.getGuestSafeState(),
    });
  });

  app.post(
    '/api/guest/orders',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req: AuthedRequest, res) => {
      const { tableId, items } = req.body || {};
      const result = store.placeGuestOrder(String(tableId || ''), items, {
        isStaffPreview: Boolean(req.isStaffPreview),
      });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      broadcastState('order:created', { orderId: result.order.id, tableId });
      res.json({ order: result.order, state: store.getGuestSafeState() });
    }
  );

  app.post(
    '/api/guest/call-waiter',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, reason } = req.body || {};
      const ok = store.callWaiter(String(tableId || ''), typeof reason === 'string' ? reason : '');
      if (!ok) {
        res.status(404).json({ error: 'Table not found.' });
        return;
      }
      broadcastState('waiter:called', { tableId });
      res.json({ ok: true, state: store.getGuestSafeState() });
    }
  );

  app.post(
    '/api/guest/waiter-confirm',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, confirmed } = req.body || {};
      const result = store.confirmWaiterArrival(String(tableId || ''), Boolean(confirmed));
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      broadcastState('waiter:guest_confirmed', { tableId, confirmed: result.confirmed });
      res.json({ ok: true, confirmed: result.confirmed, state: store.getGuestSafeState() });
    }
  );

  app.post(
    '/api/guest/messages/read',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId } = req.body || {};
      const ok = store.markGuestMessagesRead(String(tableId || ''));
      if (!ok) {
        res.status(404).json({ error: 'Table not found.' });
        return;
      }
      broadcastState('guest:message_read', { tableId });
      res.json({ ok: true, state: store.getGuestSafeState() });
    }
  );

  app.post(
    '/api/guest/waiter-review',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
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
    }
  );

  app.post(
    '/api/guest/chef-review',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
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
    }
  );

  app.post(
    '/api/guest/unified-review',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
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
    }
  );

  app.post(
    '/api/guest/pay',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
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
      clearGuestCookie(res, req);
      broadcastState('payment:completed', { receiptNumber: result.payment.receiptNumber });
      res.json({ payment: result.payment, state: store.getGuestSafeState() });
    }
  );

  app.post('/api/guest/receipt-email', verifySameOriginOrCustomHeader, (req, res) => {
    const { paymentId, email } = req.body || {};
    const ok = store.sendReceiptEmail(String(paymentId || ''), String(email || ''));
    if (!ok) {
      res.status(400).json({ error: 'Valid email and receipt ID are required.' });
      return;
    }
    broadcastState('receipt:emailed', { paymentId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });

  app.post('/api/guest/review', verifySameOriginOrCustomHeader, (req, res) => {
    const { paymentId, rating, comment } = req.body || {};
    const ok = store.submitReview(String(paymentId || ''), Number(rating || 5), String(comment || ''));
    if (!ok) {
      res.status(404).json({ error: 'Receipt not found.' });
      return;
    }
    broadcastState('review:posted', { paymentId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });

  app.post(
    '/api/guest/redeem-reward',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const ok = store.redeemTableReward(String(req.body?.tableId || ''));
      if (!ok) {
        res.status(400).json({ error: 'Not enough reward points yet.' });
        return;
      }
      broadcastState('reward:redeemed', { tableId: req.body?.tableId });
      res.json({ ok: true, state: store.getGuestSafeState() });
    }
  );

  app.post(
    '/api/guest/game/move',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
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
    }
  );

  app.post(
    '/api/guest/game/reset',
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { roomId, mode, tableA, tableB } = req.body || {};
      const game = store.resetGame(
        String(roomId || 'T7-T3'),
        mode === 'vs_bot' ? 'vs_bot' : 'pvp_tables',
        String(tableA || 'T7'),
        String(tableB || 'T3')
      );
      broadcastState('game:reset', { roomId: game.id });
      res.json({ game, state: store.getGuestSafeState() });
    }
  );
}

