import React, { useMemo, useState } from 'react';
import { KeyRound, Lock, MessageSquare, Search, ShieldCheck, Smartphone } from 'lucide-react';
import { GuestMessage, Order, Permission, StaffMember, TableState } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface FloorTableGridProps {
  tables: TableState[];
  orders: Order[];
  staff: StaffMember[];
  guestMessages?: GuestMessage[];
  availableZones: string[];
  occupiedCount: number;
  currency: string;
  requireTableSessionLock?: boolean;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  formatTimer: (ms: number | null) => string;
  onSelectTable: (tableId: string) => void;
  onOpenGuestTable: (tableId: string) => void;
}

const FLOOR_PAGE_SIZE = 24;

export const FloorTableGrid: React.FC<FloorTableGridProps> = ({
  tables,
  orders,
  staff,
  guestMessages = [],
  availableZones,
  occupiedCount,
  currency,
  requireTableSessionLock = true,
  hasPermission,
  apiCall,
  formatTimer,
  onSelectTable,
  onOpenGuestTable,
}) => {
  const [zoneFilter, setZoneFilter] = useState<string>('All');
  const [tableSearch, setTableSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const [floorPage, setFloorPage] = useState(1);
  const [showAllFloor, setShowAllFloor] = useState(false);

  const filteredTables = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return tables.filter((t) => {
      if (zoneFilter !== 'All' && t.zone !== zoneFilter) return false;
      if (activeOnly && t.status === 'free' && !t.waiterCall.active) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.label.toLowerCase().includes(q) ||
        String(t.number) === q ||
        t.zone.toLowerCase().includes(q) ||
        t.guestGroupLabel.toLowerCase().includes(q)
      );
    });
  }, [tables, zoneFilter, activeOnly, tableSearch]);

  const totalFloorPages = Math.max(1, Math.ceil(filteredTables.length / FLOOR_PAGE_SIZE));
  const safeFloorPage = Math.min(floorPage, totalFloorPages);
  const visibleFloorTables = useMemo(() => {
    if (showAllFloor) return filteredTables;
    const start = (safeFloorPage - 1) * FLOOR_PAGE_SIZE;
    return filteredTables.slice(start, start + FLOOR_PAGE_SIZE);
  }, [filteredTables, showAllFloor, safeFloorPage]);

  return (
    <div className="xl:col-span-2 bg-white border border-gray-200 rounded-xl p-5 space-y-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Floor Live View ({filteredTables.length} of {tables.length} Tables)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Tap any table to inspect QR code, assign waiter, change section, or settle bill.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={tableSearch}
                onChange={(e) => {
                  setTableSearch(e.target.value);
                  setFloorPage(1);
                }}
                placeholder="Search T1–T200..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 text-xs w-44"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveOnly((v) => !v);
                setFloorPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                activeOnly
                  ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              Active Only ({occupiedCount})
            </button>
            {hasPermission('menu:edit') && (
              <button
                type="button"
                onClick={() =>
                  apiCall(
                    '/api/settings/table-lock',
                    'POST',
                    { enabled: !requireTableSessionLock },
                    !requireTableSessionLock
                      ? 'Anti-Fake QR Table Lock enabled for all tables.'
                      : 'QR Table Lock turned off (open QR ordering).'
                  )
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                  requireTableSessionLock
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                }`}
                title="Require table seating approval or 4-digit table code for QR guests"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>QR Lock: {requireTableSessionLock ? 'ON' : 'OFF'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-gray-100 rounded-lg">
          {['All', ...availableZones].map((z) => {
            const count =
              z === 'All' ? tables.length : tables.filter((t) => t.zone === z).length;
            return (
              <button
                key={z}
                onClick={() => {
                  setZoneFilter(z);
                  setFloorPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  zoneFilter === z
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {z} ({count})
              </button>
            );
          })}
        </div>

        {filteredTables.length > FLOOR_PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-gray-500">
              Showing{' '}
              <strong className="text-gray-900">
                {showAllFloor
                  ? `1–${filteredTables.length}`
                  : `${(safeFloorPage - 1) * FLOOR_PAGE_SIZE + 1}–${Math.min(
                      safeFloorPage * FLOOR_PAGE_SIZE,
                      filteredTables.length
                    )}`}
              </strong>{' '}
              of {filteredTables.length}
            </span>
            <div className="flex items-center gap-1.5">
              {!showAllFloor && (
                <>
                  <button
                    type="button"
                    disabled={safeFloorPage <= 1}
                    onClick={() => setFloorPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded border border-gray-200 bg-white font-semibold disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="px-2 font-mono text-[11px] text-gray-700">
                    Page {safeFloorPage} / {totalFloorPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeFloorPage >= totalFloorPages}
                    onClick={() => setFloorPage((p) => Math.min(totalFloorPages, p + 1))}
                    className="px-2.5 py-1 rounded border border-gray-200 bg-white font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowAllFloor((v) => !v)}
                className="px-2.5 py-1 rounded border border-gray-200 bg-gray-100 hover:bg-gray-200 font-semibold text-gray-800"
              >
                {showAllFloor ? 'Show 24 / Page' : `Show All (${filteredTables.length})`}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {visibleFloorTables.map((table) => {
          const waiter = staff.find((s) => s.id === table.assignedWaiterId);
          const tableOrders = orders.filter(
            (o) =>
              o.tableId === table.id &&
              o.sessionId === table.currentSessionId &&
              o.status !== 'rejected'
          );
          const runningTotal = tableOrders.reduce((s, o) => s + o.total, 0);

          const sessionMsgCount = guestMessages.filter(
            (m) => m.tableId === table.id && m.sessionId === table.currentSessionId
          ).length;

          const hasPendingUnlock = table.guestCheckInRequest?.status === 'pending';

          const statusText = table.waiterCall.active
            ? 'Needs help'
            : hasPendingUnlock
            ? 'Unlock Req'
            : table.status === 'waiting_order'
            ? 'Mobile Order'
            : table.status === 'occupied'
            ? 'Occupied'
            : 'Free';

          const statusTextColor = table.waiterCall.active
            ? 'text-red-700'
            : hasPendingUnlock
            ? 'text-amber-700 font-bold'
            : table.status === 'waiting_order'
            ? 'text-blue-700 font-bold'
            : table.status === 'occupied'
            ? 'text-gray-800'
            : 'text-emerald-700';

          const cardSurface = table.waiterCall.active
            ? 'border-red-300 bg-red-50/40'
            : hasPendingUnlock
            ? 'border-2 border-amber-400 bg-amber-50/70 shadow-xs'
            : table.status === 'waiting_order'
            ? 'border-2 border-blue-500 bg-blue-50/80 shadow-xs'
            : table.status === 'occupied'
            ? 'border-gray-200 bg-white'
            : 'border-gray-200 bg-gray-50/40';

          return (
            <div
              key={table.id}
              className={`border rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors ${cardSurface}`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  onClick={() => onSelectTable(table.id)}
                  className="text-left group focus:outline-none"
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-base font-bold text-gray-900 group-hover:text-blue-700">
                      {table.id}
                    </span>
                    <span className="text-xs text-gray-400">·</span>
                    <span className={`text-xs font-semibold inline-flex items-center gap-1 ${statusTextColor}`}>
                      {table.status === 'waiting_order' && !table.waiterCall.active && (
                        <Smartphone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      )}
                      {hasPendingUnlock && !table.waiterCall.active && (
                        <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                      <span>{statusText}</span>
                    </span>
                    {table.guestAccessLocked && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-600 text-white"
                        title="Guest QR paused/locked by staff"
                      >
                        <Lock className="w-2.5 h-2.5" />
                        <span>Paused</span>
                      </span>
                    )}
                    {sessionMsgCount > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-600 text-white"
                        title={`${sessionMsgCount} message(s) sent`}
                      >
                        <MessageSquare className="w-2.5 h-2.5" />
                        <span>{sessionMsgCount}</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {table.zone} · {table.seats} seats
                  </div>
                </button>

                <button
                  onClick={() => onOpenGuestTable(table.id)}
                  title={`Open Guest Phone View for ${table.label}`}
                  className="p-2 rounded-lg border border-gray-200 bg-white hover:border-[#8B1E3F] hover:text-[#8B1E3F] text-gray-600 transition-colors"
                  aria-label={`Launch guest view for ${table.label}`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs space-y-1">
                {table.waiterCall.active ? (
                  <div className="text-red-800 font-medium">
                    {table.waiterCall.reason} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatTimer(table.waiterCall.requestedAt)}
                    </span>
                  </div>
                ) : table.status !== 'free' ? (
                  <div className="flex items-center justify-between text-gray-600">
                    <span className="truncate pr-2">{table.guestGroupLabel}</span>
                    <span className="font-mono tabular-nums font-semibold text-gray-900">
                      {currency}
                      {runningTotal}
                    </span>
                  </div>
                ) : (
                  <div className="text-gray-400">QR Live · Ready for guests</div>
                )}

                <div className="text-gray-500 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {waiter ? `Waiter: ${waiter.name.split(' ')[0]}` : 'Unassigned'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {table.tablePin && (
                      <span
                        className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 border border-gray-200"
                        title="4-digit Table Code for seated guests"
                      >
                        PIN {table.tablePin}
                      </span>
                    )}
                    {table.seatedAt && (
                      <span className="font-mono tabular-nums text-[11px]">
                        {formatTimer(table.seatedAt)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                {table.waiterCall.active && hasPermission('floor:manage') ? (
                  <button
                    onClick={() =>
                      apiCall(
                        `/api/tables/${table.id}/arrived`,
                        'POST',
                        {},
                        `Marked waiter arrived at ${table.label}.`
                      )
                    }
                    className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
                  >
                    Mark Waiter Arrived
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onSelectTable(table.id)}
                      className="flex-1 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700"
                    >
                      Manage
                    </button>
                    <button
                      onClick={() => onOpenGuestTable(table.id)}
                      className="flex-1 py-1.5 rounded-lg bg-[#8B1E3F]/10 hover:bg-[#8B1E3F]/15 text-xs font-semibold text-[#8B1E3F]"
                    >
                      Guest QR
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
