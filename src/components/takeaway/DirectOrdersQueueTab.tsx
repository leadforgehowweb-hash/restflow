import React from 'react';
import { CheckCircle2, CreditCard, MapPin, Phone, Printer } from 'lucide-react';
import {
  DeliveryRider,
  DeliveryStatus,
  Order,
  PaymentRecord,
  Permission,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { ReceiptPayload } from '../ThermalReceiptModal';

interface DirectOrdersQueueTabProps {
  currency: string;
  directOrders: Order[];
  payments: PaymentRecord[];
  riders: DeliveryRider[];
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  onOpenReceipt: (payload: ReceiptPayload) => void;
  onOpenSettle: (order: Order) => void;
}

export const DirectOrdersQueueTab: React.FC<DirectOrdersQueueTabProps> = ({
  currency,
  directOrders,
  payments,
  riders,
  hasPermission,
  apiCall,
  onOpenReceipt,
  onOpenSettle,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {directOrders.length === 0 ? (
        <div className="col-span-full bg-white border border-gray-200 rounded-xl p-8 text-center text-xs text-gray-500">
          No Takeaway or Delivery orders yet. Create one in &quot;New Parcel / Delivery&quot;.
        </div>
      ) : (
        directOrders.map((ord) => {
          const isDelivery = ord.orderType === 'delivery';
          const paidPayment = payments.find((p) => p.receiptNumber === ord.receiptNumber);
          return (
            <div
              key={ord.id}
              className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono font-bold text-[#8B1E3F]">
                      {ord.tokenNumber || ord.orderNumber} · {isDelivery ? 'Home Delivery' : 'Takeaway Parcel'}
                    </div>
                    <div className="text-sm font-extrabold text-gray-900">
                      {ord.customerName || 'Walk-in Customer'}
                    </div>
                    {ord.customerPhone && (
                      <div className="text-[11px] text-gray-500 flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        <span>{ord.customerPhone}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                        ord.paidAt
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {ord.paidAt ? `Paid ${ord.receiptNumber}` : 'Unpaid'}
                    </span>
                    <div className="text-[11px] text-gray-500 mt-1 capitalize">
                      Kitchen: {ord.status.replace('_', ' ')}
                    </div>
                  </div>
                </div>

                {isDelivery && ord.deliveryAddress && (
                  <div className="text-[11px] text-gray-700 bg-gray-50 rounded-lg p-2 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 mt-0.5" />
                    <span>{ord.deliveryAddress}</span>
                  </div>
                )}

                <div className="divide-y divide-gray-100 border border-gray-100 rounded-lg px-2.5 text-xs">
                  {ord.items.map((it) => (
                    <div key={it.id} className="py-1.5 flex justify-between">
                      <span className="text-gray-700">
                        {it.qty}× {it.name} ({it.size})
                      </span>
                      <span className="font-mono font-semibold">
                        {currency}
                        {it.lineTotal}
                      </span>
                    </div>
                  ))}
                </div>

                {isDelivery && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <select
                      value={ord.riderId || ''}
                      onChange={(e) =>
                        apiCall(
                          `/api/orders/${ord.id}/delivery`,
                          'PATCH',
                          { riderId: e.target.value || null },
                          'Rider assignment updated.'
                        )
                      }
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white"
                    >
                      <option value="">Select Rider...</option>
                      {riders.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={ord.deliveryStatus || 'pending'}
                      onChange={(e) =>
                        apiCall(
                          `/api/orders/${ord.id}/delivery`,
                          'PATCH',
                          { deliveryStatus: e.target.value as DeliveryStatus },
                          'Delivery status updated.'
                        )
                      }
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white font-semibold"
                    >
                      <option value="pending">Packing / Kitchen</option>
                      <option value="out_for_delivery">Out for Delivery</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Order Total {isDelivery && ord.deliveryFee ? `(+${currency}${ord.deliveryFee} Del)` : ''}</span>
                  <span className="font-mono text-sm text-gray-900">
                    {currency}
                    {ord.total + (isDelivery ? ord.deliveryFee || 0 : 0)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenReceipt(
                        paidPayment
                          ? { kind: 'bill', payment: paidPayment, order: ord }
                          : { kind: 'kot', order: ord }
                      )
                    }
                    className="py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-800 hover:bg-gray-50 inline-flex items-center justify-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{paidPayment ? 'Receipt / WA' : 'Print KOT / Bill'}</span>
                  </button>

                  {!ord.paidAt ? (
                    <button
                      type="button"
                      disabled={!hasPermission('billing:pay')}
                      onClick={() => onOpenSettle(ord)}
                      className="py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834] inline-flex items-center justify-center gap-1 disabled:opacity-40"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Settle Bill</span>
                    </button>
                  ) : (
                    <div className="py-2 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold inline-flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Settled</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
