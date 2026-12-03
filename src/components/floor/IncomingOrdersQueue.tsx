import React, { useState } from 'react';
import { BellRing, Check, KeyRound, MessageSquare, Smartphone, X } from 'lucide-react';
import { GuestMessage, Order, Permission, TableState } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { GuestMessageComposer } from './GuestMessageComposer';

interface IncomingOrdersQueueProps {
  pendingOrders: Order[];
  helpTables: TableState[];
  pendingCheckInTables?: TableState[];
  guestMessages?: GuestMessage[];
  currency: string;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  formatTimer: (ms: number | null) => string;
}

export const IncomingOrdersQueue: React.FC<IncomingOrdersQueueProps> = ({
  pendingOrders,
  helpTables,
  pendingCheckInTables = [],
  guestMessages = [],
  currency,
  hasPermission,
  apiCall,
  formatTimer,
}) => {
  const [openComposerOrderId, setOpenComposerOrderId] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      {pendingCheckInTables.length > 0 && (
        <div className="bg-amber-50/90 border-2 border-amber-400 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-800 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-amber-950">
                  QR Unlock Requests · ٹیبل ان لاک درخواست
                </h3>
                <p className="text-[11px] text-amber-800">
                  Approve only if guests are physically seated at the table.
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-amber-700 text-white text-xs font-mono font-bold">
              {pendingCheckInTables.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {pendingCheckInTables.map((t) => (
              <div
                key={`req-${t.id}`}
                className="p-3 rounded-xl bg-white border border-amber-200 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-gray-900">
                      {t.label} · {t.zone}
                    </div>
                    <div className="text-[11px] text-gray-600">
                      {t.guestCheckInRequest?.guestCount || 2} guests ·{' '}
                      <span className="font-mono font-bold text-gray-800">
                        PIN: {t.tablePin || '----'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-amber-800 font-bold">
                    {formatTimer(t.guestCheckInRequest?.requestedAt || null)} ago
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!hasPermission('floor:manage')}
                    onClick={() =>
                      apiCall(
                        `/api/tables/${t.id}/checkin-decision`,
                        'POST',
                        { approve: true },
                        `${t.label} QR approved and seated.`
                      )
                    }
                    className="flex-1 min-h-[36px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve &amp; Seat</span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasPermission('floor:manage')}
                    onClick={() =>
                      apiCall(
                        `/api/tables/${t.id}/checkin-decision`,
                        'POST',
                        { approve: false },
                        `${t.label} unlock declined (table empty).`
                      )
                    }
                    className="px-3 min-h-[36px] rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Decline</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Staff · Incoming Orders</h3>
            <p className="text-xs text-gray-500">Mobile QR orders highlight in blue — tap to approve or message guest</p>
          </div>
          <span
            className={`text-xs font-mono tabular-nums font-bold px-2 py-0.5 rounded-md ${
              pendingOrders.length > 0
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {pendingOrders.length} pending
          </span>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-gray-200 rounded-xl">
            <p className="text-xs font-medium text-gray-600">No pending guest orders</p>
            <p className="text-[11px] text-gray-400 mt-1">
              Orders placed from Guest Mobile appear here in Royal Blue immediately.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingOrders.map((order) => {
              const isMobileOrder = order.source !== 'pos';
              const isComposerOpen = openComposerOrderId === order.id;
              const sentCount = guestMessages.filter(
                (m) => m.tableId === order.tableId && m.sessionId === order.sessionId
              ).length;

              return (
                <div
                  key={order.id}
                  className={`rounded-xl overflow-hidden border-2 ${
                    isMobileOrder
                      ? 'border-blue-500 bg-blue-50/75 shadow-xs'
                      : 'border-gray-200 bg-[#FAFAFB]'
                  }`}
                >
                  {/* Source Banner Header */}
                  <div
                    className={`px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-extrabold ${
                      isMobileOrder ? 'bg-blue-600 text-white' : 'bg-gray-800 text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isMobileOrder ? 'Mobile Order · موبائل آرڈر' : 'POS Order'}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-95">
                      {order.orderNumber} · {formatTimer(order.createdAt)} ago
                    </span>
                  </div>

                  <div className="p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-extrabold text-blue-950">
                          {order.tableLabel} · {order.items.reduce((s, i) => s + i.qty, 0)} items
                        </span>
                      </div>
                      <span className="text-sm font-extrabold font-mono tabular-nums text-blue-900">
                        {currency}
                        {order.total}
                      </span>
                    </div>

                    <div className="text-xs text-gray-800 space-y-1 border-t border-blue-200/80 pt-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span className="font-medium">
                            {item.name} ({item.size}) ×{item.qty}
                          </span>
                          <span className="text-blue-700 font-semibold">{item.station}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        disabled={!hasPermission('orders:accept')}
                        onClick={() =>
                          apiCall(
                            `/api/orders/${order.id}/accept`,
                            'POST',
                            {},
                            `${order.orderNumber} sent to Kitchen Display.`
                          )
                        }
                        className={`flex-1 min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          hasPermission('orders:accept')
                            ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept &amp; Kitchen</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenComposerOrderId((cur) => (cur === order.id ? null : order.id))
                        }
                        className={`px-3 min-h-[38px] rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                          isComposerOpen
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'bg-white border-blue-300 text-blue-700 hover:bg-blue-100'
                        }`}
                        title="Send Personal Message to Guest Mobile"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Msg{sentCount > 0 ? ` (${sentCount})` : ''}</span>
                      </button>

                      <button
                        disabled={!hasPermission('orders:accept')}
                        onClick={() =>
                          apiCall(`/api/orders/${order.id}/reject`, 'POST', {}, 'Order declined.')
                        }
                        className="px-3 min-h-[38px] rounded-lg border border-gray-200 bg-white hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-gray-600 disabled:opacity-40"
                        aria-label="Reject order"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isComposerOpen && (
                      <GuestMessageComposer
                        tableId={order.tableId}
                        tableLabel={order.tableLabel}
                        sessionId={order.sessionId}
                        orderId={order.id}
                        orderNumber={order.orderNumber}
                        guestMessages={guestMessages}
                        apiCall={apiCall}
                        compact
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900">Waiter Call Alerts</h3>
          <BellRing className="w-4 h-4 text-gray-400" />
        </div>
        {helpTables.length === 0 ? (
          <p className="text-xs text-gray-500">
            No active assistance pings. Guests can tap Call Waiter from their table QR menu.
          </p>
        ) : (
          <div className="space-y-2.5">
            {helpTables.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-xl border border-red-200 bg-red-50/50 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-gray-900">{t.label}</div>
                  <div className="text-[11px] text-red-800">
                    {t.waiterCall.reason} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatTimer(t.waiterCall.requestedAt)}
                    </span>
                  </div>
                </div>
                <button
                  disabled={!hasPermission('floor:manage')}
                  onClick={() =>
                    apiCall(`/api/tables/${t.id}/arrived`, 'POST', {}, `${t.label} assisted.`)
                  }
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-40 shrink-0"
                >
                  Arrived
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
