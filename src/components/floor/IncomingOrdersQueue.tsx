import React from 'react';
import { BellRing, Check, X } from 'lucide-react';
import { Order, Permission, TableState } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface IncomingOrdersQueueProps {
  pendingOrders: Order[];
  helpTables: TableState[];
  currency: string;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  formatTimer: (ms: number | null) => string;
}

export const IncomingOrdersQueue: React.FC<IncomingOrdersQueueProps> = ({
  pendingOrders,
  helpTables,
  currency,
  hasPermission,
  apiCall,
  formatTimer,
}) => {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Staff · Incoming Orders</h3>
            <p className="text-xs text-gray-500">One tap sends order to Kitchen Display</p>
          </div>
          <span className="text-xs font-mono tabular-nums font-bold text-[#8B1E3F]">
            {pendingOrders.length} pending
          </span>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-gray-200 rounded-xl">
            <p className="text-xs font-medium text-gray-600">No pending guest orders</p>
            <p className="text-[11px] text-gray-400 mt-1">
              Orders placed from QR menus appear here immediately.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingOrders.map((order) => (
              <div
                key={order.id}
                className="border border-gray-200 rounded-xl p-3.5 space-y-3 bg-[#FAFAFB]"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-gray-900">
                      {order.tableLabel} · {order.items.reduce((s, i) => s + i.qty, 0)} items
                    </span>
                    <div className="text-[11px] text-gray-500 font-mono tabular-nums mt-0.5">
                      {order.orderNumber} · {formatTimer(order.createdAt)} ago
                    </div>
                  </div>
                  <span className="text-sm font-bold font-mono tabular-nums text-gray-900">
                    {currency}
                    {order.total}
                  </span>
                </div>

                <div className="text-xs text-gray-600 space-y-1 border-t border-gray-200 pt-2">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.name} ({item.size}) ×{item.qty}
                      </span>
                      <span className="text-gray-400">{item.station}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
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
                    className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      hasPermission('orders:accept')
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept &amp; Send to Kitchen</span>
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
              </div>
            ))}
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
