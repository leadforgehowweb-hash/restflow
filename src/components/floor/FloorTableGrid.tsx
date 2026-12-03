import React, { useMemo, useState } from 'react';
import { Clock, KeyRound, Lock, MessageSquare, Search, ShieldCheck, Smartphone } from 'lucide-react';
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
  const [statusFilter, setStatusFilter] = useState<'all' | 'free' | 'occupied'>('all');
  const [floorPage, setFloorPage] = useState(1);
  const [showAllFloor, setShowAllFloor] = useState(false);

  const freeCount = Math.max(0, tables.length - occupiedCount);

  const formatClockTime = (ms?: number | null) => {
    if (!ms) return '--:--';
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const filteredTables = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return tables.filter((t) => {
      if (zoneFilter !== 'All' && t.zone !== zoneFilter) return false;
      if (statusFilter === 'free' && t.status !== 'free') return false;
      if (statusFilter === 'occupied' && t.status === 'free' && !t.waiterCall.active) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.label.toLowerCase().includes(q) ||
        String(t.number) === q ||
        t.zone.toLowerCase().includes(q) ||
        t.guestGroupLabel.toLowerCase().includes(q)
      );
    });
  }, [tables, zoneFilter, statusFilter, tableSearch]);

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
            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setFloorPage(1);
                }}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === 'all'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                All ({tables.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('free');
                  setFloorPage(1);
                }}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors ${
                  statusFilter === 'free'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${statusFilter === 'free' ? 'bg-white' : 'bg-emerald-500'}`} />
                <span>Khali ({freeCount})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('occupied');
                  setFloorPage(1);
                }}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors ${
                  statusFilter === 'occupied'
                    ? 'bg-[#8B1E3F] text-white shadow-xs'
                    : 'text-[#8B1E3F] hover:bg-rose-50'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${statusFilter === 'occupied' ? 'bg-white' : 'bg-[#8B1E3F]'}`} />
                <span>Full ({occupiedCount})</span>
              </button>
            </div>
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

        {/* Color Status Legend */}
        <div className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-[11px] font-semibold text-gray-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-500 border border-emerald-700" />
            <span>Khali / Free (خالی)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#8B1E3F] border border-rose-900" />
            <span>Full / Seated (پُر)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-blue-600 border border-blue-800" />
            <span>Mobile Order</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-500 border border-amber-700" />
            <span>QR Unlock Req</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-red-600 border border-red-800" />
            <span>Waiter Call</span>
          </span>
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
            ? 'FULL · پُر'
            : 'KHALI · خالی';

          const statusBadgeClass = table.waiterCall.active
            ? 'bg-red-600 text-white'
            : hasPendingUnlock
            ? 'bg-amber-600 text-white'
            : table.status === 'waiting_order'
            ? 'bg-blue-600 text-white'
            : table.status === 'occupied'
            ? 'bg-[#8B1E3F] text-white'
            : 'bg-emerald-600 text-white';

          const cardSurface = table.waiterCall.active
            ? 'border-2 border-red-600 bg-red-100/80 shadow-xs'
            : hasPendingUnlock
            ? 'border-2 border-amber-400 bg-amber-50/90 shadow-xs'
            : table.status === 'waiting_order'
            ? 'border-2 border-blue-500 bg-blue-50/90 shadow-xs'
            : table.status === 'occupied'
            ? 'border-2 border-rose-400 bg-rose-50/85 shadow-xs'
            : 'border-2 border-emerald-400 bg-emerald-50/80';

          return (
            <div
              key={table.id}
              className={`rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors ${cardSurface}`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  onClick={() => onSelectTable(table.id)}
                  className="text-left group focus:outline-none"
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-base font-extrabold text-gray-900 group-hover:text-blue-700">
                      {table.id}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md inline-flex items-center gap-1 ${statusBadgeClass}`}
                    >
                      {table.status === 'waiting_order' && !table.waiterCall.active && (
                        <Smartphone className="w-3 h-3 shrink-0" />
                      )}
                      {hasPendingUnlock && !table.waiterCall.active && (
                        <KeyRound className="w-3 h-3 shrink-0" />
                      )}
                      <span>{statusText}</span>
                    </span>
                    {table.guestAccessLocked && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-700 text-white"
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
                  <div className="text-xs text-gray-600 font-medium mt-0.5">
                    {table.zone} · {table.seats} seats
                  </div>
                </button>

                <button
                  onClick={() => onOpenGuestTable(table.id)}
                  title={`Open Guest Phone View for ${table.label}`}
                  className="p-2 rounded-lg border border-gray-200 bg-white hover:border-[#8B1E3F] hover:text-[#8B1E3F] text-gray-600 transition-colors shrink-0"
                  aria-label={`Launch guest view for ${table.label}`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs space-y-1.5">
                {table.waiterCall.active ? (
                  <div className="text-red-900 font-semibold">
                    {table.waiterCall.reason} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatTimer(table.waiterCall.requestedAt)}
                    </span>
                  </div>
                ) : table.status !== 'free' ? (
                  <>
                    <div className="flex items-center justify-between text-gray-800">
                      <span className="truncate pr-2 font-semibold">{table.guestGroupLabel}</span>
                      <span className="font-mono tabular-nums font-extrabold text-[#8B1E3F]">
                        {currency}
                        {runningTotal}
                      </span>
                    </div>
                    <div className="px-2 py-1 rounded-md bg-white/80 border border-rose-200 text-rose-950 flex items-center justify-between gap-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium truncate">
                        <Clock className="w-3 h-3 text-[#8B1E3F] shrink-0" />
                        <span>Full: {formatClockTime(table.seatedAt)}</span>
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[#8B1E3F] shrink-0">
                        {formatTimer(table.seatedAt)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="px-2 py-1 rounded-md bg-white/85 border border-emerald-200 text-emerald-950 flex items-center justify-between gap-1 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-medium truncate">
                      <Clock className="w-3 h-3 text-emerald-700 shrink-0" />
                      <span>Khali: {formatClockTime(table.vacatedAt)}</span>
                    </span>
                    <span className="font-mono tabular-nums font-bold text-emerald-700 shrink-0">
                      {table.vacatedAt ? `${formatTimer(table.vacatedAt)} ago` : 'Ready'}
                    </span>
                  </div>
                )}

                <div className="text-gray-600 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {waiter ? `Waiter: ${waiter.name.split(' ')[0]}` : 'Unassigned'}
                  </span>
                  {table.tablePin && (
                    <span
                      className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-white text-gray-800 border border-gray-200 shrink-0"
                      title="4-digit Table Code for seated guests"
                    >
                      PIN {table.tablePin}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-black/10 flex items-center justify-between gap-2">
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
