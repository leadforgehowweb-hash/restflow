import React, { useMemo, useState } from 'react';
import { BellRing, Check, Clock, UserCheck, Utensils } from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { Order, StaffMember } from '../../types/restaurant';
import { URDU_ZONES } from '../../utils/urduGuestCopy';
import { formatArrivalInfo } from './kdsHelpers';

interface KdsWaiterReadyBarProps {
  isDark: boolean;
  activeKitchenOrders: Order[];
  tableLookup: Record<string, { zone: string; label: string; waiterId: string | null }>;
  staffById: Record<string, StaffMember>;
  nowTick: number;
  canServePickup: boolean;
  apiCall: ApiCallFn;
}

export const KdsWaiterReadyBar: React.FC<KdsWaiterReadyBarProps> = ({
  isDark,
  activeKitchenOrders,
  tableLookup,
  staffById,
  nowTick,
  canServePickup,
  apiCall,
}) => {
  const [waiterFilter, setWaiterFilter] = useState<string>('All');

  const readyPickups = useMemo(() => {
    return activeKitchenOrders
      .filter((order) => {
        if (
          order.orderType === 'takeaway' ||
          order.orderType === 'delivery' ||
          order.tableId === 'TAKEAWAY' ||
          order.tableId === 'DELIVERY'
        ) {
          return false;
        }
        return (
          order.status === 'ready' ||
          (order.status === 'in_kitchen' && order.items.some((i) => i.status === 'ready'))
        );
      })
      .map((order) => {
        const tableInfo = tableLookup[order.tableId];
        const wId = order.waiterId || tableInfo?.waiterId || null;
        const wObj = wId ? staffById[wId] : undefined;
        const waiterName = wObj?.name || order.waiterName || 'Unassigned Waiter';
        const waiterCode = wObj?.employeeCode || order.waiterEmployeeCode || null;
        const waiterKey = wObj?.id || wId || 'unassigned';

        const readyItems = order.items.filter((i) => i.status === 'ready');
        const cookingItems = order.items.filter(
          (i) => i.status === 'preparing' || i.status === 'queued'
        );
        const isFullOrderReady = cookingItems.length === 0 && readyItems.length > 0;
        const latestItemReadyAt = readyItems.reduce(
          (mx, it) => Math.max(mx, it.preparedAt || 0),
          0
        );
        const readySince =
          order.readyAt || latestItemReadyAt || order.acceptedAt || order.createdAt;
        const readyTiming = formatArrivalInfo(readySince, nowTick);

        return {
          order,
          zoneName: tableInfo?.zone || 'Main Hall',
          waiterKey,
          waiterObj: wObj,
          waiterName,
          waiterCode,
          readyItems,
          cookingItems,
          isFullOrderReady,
          readySince,
          readyTiming,
        };
      })
      .sort((a, b) => {
        if (a.isFullOrderReady !== b.isFullOrderReady) return a.isFullOrderReady ? -1 : 1;
        return a.readySince - b.readySince;
      });
  }, [activeKitchenOrders, tableLookup, staffById, nowTick]);

  const waiterBuckets = useMemo(() => {
    const map: Record<string, { key: string; name: string; code: string | null; count: number }> =
      {};
    for (const p of readyPickups) {
      if (!map[p.waiterKey]) {
        map[p.waiterKey] = {
          key: p.waiterKey,
          name: p.waiterName,
          code: p.waiterCode,
          count: 0,
        };
      }
      map[p.waiterKey].count += 1;
    }
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [readyPickups]);

  const visiblePickups = useMemo(() => {
    if (waiterFilter === 'All') return readyPickups;
    return readyPickups.filter((p) => p.waiterKey === waiterFilter);
  }, [readyPickups, waiterFilter]);

  if (readyPickups.length === 0) return null;

  const fullReadyCount = readyPickups.filter((p) => p.isFullOrderReady).length;

  return (
    <div
      className={`rounded-2xl border-2 p-4 space-y-3.5 ${
        isDark
          ? 'bg-emerald-950/35 border-emerald-500/70'
          : 'bg-emerald-50/90 border-emerald-400'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3
              className={`text-sm sm:text-base font-black flex flex-wrap items-center gap-2 ${
                isDark ? 'text-emerald-200' : 'text-emerald-950'
              }`}
            >
              <span>Ready for Waiter Pickup · کچن سے ویٹر پک اپ (ٹیبل پر لے جائیں)</span>
              <span className="font-mono text-xs px-2 py-0.5 rounded-lg bg-emerald-600 text-white">
                {fullReadyCount} Full Ready · {readyPickups.length} Total
              </span>
            </h3>
            <p
              className={`text-xs ${
                isDark ? 'text-emerald-200/80' : 'text-emerald-900/80'
              }`}
            >
              Yahan saaf dikhta hai kis waiter ka kaunsi table ka order ready hai aur table par jane ke liye taiyar hai.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setWaiterFilter('All')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border whitespace-nowrap shrink-0 ${
              waiterFilter === 'All'
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : isDark
                ? 'bg-slate-900 border-slate-700 text-slate-200'
                : 'bg-white border-emerald-200 text-emerald-900'
            }`}
          >
            All Waiters ({readyPickups.length})
          </button>
          {waiterBuckets.map((wb) => (
            <button
              key={wb.key}
              type="button"
              onClick={() => setWaiterFilter((cur) => (cur === wb.key ? 'All' : wb.key))}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                waiterFilter === wb.key
                  ? 'bg-[#8B1E3F] border-[#8B1E3F] text-white'
                  : isDark
                  ? 'bg-slate-900 border-slate-700 text-emerald-200'
                  : 'bg-white border-emerald-200 text-emerald-950'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {wb.name} ({wb.count})
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {visiblePickups.map((p) => {
          const zoneUrdu = URDU_ZONES[p.zoneName] || p.zoneName;
          return (
            <div
              key={`pickup-${p.order.id}`}
              className={`rounded-xl border-2 overflow-hidden flex flex-col justify-between ${
                p.isFullOrderReady
                  ? isDark
                    ? 'bg-slate-900 border-emerald-500'
                    : 'bg-white border-emerald-500'
                  : isDark
                  ? 'bg-slate-900 border-amber-500/70'
                  : 'bg-white border-amber-400'
              }`}
            >
              <div>
                <div
                  className={`px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-extrabold ${
                    p.isFullOrderReady
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {p.isFullOrderReady
                        ? 'ORDER READY FOR TABLE · مکمل آرڈر تیار'
                        : `${p.readyItems.length} DISH READY · کچھ ڈشز تیار`}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {p.readyTiming.arrivalTimeStr} ({p.readyTiming.waitLabel})
                    </span>
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5">
                  {/* Prominent Waiter Badge */}
                  <div
                    className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                      p.waiterKey === 'unassigned'
                        ? isDark
                          ? 'bg-amber-950/50 border-amber-600/60 text-amber-200'
                          : 'bg-amber-50 border-amber-300 text-amber-950'
                        : isDark
                        ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-100'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {p.waiterObj?.photoUrl ? (
                        <img
                          src={p.waiterObj.photoUrl}
                          alt={p.waiterName}
                          className="w-8 h-8 rounded-lg object-cover border border-emerald-400 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-[#8B1E3F] text-white font-black text-xs flex items-center justify-center shrink-0">
                          {p.waiterName
                            .split(' ')
                            .map((w) => w[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wide opacity-75">
                          Assigned Waiter · ذمہ دار ویٹر
                        </div>
                        <div className="text-sm font-black truncate">{p.waiterName}</div>
                      </div>
                    </div>
                    {p.waiterCode ? (
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-gray-900 text-white shrink-0">
                        {p.waiterCode}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-600 text-white shrink-0">
                        Open Pool
                      </span>
                    )}
                  </div>

                  {/* Table + Order Header */}
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-lg font-black">
                        {p.order.tableLabel || p.order.tableId}
                      </span>
                      <span className="ml-2 font-mono text-xs font-bold opacity-75">
                        {p.order.orderNumber}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-bold truncate ${
                        isDark ? 'text-slate-300' : 'text-gray-600'
                      }`}
                    >
                      {p.zoneName} · {zoneUrdu}
                    </span>
                  </div>

                  {/* Ready Items List */}
                  <div className="space-y-1">
                    {p.readyItems.map((it) => (
                      <div
                        key={`ri-${it.id}`}
                        className={`text-xs font-bold flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg ${
                          isDark
                            ? 'bg-slate-950 text-emerald-200 border border-slate-800'
                            : 'bg-gray-50 text-gray-900 border border-gray-200'
                        }`}
                      >
                        <span className="truncate">
                          <span className="font-mono font-black text-emerald-500 mr-1.5">
                            {it.qty}×
                          </span>
                          {it.name} ({it.size})
                        </span>
                        <span className="text-[10px] font-semibold opacity-75 shrink-0">
                          {it.preparedByStaffName || 'Kitchen'}
                        </span>
                      </div>
                    ))}
                  </div>

                  {p.cookingItems.length > 0 && (
                    <div
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                        isDark
                          ? 'bg-amber-950/40 text-amber-300 border border-amber-700/40'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      ⏳ Still Cooking ({p.cookingItems.length}):{' '}
                      {p.cookingItems.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                    </div>
                  )}
                </div>
              </div>

              <div
                className={`p-3 border-t ${
                  isDark ? 'border-slate-800 bg-slate-950/60' : 'border-gray-100 bg-gray-50'
                }`}
              >
                <button
                  type="button"
                  disabled={!canServePickup}
                  onClick={() =>
                    apiCall(
                      `/api/orders/${p.order.id}/waiter-pickup`,
                      'POST',
                      p.waiterObj ? { waiterId: p.waiterObj.id } : {},
                      `${p.order.tableLabel} (${p.order.orderNumber}) handed to ${p.waiterName} & marked served!`
                    )
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    {p.isFullOrderReady
                      ? `Waiter Picked Up / Served · ${p.waiterName}`
                      : `Serve Ready Items (${p.readyItems.length}) · ٹیبل پر دیں`}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
