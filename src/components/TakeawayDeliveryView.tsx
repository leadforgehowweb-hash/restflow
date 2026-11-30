import React, { useMemo, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { Order, Permission, PublicRestaurantState } from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { ReceiptPayload, ThermalReceiptModal } from './ThermalReceiptModal';
import { DirectOrderPosTab } from './takeaway/DirectOrderPosTab';
import { DirectOrdersQueueTab } from './takeaway/DirectOrdersQueueTab';
import { DeliveryRidersTab } from './takeaway/DeliveryRidersTab';
import { SettleDirectOrderModal } from './takeaway/SettleDirectOrderModal';

interface TakeawayDeliveryViewProps {
  state: PublicRestaurantState;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
}

export const TakeawayDeliveryView: React.FC<TakeawayDeliveryViewProps> = ({
  state,
  hasPermission,
  apiCall,
}) => {
  const currency = state.settings.currency || 'Rs. ';
  const [subTab, setSubTab] = useState<'pos' | 'queue' | 'riders'>('pos');
  const [settleTarget, setSettleTarget] = useState<Order | null>(null);
  const [receiptModal, setReceiptModal] = useState<ReceiptPayload | null>(null);

  const directOrders = useMemo(
    () =>
      state.orders.filter(
        (o) =>
          o.orderType === 'takeaway' ||
          o.orderType === 'delivery' ||
          o.tableId === 'TAKEAWAY' ||
          o.tableId === 'DELIVERY'
      ),
    [state.orders]
  );

  const activeDirectCount = directOrders.filter((o) => !o.paidAt || o.status !== 'served').length;
  const riders = state.riders || [];

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-gray-200 rounded-xl p-4">
        <div>
          <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#8B1E3F]" />
            <span>Takeaway (Parcel) &amp; Home Delivery + Rider System</span>
          </h2>
          <p className="text-xs text-gray-500">
            Token-based counter parcels, delivery addresses, CRM loyalty lookup, and rider tracking synced live with KDS.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('pos')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
              subTab === 'pos' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            New Parcel / Delivery
          </button>
          <button
            type="button"
            onClick={() => setSubTab('queue')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
              subTab === 'queue' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Live Queue ({activeDirectCount})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('riders')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
              subTab === 'riders' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Delivery Riders ({riders.length})
          </button>
        </div>
      </div>

      {subTab === 'pos' && (
        <DirectOrderPosTab
          currency={currency}
          menu={state.menu}
          deals={state.deals}
          customers={state.customers || []}
          riders={riders}
          gstPct={Number(state.settings.gstPct ?? 0)}
          serviceChargePct={Number(state.settings.serviceChargePct ?? 0)}
          hasPermission={hasPermission}
          apiCall={apiCall}
          onOrderPlaced={(order, settleNow) => {
            if (settleNow && hasPermission('billing:pay')) {
              setSettleTarget(order);
            } else {
              setReceiptModal({ kind: 'kot', order });
            }
            setSubTab('queue');
          }}
        />
      )}

      {subTab === 'queue' && (
        <DirectOrdersQueueTab
          currency={currency}
          directOrders={directOrders}
          payments={state.payments}
          riders={riders}
          hasPermission={hasPermission}
          apiCall={apiCall}
          onOpenReceipt={setReceiptModal}
          onOpenSettle={(ord) => setSettleTarget(ord)}
        />
      )}

      {subTab === 'riders' && <DeliveryRidersTab riders={riders} apiCall={apiCall} />}

      {settleTarget && (
        <SettleDirectOrderModal
          order={settleTarget}
          customers={state.customers || []}
          hasPermission={hasPermission}
          apiCall={apiCall}
          onClose={() => setSettleTarget(null)}
          onSettled={(payment, order) => {
            setSettleTarget(null);
            setReceiptModal({ kind: 'bill', payment, order });
          }}
        />
      )}

      {receiptModal && (
        <ThermalReceiptModal
          payload={receiptModal}
          settings={state.settings}
          branches={state.branches}
          onClose={() => setReceiptModal(null)}
        />
      )}
    </div>
  );
};
