import React, { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  MessageSquare,
  Smartphone,
  Utensils,
  X,
} from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { GuestMessage, Order, Permission, StaffMember, TableState } from '../../types/restaurant';
import { URDU_DISHES, URDU_WAITER_REASONS, URDU_ZONES } from '../../utils/urduGuestCopy';
import { GuestMessageComposer } from '../floor/GuestMessageComposer';

interface WaiterAlertsPanelProps {
  selectedWaiter: StaffMember | undefined;
  canManageFloor: boolean;
  hasPermission: (p: Permission) => boolean;
  currency: string;
  allBroadcastAlerts: TableState[];
  awaitingGuestConfirm: TableState[];
  myPendingOrders: Order[];
  readyPickups?: Order[];
  tablesById?: Record<string, TableState>;
  staffById?: Record<string, StaffMember>;
  pendingCheckInTables?: TableState[];
  guestMessages?: GuestMessage[];
  lastAcceptedDispatch: {
    tableId: string;
    tableLabel: string;
    waiterName: string;
    employeeCode: string;
    acceptedAt: number;
  } | null;
  setLastAcceptedDispatch: (
    val: {
      tableId: string;
      tableLabel: string;
      waiterName: string;
      employeeCode: string;
      acceptedAt: number;
    } | null
  ) => void;
  formatTimer: (ts: number | null) => string;
  apiCall: ApiCallFn;
}

export const WaiterAlertsPanel: React.FC<WaiterAlertsPanelProps> = ({
  selectedWaiter,
  canManageFloor,
  hasPermission,
  currency,
  allBroadcastAlerts,
  awaitingGuestConfirm,
  myPendingOrders,
  readyPickups = [],
  tablesById = {},
  staffById = {},
  pendingCheckInTables = [],
  guestMessages = [],
  lastAcceptedDispatch,
  setLastAcceptedDispatch,
  formatTimer,
  apiCall,
}) => {
  const [openMsgOrderId, setOpenMsgOrderId] = useState<string | null>(null);
  const [pickupScope, setPickupScope] = useState<'mine_and_open' | 'all'>('mine_and_open');

  const canServePickup =
    canManageFloor || hasPermission('orders:accept') || hasPermission('kds:bump');

  const mineAndOpenPickups = readyPickups.filter((o) => {
    const owner = o.waiterId || tablesById[o.tableId]?.assignedWaiterId || null;
    return owner === selectedWaiter?.id || !owner;
  });

  const displayedPickups =
    pickupScope === 'all' || mineAndOpenPickups.length === 0
      ? readyPickups
      : mineAndOpenPickups;

  return (
    <div className="space-y-5">
      {lastAcceptedDispatch && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-extrabold text-emerald-950">
                Dispatch Confirmed · {lastAcceptedDispatch.tableLabel} Accepted!
              </div>
              <div className="text-emerald-900">
                Waiter:{' '}
                <strong>{lastAcceptedDispatch.waiterName}</strong>{' '}
                <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-800 text-white">
                  ID: {lastAcceptedDispatch.employeeCode}
                </span>
              </div>
              <div className="text-[11px] text-emerald-800">
                Baqi sab waiters ka alert khatam kar diya gaya hai aur guest ko aap ka Name &amp; ID bhej diya gaya hai.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastAcceptedDispatch(null)}
            className="p-1 text-emerald-700 hover:text-emerald-950"
            aria-label="Dismiss dispatch banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ready in Kitchen for Table Delivery */}
      <div className="bg-emerald-50/90 border-2 border-emerald-400 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-200">
          <div className="flex items-center gap-2 min-w-0">
            <Utensils className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-emerald-950">
                Ready in Kitchen · کچن سے آرڈر تیار ہے (ٹیبل پر لے جائیں)
              </h3>
              <p className="text-[11px] text-emerald-800">
                Kitchen se order ready hote hi yahan dikhta hai — table par serve kar ke Picked Up dabayein.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {readyPickups.length > mineAndOpenPickups.length && mineAndOpenPickups.length > 0 && (
              <div className="inline-flex rounded-lg bg-white border border-emerald-200 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setPickupScope('mine_and_open')}
                  className={`px-2 py-1 rounded-md ${
                    pickupScope === 'mine_and_open'
                      ? 'bg-emerald-700 text-white'
                      : 'text-emerald-900'
                  }`}
                >
                  My/Open ({mineAndOpenPickups.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPickupScope('all')}
                  className={`px-2 py-1 rounded-md ${
                    pickupScope === 'all' ? 'bg-emerald-700 text-white' : 'text-emerald-900'
                  }`}
                >
                  All ({readyPickups.length})
                </button>
              </div>
            )}
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-700 text-white">
              {readyPickups.length} Ready
            </span>
          </div>
        </div>

        {displayedPickups.length === 0 ? (
          <div className="py-4 text-center text-xs text-emerald-900/75">
            Abhi kitchen se koi ready order pickup ke liye pending nahi hai.
          </div>
        ) : (
          <div className="space-y-3">
            {displayedPickups.map((order) => {
              const table = tablesById[order.tableId];
              const zoneName = table?.zone || 'Main Hall';
              const ownerId = order.waiterId || table?.assignedWaiterId || null;
              const ownerObj = ownerId ? staffById[ownerId] : undefined;
              const ownerName = ownerObj?.name || order.waiterName || null;
              const isMyOrder = ownerId === selectedWaiter?.id;

              const readyItems = order.items.filter((i) => i.status === 'ready');
              const cookingItems = order.items.filter(
                (i) => i.status === 'preparing' || i.status === 'queued'
              );
              const isFullReady = cookingItems.length === 0 && readyItems.length > 0;
              const latestPrepared = readyItems.reduce(
                (mx, it) => Math.max(mx, it.preparedAt || 0),
                0
              );
              const readySince =
                order.readyAt || latestPrepared || order.acceptedAt || order.createdAt;

              return (
                <div
                  key={`waiter-ready-${order.id}`}
                  className={`rounded-xl border-2 overflow-hidden bg-white ${
                    isFullReady ? 'border-emerald-500' : 'border-amber-400'
                  }`}
                >
                  <div
                    className={`px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-extrabold ${
                      isFullReady
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    <span>
                      {isFullReady
                        ? 'ORDER READY · پورا آرڈر تیار ہے'
                        : `${readyItems.length} DISH READY · کچھ ڈشز تیار ہیں`}
                    </span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatTimer(readySince)} wait</span>
                    </span>
                  </div>

                  <div className="p-3.5 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-black text-gray-900">
                          {order.tableLabel || order.tableId} ({order.orderNumber})
                        </span>
                        <span className="text-[11px] font-semibold text-gray-600">
                          · {zoneName} ({URDU_ZONES[zoneName] || zoneName})
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isMyOrder
                            ? 'bg-[#8B1E3F] text-white'
                            : ownerName
                            ? 'bg-slate-800 text-white'
                            : 'bg-amber-500 text-slate-950'
                        }`}
                      >
                        {isMyOrder
                          ? 'Your Table · آپ کی ٹیبل'
                          : ownerName
                          ? `Waiter: ${ownerName}`
                          : 'Open Pickup Pool'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {readyItems.map((it) => {
                        const ur = URDU_DISHES[it.menuItemId];
                        return (
                          <div
                            key={`wr-${it.id}`}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-black text-emerald-800 mr-1.5">
                                {it.qty}×
                              </span>
                              <span className="font-bold text-gray-900">
                                {it.name} ({it.size})
                              </span>
                              {ur && (
                                <span className="ml-1.5 text-[11px] font-bold text-[#8B1E3F]">
                                  · {ur.name}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-bold text-emerald-800 shrink-0">
                              Chef: {it.preparedByStaffName || 'Kitchen'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {cookingItems.length > 0 && (
                      <div className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                        ⏳ Still Cooking: {cookingItems.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!canServePickup}
                      onClick={() =>
                        apiCall(
                          `/api/orders/${order.id}/waiter-pickup`,
                          'POST',
                          { waiterId: selectedWaiter?.id },
                          `${order.tableLabel} (${order.orderNumber}) delivered to table by ${
                            selectedWaiter?.name || 'Waiter'
                          }!`
                        )
                      }
                      className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {isFullReady
                          ? 'Picked Up & Served to Table · ٹیبل پر دے دیا ✓'
                          : `Take Ready Items (${readyItems.length}) to Table ✓`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {pendingCheckInTables.length > 0 && (
        <div className="bg-amber-50/90 border-2 border-amber-400 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-200">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-800 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-amber-950">
                  Table QR Unlock Requests · مہمان ٹیبل کھولنے کی درخواست
                </h3>
                <p className="text-[11px] text-amber-800">
                  Verify the guest is physically seated at the table before approving.
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-700 text-white shrink-0">
              {pendingCheckInTables.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {pendingCheckInTables.map((t) => {
              const isMyTable = t.assignedWaiterId === selectedWaiter?.id;
              return (
                <div
                  key={`waiter-unlock-${t.id}`}
                  className="p-3.5 rounded-xl bg-white border border-amber-200 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-extrabold text-gray-900">
                          {t.label} ({t.id}) · {t.zone}
                        </span>
                        {isMyTable && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#8B1E3F] text-white">
                            Your Table
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-600 mt-0.5">
                        {t.guestCheckInRequest?.guestCount || 2} guests · Code:{' '}
                        <span className="font-mono font-bold text-gray-900">
                          {t.tablePin || '----'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-mono text-xs font-bold shrink-0">
                      {formatTimer(t.guestCheckInRequest?.requestedAt || null)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canManageFloor}
                      onClick={() =>
                        apiCall(
                          `/api/tables/${t.id}/checkin-decision`,
                          'POST',
                          { approve: true, waiterId: selectedWaiter?.id },
                          `${t.label} unlocked for seated guests!`
                        )
                      }
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve &amp; Seat</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canManageFloor}
                      onClick={() =>
                        apiCall(
                          `/api/tables/${t.id}/checkin-decision`,
                          'POST',
                          { approve: false },
                          `${t.label} unlock declined (table empty).`
                        )
                      }
                      className="px-3.5 min-h-[42px] rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <X className="w-4 h-4" />
                      <span>Empty / Decline</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-[#8B1E3F]" />
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Broadcast Table Alerts (All Waiters) · تمام ویٹرز کے لیے کال الرٹس
              </h3>
              <p className="text-[11px] text-gray-500">
                Jo waiter free ho wo OK kare — OK hote hi baqi waiters se alert khatam ho jayega.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-[#8B1E3F] shrink-0">
            {allBroadcastAlerts.length} Active
          </span>
        </div>

        {allBroadcastAlerts.length === 0 ? (
          <div className="py-6 text-center text-xs text-gray-500">
            No active calls on any table right now · ابھی کسی ٹیبل پر ویٹر کال نہیں ہے۔
          </div>
        ) : (
          <div className="space-y-3">
            {allBroadcastAlerts.map((t) => {
              const urReason = URDU_WAITER_REASONS[t.waiterCall.reason] || t.waiterCall.reason;
              const guestDenied = t.waiterCall.guestConfirmed === 'no';
              const isMyTable = t.assignedWaiterId === selectedWaiter?.id;
              return (
                <div
                  key={t.id}
                  className={`p-4 rounded-xl border space-y-3 ${
                    guestDenied
                      ? 'border-red-300 bg-red-50'
                      : isMyTable
                      ? 'border-[#8B1E3F]/30 bg-rose-50/40'
                      : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  {guestDenied && (
                    <div className="flex items-center gap-2 text-xs font-bold text-red-700">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        Guest tapped NO! Please go to {t.label} now · مہمان نے نہیں کہا ہے، فوراً پہنچیں!
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-gray-900">
                          {t.label} ({t.id}) · {t.zone}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isMyTable
                              ? 'bg-[#8B1E3F] text-white'
                              : 'bg-gray-900 text-white'
                          }`}
                        >
                          {isMyTable ? 'Your Table · آپ کی ٹیبل' : 'Open Call · جو فری ہو OK کرے'}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 mt-0.5">
                        {URDU_ZONES[t.zone] || t.zone}
                      </div>
                      <div className="text-xs font-semibold text-[#8B1E3F] mt-1">
                        {t.waiterCall.reason} · {urReason}
                      </div>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-700 font-mono tabular-nums text-xs font-bold inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatTimer(t.waiterCall.requestedAt)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canManageFloor}
                    onClick={async () => {
                      const res = await apiCall<{
                        waiterId: string;
                        waiterName: string;
                        employeeCode: string;
                        tableLabel: string;
                      }>(
                        `/api/tables/${t.id}/arrived`,
                        'POST',
                        { waiterId: selectedWaiter?.id },
                        `Accepted ${t.label} as ${selectedWaiter?.name} (${
                          selectedWaiter?.employeeCode || selectedWaiter?.id
                        }). Other waiters cleared!`
                      );
                      if (res.ok && res.data) {
                        setLastAcceptedDispatch({
                          tableId: t.id,
                          tableLabel: res.data.tableLabel || t.label,
                          waiterName: res.data.waiterName || selectedWaiter?.name || 'Waiter',
                          employeeCode:
                            res.data.employeeCode ||
                            selectedWaiter?.employeeCode ||
                            selectedWaiter?.id ||
                            '',
                          acceptedAt: Date.now(),
                        });
                      }
                    }}
                    className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      OK · I&apos;m Coming / Arrived ({selectedWaiter?.name} ·{' '}
                      {selectedWaiter?.employeeCode || selectedWaiter?.id})
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {awaitingGuestConfirm.length > 0 && (
          <div className="pt-3 border-t border-gray-100 space-y-2">
            <div className="text-xs font-bold text-gray-700">
              Your Active Dispatch · مہمان کی تصدیق کا انتظار ({awaitingGuestConfirm.length})
            </div>
            {awaitingGuestConfirm.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div>
                    <span className="font-bold text-gray-900">{t.label}</span>
                    <span className="text-sky-900 ml-2 font-semibold">
                      {t.waiterCall.arrivedByStaffName || selectedWaiter?.name}{' '}
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-sky-800 text-white">
                        {t.waiterCall.arrivedByEmployeeCode || selectedWaiter?.employeeCode}
                      </span>
                    </span>
                  </div>
                  <div className="text-[11px] text-sky-800">
                    Alert cleared from other waiters · Guest notified with your Name &amp; ID
                  </div>
                </div>
                <span className="font-mono text-[11px] font-semibold text-sky-700 shrink-0">
                  Pending Yes/No
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Orders on Waiter's Tables (Royal Blue Mobile Orders) */}
      {myPendingOrders.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-600" />
              <span>Mobile Guest Orders ({myPendingOrders.length})</span>
            </h3>
            <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-bold">
              Tap to Accept
            </span>
          </div>
          <div className="space-y-3">
            {myPendingOrders.map((order) => {
              const msgOpen = openMsgOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="rounded-xl border-2 border-blue-500 bg-blue-50/80 overflow-hidden text-xs"
                >
                  <div className="px-3.5 py-2 bg-blue-600 text-white flex items-center justify-between gap-2 font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile Order · {order.tableLabel}</span>
                    </span>
                    <span className="font-mono">{order.orderNumber}</span>
                  </div>
                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-800 font-medium">
                        {order.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                      </span>
                      <span className="font-mono font-extrabold text-blue-900 shrink-0 ml-2">
                        {currency}
                        {order.total}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!hasPermission('orders:accept')}
                        onClick={() =>
                          apiCall(
                            `/api/orders/${order.id}/accept`,
                            'POST',
                            {},
                            `Order ${order.orderNumber} sent to Kitchen.`
                          )
                        }
                        className="flex-1 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept &amp; Kitchen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMsgOrderId((cur) => (cur === order.id ? null : order.id))
                        }
                        className={`px-3 py-2 rounded-lg border font-bold inline-flex items-center gap-1 ${
                          msgOpen
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'bg-white border-blue-300 text-blue-700 hover:bg-blue-100'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Msg</span>
                      </button>
                      <button
                        type="button"
                        disabled={!hasPermission('orders:accept')}
                        onClick={() =>
                          apiCall(`/api/orders/${order.id}/reject`, 'POST', {}, 'Order declined.')
                        }
                        className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:text-red-700"
                        aria-label="Decline order"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {msgOpen && (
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
        </div>
      )}
    </div>
  );
};
