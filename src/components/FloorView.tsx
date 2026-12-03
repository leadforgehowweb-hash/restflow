import React, { useEffect, useMemo, useState } from 'react';
import { Permission, PublicRestaurantState, StaffMember, TableState } from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { StaffPerformanceModal } from './StaffPerformanceModal';
import { ReceiptPayload, ThermalReceiptModal } from './ThermalReceiptModal';
import { FloorMetricsStrip } from './floor/FloorMetricsStrip';
import { FloorTableGrid } from './floor/FloorTableGrid';
import { IncomingOrdersQueue } from './floor/IncomingOrdersQueue';
import { BestWorkersSection } from './floor/BestWorkersSection';
import { TableDetailDrawer } from './floor/TableDetailDrawer';

interface FloorViewProps {
  state: PublicRestaurantState;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  onOpenGuestTable: (tableId: string) => void;
  alertTarget?: {
    tableId?: string;
    orderId?: string;
    kind?: string;
    seq: number;
  } | null;
}

export const FloorView: React.FC<FloorViewProps> = ({
  state,
  hasPermission,
  apiCall,
  onOpenGuestTable,
  alertTarget,
}) => {
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const [receiptPayload, setReceiptPayload] = useState<ReceiptPayload | null>(null);
  const [perfTarget, setPerfTarget] = useState<StaffMember | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!alertTarget) return;
    let targetTableId = alertTarget.tableId;
    if (!targetTableId && alertTarget.orderId) {
      targetTableId = state.orders.find((o) => o.id === alertTarget.orderId)?.tableId;
    }
    if (targetTableId && state.tables.some((t) => t.id === targetTableId)) {
      setSelectedTableId(targetTableId);
    }
  }, [alertTarget?.seq]);

  const currency = state.settings.currency;

  const availableZones = useMemo(() => {
    const base =
      Array.isArray(state.tableZones) && state.tableZones.length > 0
        ? [...state.tableZones]
        : [
            'Main Hall',
            'Family Tables',
            'Just Gents Tables',
            'Just Ladies Tables',
            'Outdoor Tables',
            'Room Tables',
          ];
    for (const t of state.tables) {
      if (t.zone && !base.includes(t.zone)) base.push(t.zone);
    }
    return base;
  }, [state.tableZones, state.tables]);

  const pendingOrders = useMemo(
    () => state.orders.filter((o) => o.status === 'pending_staff'),
    [state.orders]
  );

  const helpTables = useMemo(
    () => state.tables.filter((t) => t.waiterCall.active),
    [state.tables]
  );

  const pendingCheckInTables = useMemo(
    () =>
      state.tables
        .filter((t) => t.guestCheckInRequest?.status === 'pending')
        .sort(
          (a, b) =>
            (a.guestCheckInRequest?.requestedAt || 0) -
            (b.guestCheckInRequest?.requestedAt || 0)
        ),
    [state.tables]
  );

  const requireTableSessionLock = state.settings.requireTableSessionLock !== false;

  const selectedTable: TableState | null = useMemo(
    () => state.tables.find((t) => t.id === selectedTableId) || null,
    [state.tables, selectedTableId]
  );

  const waiters = useMemo(
    () => state.staff.filter((s) => ['waiter', 'manager', 'owner'].includes(s.role)),
    [state.staff]
  );

  const formatTimer = (ms: number | null) => {
    if (!ms) return '00:00';
    const sec = Math.max(0, Math.floor((nowTick - ms) / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const occupiedCount = state.tables.filter((t) => t.status !== 'free').length;

  return (
    <div className="space-y-6">
      <FloorMetricsStrip
        qrOnlineCount={state.tables.filter((t) => t.qrActive).length}
        totalTables={state.tables.length}
        occupiedCount={occupiedCount}
        pendingOrdersCount={pendingOrders.length}
        helpTablesCount={helpTables.length}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <FloorTableGrid
          tables={state.tables}
          orders={state.orders}
          staff={state.staff}
          guestMessages={state.guestMessages}
          availableZones={availableZones}
          occupiedCount={occupiedCount}
          currency={currency}
          requireTableSessionLock={requireTableSessionLock}
          hasPermission={hasPermission}
          apiCall={apiCall}
          formatTimer={formatTimer}
          onSelectTable={setSelectedTableId}
          onOpenGuestTable={onOpenGuestTable}
        />

        <IncomingOrdersQueue
          pendingOrders={pendingOrders}
          helpTables={helpTables}
          pendingCheckInTables={pendingCheckInTables}
          guestMessages={state.guestMessages}
          currency={currency}
          hasPermission={hasPermission}
          apiCall={apiCall}
          formatTimer={formatTimer}
        />
      </div>

      <BestWorkersSection
        state={state}
        nowTick={nowTick}
        currency={currency}
        onSelectStaff={setPerfTarget}
      />

      {selectedTable && (
        <TableDetailDrawer
          selectedTable={selectedTable}
          tables={state.tables}
          orders={state.orders}
          waiters={waiters}
          customers={state.customers || []}
          guestMessages={state.guestMessages}
          availableZones={availableZones}
          currency={currency}
          gstPct={state.settings.gstPct ?? 0}
          serviceChargePct={state.settings.serviceChargePct ?? 0}
          requireTableSessionLock={requireTableSessionLock}
          hasPermission={hasPermission}
          apiCall={apiCall}
          formatTimer={formatTimer}
          onClose={() => setSelectedTableId(null)}
          onSelectTable={setSelectedTableId}
          onOpenGuestTable={onOpenGuestTable}
          onOpenReceipt={setReceiptPayload}
        />
      )}

      {perfTarget && (
        <StaffPerformanceModal
          staff={perfTarget}
          state={state}
          nowTick={nowTick}
          onClose={() => setPerfTarget(null)}
        />
      )}

      {receiptPayload && (
        <ThermalReceiptModal
          payload={receiptPayload}
          settings={state.settings}
          branches={state.branches}
          onClose={() => setReceiptPayload(null)}
        />
      )}
    </div>
  );
};
