import React, { useMemo, useState } from 'react';
import {
  CustomerProfile,
  Order,
  PaymentMethod,
  PaymentRecord,
  Permission,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface SettleDirectOrderModalProps {
  order: Order;
  customers: CustomerProfile[];
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  onClose: () => void;
  onSettled: (payment: PaymentRecord, order: Order) => void;
}

export const SettleDirectOrderModal: React.FC<SettleDirectOrderModalProps> = ({
  order,
  customers,
  hasPermission,
  apiCall,
  onClose,
  onSettled,
}) => {
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Cash');
  const [discountPct, setDiscountPct] = useState(0);
  const [redeemPts, setRedeemPts] = useState(0);

  const settleTargetCust = useMemo(() => {
    if (!order.customerPhone) return undefined;
    const norm = order.customerPhone.replace(/[^0-9]/g, '');
    return customers.find((c) => c.phone.replace(/[^0-9]/g, '') === norm);
  }, [order.customerPhone, customers]);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <div>
            <div className="text-xs text-gray-500">{order.tokenNumber}</div>
            <h3 className="text-base font-bold text-gray-900">Settle {order.customerName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-gray-500 hover:text-gray-900"
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">Discount %</label>
            <input
              type="number"
              min={0}
              max={50}
              disabled={!hasPermission('billing:discount')}
              value={discountPct}
              onChange={(e) => setDiscountPct(Number(e.target.value))}
              className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
            />
          </div>
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">
              Redeem Points {settleTargetCust ? `(Avail: ${settleTargetCust.loyaltyPoints})` : ''}
            </label>
            <input
              type="number"
              min={0}
              max={settleTargetCust?.loyaltyPoints || 0}
              disabled={!settleTargetCust || settleTargetCust.loyaltyPoints <= 0}
              value={redeemPts}
              onChange={(e) => setRedeemPts(Math.max(0, Number(e.target.value)))}
              className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 disabled:bg-gray-50"
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] text-gray-500 block mb-1">Payment Method</label>
          <div className="grid grid-cols-4 gap-1.5">
            {(['Cash', 'JazzCash', 'Card', 'Bank Transfer'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPayMethod(m)}
                className={`py-2 px-1 rounded-lg text-[11px] font-semibold border ${
                  payMethod === m
                    ? 'border-[#8B1E3F] bg-[#8B1E3F]/5 text-[#8B1E3F]'
                    : 'border-gray-200 text-gray-600'
                }`}
              >
                {m === 'Bank Transfer' ? 'Bank' : m}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            const res = await apiCall<{ payment: PaymentRecord; order: Order }>(
              '/api/billing/order-pay',
              'POST',
              {
                orderId: order.id,
                method: payMethod,
                customDiscountPct: discountPct,
                redeemPoints: redeemPts,
              },
              `Bill settled for ${order.tokenNumber}!`
            );
            if (res.ok && res.data?.payment) {
              onSettled(res.data.payment, res.data.order);
            }
          }}
          className="w-full py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
        >
          Confirm Payment &amp; Print 80mm Receipt
        </button>
      </div>
    </div>
  );
};
