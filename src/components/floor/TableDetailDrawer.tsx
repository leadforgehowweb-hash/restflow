import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  BellRing,
  Check,
  Clock,
  ExternalLink,
  KeyRound,
  Lock,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Unlock,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CustomerProfile,
  GuestMessage,
  Order,
  PaymentMethod,
  PaymentRecord,
  Permission,
  StaffMember,
  TableState,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { buildTableGuestUrl } from '../../utils/qrUrl';
import { QrCodeSvg } from '../QrCodeSvg';
import { ReceiptPayload } from '../ThermalReceiptModal';
import { GuestMessageComposer } from './GuestMessageComposer';

interface TableDetailDrawerProps {
  selectedTable: TableState;
  tables: TableState[];
  orders: Order[];
  waiters: StaffMember[];
  customers: CustomerProfile[];
  guestMessages?: GuestMessage[];
  availableZones: string[];
  currency: string;
  gstPct: number;
  serviceChargePct: number;
  requireTableSessionLock?: boolean;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  formatTimer: (ms: number | null) => string;
  onClose: () => void;
  onSelectTable: (tableId: string) => void;
  onOpenGuestTable: (tableId: string) => void;
  onOpenReceipt: (payload: ReceiptPayload) => void;
}

export const TableDetailDrawer: React.FC<TableDetailDrawerProps> = ({
  selectedTable,
  tables,
  orders,
  waiters,
  customers,
  guestMessages = [],
  availableZones,
  currency,
  gstPct,
  serviceChargePct,
  requireTableSessionLock = true,
  hasPermission,
  apiCall,
  formatTimer,
  onClose,
  onSelectTable,
  onOpenGuestTable,
  onOpenReceipt,
}) => {
  const [walkInGroup, setWalkInGroup] = useState('Walk-in Party');
  const [walkInCount, setWalkInCount] = useState(2);
  const [staffTipPct, setStaffTipPct] = useState(10);
  const [staffDiscountPct, setStaffDiscountPct] = useState(0);
  const [staffPayMethod, setStaffPayMethod] = useState<PaymentMethod>('Card');
  const [transferTargetId, setTransferTargetId] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);

  const selectedTableOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.tableId === selectedTable.id &&
          o.sessionId === selectedTable.currentSessionId &&
          o.status !== 'rejected'
      ),
    [orders, selectedTable]
  );

  const selectedTablePendingOrders = useMemo(
    () => selectedTableOrders.filter((o) => o.status === 'pending_staff'),
    [selectedTableOrders]
  );

  const selectedTableBill = useMemo(
    () => selectedTableOrders.reduce((sum, o) => sum + o.total, 0),
    [selectedTableOrders]
  );

  const matchedCustomer = useMemo(() => {
    const clean = customerPhone.replace(/\D/g, '');
    if (clean.length < 4) return null;
    return (
      customers.find((c) => c.phone.replace(/\D/g, '').endsWith(clean.slice(-8))) || null
    );
  }, [customerPhone, customers]);

  const estDiscount = Math.round(selectedTableBill * (staffDiscountPct / 100));
  const estNetFood = Math.max(0, selectedTableBill - estDiscount);
  const estGst = Math.round(estNetFood * (gstPct / 100));
  const estService = Math.round(estNetFood * (serviceChargePct / 100));
  const estTip = Math.round(estNetFood * (staffTipPct / 100));
  const estLoyaltyDiscount = matchedCustomer
    ? Math.min(Math.max(0, redeemPoints), matchedCustomer.loyaltyPoints, estNetFood)
    : 0;
  const estGrandTotal = Math.max(
    0,
    estNetFood + estGst + estService + estTip - estLoyaltyDiscount
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="w-full max-w-md bg-white h-full overflow-y-auto border-l border-gray-200 p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-gray-200 pb-4">
          <div>
            <div className="text-xs text-gray-500">
              {selectedTable.zone} · {selectedTable.seats} seats
            </div>
            <h3 className="text-lg font-bold text-gray-900">{selectedTable.label}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
            aria-label="Close table drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Table Occupancy & Timing Status */}
        <div
          className={`rounded-xl p-3.5 border-2 flex items-center justify-between gap-3 ${
            selectedTable.status === 'free'
              ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
              : 'bg-rose-50 border-rose-400 text-rose-950'
          }`}
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md ${
                  selectedTable.status === 'free'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#8B1E3F] text-white'
                }`}
              >
                {selectedTable.status === 'free' ? 'KHALI · خالی' : 'FULL · پُر'}
              </span>
              <span className="text-xs font-bold">
                {selectedTable.status === 'free'
                  ? 'Table is Free'
                  : `${selectedTable.guestGroupLabel} (${selectedTable.guestCount} guests)`}
              </span>
            </div>
            <div className="text-[11px] opacity-85 flex items-center gap-1.5">
              <Clock className="w-3 h-3 shrink-0" />
              {selectedTable.status === 'free' ? (
                <span>
                  Khali since:{' '}
                  {selectedTable.vacatedAt
                    ? new Date(selectedTable.vacatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Ready'}
                </span>
              ) : (
                <span>
                  Full since:{' '}
                  {selectedTable.seatedAt
                    ? new Date(selectedTable.seatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Active'}
                </span>
              )}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase tracking-wide opacity-75">
              {selectedTable.status === 'free' ? 'Empty Duration' : 'Seated Duration'}
            </div>
            <div className="text-base font-extrabold font-mono tabular-nums">
              {selectedTable.status === 'free'
                ? formatTimer(selectedTable.vacatedAt ?? null)
                : formatTimer(selectedTable.seatedAt)}
            </div>
          </div>
        </div>

        {/* Active Waiter Call inside Drawer */}
        {selectedTable.waiterCall.active && (
          <div className="p-3.5 rounded-xl border-2 border-red-400 bg-red-50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-red-900">
                <BellRing className="w-4 h-4 text-red-600 shrink-0" />
                <span>Waiter Call Active: {selectedTable.waiterCall.reason}</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-red-700">
                {formatTimer(selectedTable.waiterCall.requestedAt)}
              </span>
            </div>
            <button
              type="button"
              disabled={!hasPermission('floor:manage')}
              onClick={() =>
                apiCall(
                  `/api/tables/${selectedTable.id}/arrived`,
                  'POST',
                  {},
                  `Marked waiter arrived at ${selectedTable.label}.`
                )
              }
              className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-40"
            >
              Mark Waiter Arrived
            </button>
          </div>
        )}

        {/* Pending Mobile Orders inside Drawer */}
        {selectedTablePendingOrders.length > 0 && (
          <div className="space-y-2.5">
            {selectedTablePendingOrders.map((ord) => (
              <div
                key={`drawer-pend-${ord.id}`}
                className="rounded-xl border-2 border-blue-500 bg-blue-50/85 overflow-hidden"
              >
                <div className="px-3.5 py-2 bg-blue-600 text-white flex items-center justify-between text-xs font-extrabold">
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Pending Mobile Order {ord.orderNumber}</span>
                  </span>
                  <span className="font-mono">
                    {currency}
                    {ord.total}
                  </span>
                </div>
                <div className="p-3 space-y-2">
                  <div className="text-xs text-gray-800 space-y-0.5">
                    {ord.items.map((it) => (
                      <div key={it.id} className="flex justify-between">
                        <span className="font-medium">
                          {it.name} ({it.size}) ×{it.qty}
                        </span>
                        <span className="text-blue-700 font-semibold">{it.station}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!hasPermission('orders:accept')}
                      onClick={() =>
                        apiCall(
                          `/api/orders/${ord.id}/accept`,
                          'POST',
                          {},
                          `${ord.orderNumber} sent to Kitchen Display.`
                        )
                      }
                      className="flex-1 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept &amp; Kitchen</span>
                    </button>
                    <button
                      type="button"
                      disabled={!hasPermission('orders:accept')}
                      onClick={() =>
                        apiCall(`/api/orders/${ord.id}/reject`, 'POST', {}, 'Order declined.')
                      }
                      className="px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-gray-600 disabled:opacity-40"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border border-gray-200 rounded-xl p-4 flex items-center gap-4 bg-[#FAFAFB]">
          <QrCodeSvg
            value={buildTableGuestUrl(selectedTable.id)}
            size={112}
            className="shrink-0 rounded-lg border border-gray-200"
          />
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900">
              <QrCode className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>Live Table Website</span>
            </div>
            <p className="text-[11px] text-gray-500">
              Guests scan to view menu, order, play games, or pay.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const id = selectedTable.id;
                  onClose();
                  onOpenGuestTable(id);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open Guest Phone</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table QR Security & Anti-Fake Control */}
        <div className="border border-gray-200 rounded-xl p-4 bg-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
              <ShieldCheck className="w-4 h-4 text-[#8B1E3F]" />
              <span>Table QR Lock &amp; Anti-Fake Control</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                !requireTableSessionLock
                  ? 'bg-amber-100 text-amber-800'
                  : selectedTable.guestAccessLocked
                  ? 'bg-red-100 text-red-700'
                  : selectedTable.status === 'free'
                  ? 'bg-gray-100 text-gray-700'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {!requireTableSessionLock
                ? 'Lock Off'
                : selectedTable.guestAccessLocked
                ? 'Paused'
                : selectedTable.status === 'free'
                ? 'Locked (Free)'
                : 'Seated Active'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 border border-gray-200">
            <div>
              <div className="text-[11px] text-gray-500">
                Current Table Code (give to seated guest)
              </div>
              <div className="text-xl font-extrabold font-mono tracking-widest text-gray-900 flex items-center gap-2 mt-0.5">
                <KeyRound className="w-4 h-4 text-[#8B1E3F]" />
                <span>{selectedTable.tablePin || '----'}</span>
              </div>
            </div>
            <div className="text-right text-[11px] text-gray-500">
              <div>Lock Epoch</div>
              <div className="font-mono font-bold text-gray-800">
                #{selectedTable.guestAccessEpoch || 1}
              </div>
            </div>
          </div>

          {selectedTable.guestCheckInRequest?.status === 'pending' && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 space-y-2">
              <div className="text-xs font-bold text-amber-950">
                Guest asking to unlock {selectedTable.label} (
                {selectedTable.guestCheckInRequest.guestCount} guests)
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!hasPermission('floor:manage')}
                  onClick={() =>
                    apiCall(
                      `/api/tables/${selectedTable.id}/checkin-decision`,
                      'POST',
                      { approve: true },
                      `${selectedTable.label} approved for seated guest.`
                    )
                  }
                  className="flex-1 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve &amp; Seat</span>
                </button>
                <button
                  type="button"
                  disabled={!hasPermission('floor:manage')}
                  onClick={() =>
                    apiCall(
                      `/api/tables/${selectedTable.id}/checkin-decision`,
                      'POST',
                      { approve: false },
                      `Declined empty table unlock for ${selectedTable.label}.`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Decline</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!hasPermission('floor:manage')}
              onClick={() =>
                apiCall(
                  `/api/tables/${selectedTable.id}/rotate-lock`,
                  'POST',
                  { lockOnly: false },
                  `New PIN generated for ${selectedTable.label}; old guest phones locked out.`
                )
              }
              className="py-2 px-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-bold text-gray-800 inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>New Code / Kick Old</span>
            </button>
            <button
              type="button"
              disabled={!hasPermission('floor:manage')}
              onClick={() =>
                apiCall(
                  `/api/tables/${selectedTable.id}/rotate-lock`,
                  'POST',
                  selectedTable.guestAccessLocked
                    ? { unlock: true }
                    : { lockOnly: true },
                  selectedTable.guestAccessLocked
                    ? `${selectedTable.label} QR resumed.`
                    : `${selectedTable.label} QR paused & old phones locked.`
                )
              }
              className={`py-2 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                selectedTable.guestAccessLocked
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'border border-red-200 bg-red-50 hover:bg-red-100 text-red-700'
              }`}
            >
              {selectedTable.guestAccessLocked ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Resume QR</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Pause / Lock QR</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[10px] text-gray-500">
            Freeing or paying a table automatically changes this code and blocks previously scanned phones from ordering at home.
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold text-gray-900">Seating &amp; Waiter Assignment</h4>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-xs text-gray-500 block mb-1">Table Section / Category</label>
              <select
                disabled={!hasPermission('floor:manage') && !hasPermission('menu:edit')}
                value={selectedTable.zone}
                onChange={(e) =>
                  apiCall(
                    `/api/tables/${selectedTable.id}`,
                    'PATCH',
                    { zone: e.target.value },
                    `${selectedTable.label} moved to ${e.target.value}.`
                  )
                }
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white disabled:bg-gray-50"
              >
                {availableZones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Seats</label>
              <select
                disabled={!hasPermission('floor:manage') && !hasPermission('menu:edit')}
                value={selectedTable.seats}
                onChange={(e) =>
                  apiCall(
                    `/api/tables/${selectedTable.id}`,
                    'PATCH',
                    { seats: Number(e.target.value) },
                    `Updated ${selectedTable.label} seats.`
                  )
                }
                className="w-full text-xs font-mono border border-gray-200 rounded-lg px-2 py-2 bg-white disabled:bg-gray-50"
              >
                {[2, 4, 6, 8, 10, 12].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-gray-500 block">Assigned Waiter</label>
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-gray-400" />
              <select
                disabled={!hasPermission('floor:manage')}
                value={selectedTable.assignedWaiterId || ''}
                onChange={(e) =>
                  apiCall(
                    `/api/tables/${selectedTable.id}`,
                    'PATCH',
                    { assignedWaiterId: e.target.value || null },
                    'Waiter updated.'
                  )
                }
                className="flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white disabled:bg-gray-50"
              >
                <option value="">Unassigned</option>
                {waiters.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedTable.status === 'free' ? (
            <div className="p-3.5 border border-gray-200 rounded-xl space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">Party Name</label>
                  <input
                    value={walkInGroup}
                    onChange={(e) => setWalkInGroup(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">Guests</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={walkInCount}
                    onChange={(e) => setWalkInCount(Number(e.target.value))}
                    className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-1.5"
                  />
                </div>
              </div>
              <button
                disabled={!hasPermission('floor:manage')}
                onClick={() =>
                  apiCall(
                    `/api/tables/${selectedTable.id}`,
                    'PATCH',
                    {
                      status: 'occupied',
                      guestCount: walkInCount,
                      guestGroupLabel: walkInGroup,
                    },
                    `Seated ${walkInGroup} at ${selectedTable.label}.`
                  )
                }
                className="w-full py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Seat Party Now</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs">
              <div>
                <div className="font-semibold text-gray-900">
                  {selectedTable.guestGroupLabel} ({selectedTable.guestCount} guests)
                </div>
                <div className="text-gray-500 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3" />
                  <span>Seated {formatTimer(selectedTable.seatedAt)}</span>
                </div>
              </div>
              <button
                disabled={!hasPermission('floor:manage')}
                onClick={() =>
                  apiCall(
                    `/api/tables/${selectedTable.id}`,
                    'PATCH',
                    { status: 'free' },
                    `${selectedTable.label} cleared and marked free.`
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
              >
                Free Table
              </button>
            </div>
          )}

          {selectedTable.status !== 'free' && (
            <div className="p-3.5 border border-gray-200 rounded-xl bg-gray-50/70 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#8B1E3F]" />
                <span>Move / Merge Table · ٹیبل تبدیل یا ضم کریں</span>
              </div>
              <select
                value={transferTargetId}
                onChange={(e) => setTransferTargetId(e.target.value)}
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
              >
                <option value="">Select destination table...</option>
                {tables
                  .filter((t) => t.id !== selectedTable.id)
                  .slice(0, 80)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} · {t.zone} ({t.status === 'free' ? 'Free' : 'Occupied'})
                    </option>
                  ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!hasPermission('floor:manage') || !transferTargetId}
                  onClick={async () => {
                    const res = await apiCall(
                      '/api/tables/transfer',
                      'POST',
                      { fromTableId: selectedTable.id, toTableId: transferTargetId, mode: 'move' },
                      `Moved ${selectedTable.label} to ${transferTargetId}.`
                    );
                    if (res.ok) {
                      onSelectTable(transferTargetId);
                      setTransferTargetId('');
                    }
                  }}
                  className="py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-xs font-semibold text-gray-800 disabled:opacity-40"
                >
                  Move Session
                </button>
                <button
                  type="button"
                  disabled={!hasPermission('floor:manage') || !transferTargetId}
                  onClick={async () => {
                    const res = await apiCall(
                      '/api/tables/transfer',
                      'POST',
                      { fromTableId: selectedTable.id, toTableId: transferTargetId, mode: 'merge' },
                      `Merged ${selectedTable.label} orders into ${transferTargetId}.`
                    );
                    if (res.ok) {
                      onSelectTable(transferTargetId);
                      setTransferTargetId('');
                    }
                  }}
                  className="py-2 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold disabled:opacity-40"
                >
                  Merge Bills
                </button>
              </div>
            </div>
          )}
        </div>

        <GuestMessageComposer
          tableId={selectedTable.id}
          tableLabel={selectedTable.label}
          sessionId={selectedTable.currentSessionId}
          orderId={selectedTableOrders[0]?.id || null}
          orderNumber={selectedTableOrders[0]?.orderNumber || null}
          guestMessages={guestMessages}
          apiCall={apiCall}
        />

        <div className="space-y-3 pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-gray-900">Table Bill &amp; POS Checkout</h4>
            <div className="flex items-center gap-2">
              {selectedTableOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenReceipt({
                      kind: 'kot',
                      order: selectedTableOrders[selectedTableOrders.length - 1],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-[11px] font-semibold text-gray-700 inline-flex items-center gap-1"
                >
                  <Printer className="w-3 h-3" />
                  <span>80mm KOT</span>
                </button>
              )}
              <span className="text-sm font-bold font-mono tabular-nums text-gray-900">
                {currency}
                {selectedTableBill}
              </span>
            </div>
          </div>

          {selectedTableOrders.length === 0 ? (
            <p className="text-xs text-gray-500">No active orders on this table.</p>
          ) : (
            <div className="space-y-3">
              <div className="max-h-36 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl px-3">
                {selectedTableOrders.flatMap((o) => o.items).map((item) => (
                  <div key={item.id} className="py-2 flex justify-between text-xs">
                    <span className="text-gray-700">
                      {item.name} ({item.size}) ×{item.qty}
                    </span>
                    <span className="font-mono tabular-nums font-semibold">
                      {currency}
                      {item.lineTotal}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl border border-gray-200 bg-[#FAFAFB] space-y-2">
                <div className="text-[11px] font-bold text-gray-700 flex items-center justify-between">
                  <span>Customer Loyalty / WhatsApp Bill</span>
                  {matchedCustomer && (
                    <span className="text-emerald-700 font-mono">
                      {matchedCustomer.name} · {matchedCustomer.loyaltyPoints} pts
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
                  />
                  <input
                    value={customerName || matchedCustomer?.name || ''}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer Name (opt)"
                    className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
                  />
                </div>
                {matchedCustomer && matchedCustomer.loyaltyPoints > 0 && (
                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="text-gray-600">Redeem Points (1 pt = {currency}1):</span>
                    <input
                      type="number"
                      min={0}
                      max={matchedCustomer.loyaltyPoints}
                      value={redeemPoints}
                      onChange={(e) => setRedeemPoints(Number(e.target.value))}
                      className="w-24 text-xs font-mono border border-gray-200 rounded px-2 py-1 bg-white text-right"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">Tip %</label>
                  <select
                    value={staffTipPct}
                    onChange={(e) => setStaffTipPct(Number(e.target.value))}
                    className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
                  >
                    <option value={0}>0% Tip</option>
                    <option value={5}>5% Tip</option>
                    <option value={10}>10% Tip</option>
                    <option value={15}>15% Tip</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">
                    Comp Discount %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    disabled={!hasPermission('billing:discount')}
                    value={staffDiscountPct}
                    onChange={(e) => setStaffDiscountPct(Number(e.target.value))}
                    className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 disabled:bg-gray-50"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl border border-gray-200 bg-gray-50 text-[11px] space-y-1">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal (after {staffDiscountPct}% disc)</span>
                  <span className="font-mono">{currency}{estNetFood}</span>
                </div>
                {gstPct > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>GST ({gstPct}%)</span>
                    <span className="font-mono">+{currency}{estGst}</span>
                  </div>
                )}
                {serviceChargePct > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Service Charge ({serviceChargePct}%)</span>
                    <span className="font-mono">+{currency}{estService}</span>
                  </div>
                )}
                {estTip > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Staff Tip ({staffTipPct}%)</span>
                    <span className="font-mono">+{currency}{estTip}</span>
                  </div>
                )}
                {estLoyaltyDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Loyalty Points Redeemed</span>
                    <span className="font-mono">-{currency}{estLoyaltyDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs font-extrabold text-gray-900 border-t border-gray-200 pt-1.5 mt-1">
                  <span>Grand Total</span>
                  <span className="font-mono">{currency}{estGrandTotal}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-gray-500 block mb-1">Payment Method</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Card', 'JazzCash', 'Cash', 'Bank Transfer'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setStaffPayMethod(m)}
                      className={`py-2 px-1 rounded-lg text-[11px] font-semibold border ${
                        staffPayMethod === m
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
                disabled={!hasPermission('billing:pay')}
                onClick={async () => {
                  const res = await apiCall<{ payment?: PaymentRecord }>(
                    '/api/billing/staff-pay',
                    'POST',
                    {
                      tableId: selectedTable.id,
                      tipPct: staffTipPct,
                      customDiscountPct: staffDiscountPct,
                      splitWays: 1,
                      method: staffPayMethod,
                      customerPhone: customerPhone.trim() || undefined,
                      customerName:
                        (customerName || matchedCustomer?.name || '').trim() || undefined,
                      redeemPoints: estLoyaltyDiscount,
                    },
                    `Bill settled for ${selectedTable.label}.`
                  );
                  if (res.ok) {
                    if (res.data?.payment) {
                      onOpenReceipt({ kind: 'bill', payment: res.data.payment });
                    }
                    setCustomerPhone('');
                    setCustomerName('');
                    setRedeemPoints(0);
                    onClose();
                  }
                }}
                className="w-full min-h-[40px] rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Settle &amp; Print 80mm Receipt ({currency}{estGrandTotal})</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
