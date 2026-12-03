import React from 'react';
import { Check, ChefHat, Clock, Smartphone } from 'lucide-react';
import { KitchenStation, Order, OrderItem, StaffMember } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { URDU_STATIONS, URDU_ZONES } from '../../utils/urduGuestCopy';
import {
  KdsDishMeta,
  ResolvedChefOwner,
  STATIONS,
  STATION_META,
  TableTicketEntry,
  formatArrivalInfo,
  getCountdown,
} from './kdsHelpers';
import { KdsDishRow } from './KdsDishPhoto';

interface KdsTicketCardProps {
  entry: TableTicketEntry;
  forcedStation?: KitchenStation;
  isDark: boolean;
  largeDisplay: boolean;
  canBump: boolean;
  canConfigureTimer: boolean;
  chefs: StaffMember[];
  staffById: Record<string, StaffMember>;
  menuLookup: Record<string, KdsDishMeta>;
  tableLookup: Record<string, { zone: string; label: string; waiterId: string | null }>;
  stationFilter: 'All' | KitchenStation;
  chefFilter: string;
  resolveItemChef: (item: OrderItem) => ResolvedChefOwner;
  onAdvanceItem: (orderId: string, item: OrderItem) => void;
  onReassignItemChef: (orderId: string, itemId: string, newChefId: string) => void;
  apiCall: ApiCallFn;
}

export const KdsTicketCard: React.FC<KdsTicketCardProps> = ({
  entry,
  forcedStation,
  isDark,
  largeDisplay,
  canBump,
  canConfigureTimer,
  chefs,
  staffById,
  menuLookup,
  tableLookup,
  stationFilter,
  chefFilter,
  resolveItemChef,
  onAdvanceItem,
  onReassignItemChef,
  apiCall,
}) => {
  const { order, visibleItems, countdown, arrival, queueRank, allVisibleReady } = entry;
  const tableInfo = tableLookup[order.tableId];
  const zoneName = tableInfo?.zone || 'Main Hall';
  const zoneUrdu = URDU_ZONES[zoneName] || zoneName;
  const resolvedWaiterId = order.waiterId || tableInfo?.waiterId || null;
  const waiterObj = resolvedWaiterId ? staffById[resolvedWaiterId] : undefined;
  const waiterName = waiterObj?.name || order.waiterName || null;
  const waiterCode = waiterObj?.employeeCode || order.waiterEmployeeCode || null;
  const completedItemsCount = visibleItems.filter((i) => i.status === 'ready').length;

  const chefGroupsMap: Record<
    string,
    {
      chefId: string;
      chefName: string;
      items: OrderItem[];
      readyCount: number;
      cookingCount: number;
    }
  > = {};

  for (const item of visibleItems) {
    const owner = resolveItemChef(item);
    if (!chefGroupsMap[owner.chefId]) {
      chefGroupsMap[owner.chefId] = {
        chefId: owner.chefId,
        chefName: owner.chefName,
        items: [],
        readyCount: 0,
        cookingCount: 0,
      };
    }
    chefGroupsMap[owner.chefId].items.push(item);
    if (item.status === 'ready') chefGroupsMap[owner.chefId].readyCount += 1;
    if (item.status === 'preparing') chefGroupsMap[owner.chefId].cookingCount += 1;
  }

  const chefGroups = Object.values(chefGroupsMap).sort((a, b) => {
    const aDone = a.readyCount === a.items.length ? 1 : 0;
    const bDone = b.readyCount === b.items.length ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return a.chefName.localeCompare(b.chefName);
  });

  const headerTheme = allVisibleReady
    ? 'bg-teal-600 text-white'
    : countdown.overdue
    ? 'bg-rose-600 text-white'
    : countdown.warning
    ? 'bg-amber-500 text-slate-950'
    : 'bg-emerald-600 text-white';

  const statusBadgeText = allVisibleReady
    ? 'READY TO SERVE · تیار ہے'
    : countdown.overdue
    ? 'OVERDUE · وقت ختم'
    : countdown.warning
    ? 'HURRY UP · جلدی کریں'
    : 'ON TIME · وقت باقی';

  const progressBarColor = allVisibleReady
    ? 'bg-teal-400'
    : countdown.overdue
    ? 'bg-rose-500'
    : countdown.warning
    ? 'bg-amber-400'
    : 'bg-emerald-400';

  const cardSurface = isDark
    ? allVisibleReady
      ? 'bg-slate-900 border-teal-500/60'
      : countdown.overdue
      ? 'bg-slate-900 border-rose-500/70'
      : 'bg-slate-900 border-slate-700'
    : allVisibleReady
    ? 'bg-white border-teal-400'
    : countdown.overdue
    ? 'bg-white border-rose-400'
    : 'bg-white border-gray-200';

  return (
    <div
      className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition-transform duration-150 ${cardSurface}`}
    >
      <div>
        <div className={`px-4 py-3.5 ${headerTheme}`}>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-black tracking-wide inline-flex items-center gap-1.5 ${
                queueRank === 1
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'bg-black/25 text-white'
              }`}
            >
              <span>
                {queueRank === 1
                  ? '#1 FIRST · سب سے پہلے'
                  : `Queue #${queueRank} · نمبر ${queueRank}`}
              </span>
            </span>
            <span className="text-xs font-bold opacity-95 font-mono tabular-nums">
              Aya: {arrival.arrivalTimeStr} ({arrival.waitLabel})
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  className={`font-black tracking-tight leading-none ${
                    largeDisplay ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                  }`}
                >
                  {order.tableLabel || order.tableId}
                </span>
                <span className="font-mono text-sm font-bold opacity-90">
                  {order.orderNumber}
                </span>
                {(order.source === 'guest_mobile' ||
                  (!order.source && order.orderType !== 'takeaway' && order.orderType !== 'delivery')) && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-extrabold shadow-xs">
                    <Smartphone className="w-3 h-3" />
                    <span>Mobile QR</span>
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm font-bold mt-1 opacity-95 truncate">
                {zoneName} · {zoneUrdu}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                    allVisibleReady
                      ? 'bg-white text-emerald-900 shadow-xs'
                      : waiterName
                      ? 'bg-black/25 text-white'
                      : 'bg-amber-300 text-slate-950'
                  }`}
                >
                  <span>
                    {allVisibleReady
                      ? `READY FOR WAITER: ${waiterName || 'Pickup Pool'}${
                          waiterCode ? ` (${waiterCode})` : ''
                        } · ٹیبل پر لے جائیں`
                      : waiterName
                      ? `Waiter: ${waiterName}${waiterCode ? ` (${waiterCode})` : ''}`
                      : 'Waiter: Unassigned (Open Pool)'}
                  </span>
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div
                className={`font-mono font-black tabular-nums leading-none flex items-center justify-end gap-1.5 ${
                  largeDisplay ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                <Clock className="w-5 h-5 shrink-0 opacity-90" />
                <span>{countdown.text}</span>
              </div>
              <div className="text-[11px] font-extrabold tracking-wide mt-1 opacity-95">
                {statusBadgeText}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <div className="flex-1 h-2 bg-black/25 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${progressBarColor}`}
                style={{
                  width: `${
                    allVisibleReady
                      ? 100
                      : countdown.overdue
                      ? 100
                      : countdown.pctRemaining
                  }%`,
                }}
              />
            </div>
            <span className="text-xs font-mono font-bold tabular-nums opacity-95 whitespace-nowrap">
              {completedItemsCount}/{visibleItems.length} Ready
            </span>
          </div>
        </div>

        {/* Multi-Chef Summary Strip for This Table */}
        <div
          className={`px-3.5 py-2 text-xs font-bold flex flex-wrap items-center gap-x-3 gap-y-1 border-b ${
            isDark
              ? 'bg-slate-950/70 border-slate-800 text-slate-200'
              : 'bg-gray-50 border-gray-200 text-gray-800'
          }`}
        >
          {chefGroups.map((cg, idx) => {
            const cgDone = cg.readyCount === cg.items.length;
            return (
              <React.Fragment key={cg.chefId}>
                {idx > 0 && (
                  <span className="opacity-30" aria-hidden="true">
                    |
                  </span>
                )}
                <span
                  className={
                    cgDone
                      ? isDark
                        ? 'text-emerald-300'
                        : 'text-emerald-700'
                      : cg.cookingCount > 0
                      ? isDark
                        ? 'text-amber-300'
                        : 'text-amber-700'
                      : isDark
                      ? 'text-sky-300'
                      : 'text-sky-700'
                  }
                >
                  {cg.chefName}: {cg.readyCount}/{cg.items.length}{' '}
                  {cgDone ? 'Ready ✓' : cg.cookingCount > 0 ? 'Cooking' : 'Queued'}
                </span>
              </React.Fragment>
            );
          })}
        </div>

        {/* Dishes Grouped Cleanly Under Each Chef */}
        <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-gray-200'}`}>
          {chefGroups.map((cg) => {
            const cgDone = cg.readyCount === cg.items.length;
            return (
              <div key={cg.chefId}>
                <div
                  className={`px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-extrabold ${
                    isDark
                      ? 'bg-slate-800/60 text-slate-100'
                      : 'bg-gray-100/80 text-gray-900'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ChefHat
                      className={`w-4 h-4 shrink-0 ${
                        cgDone ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    />
                    <span className="truncate">Chef: {cg.chefName}</span>
                    <span
                      className={`font-mono tabular-nums text-[11px] ${
                        cgDone
                          ? isDark
                            ? 'text-emerald-300'
                            : 'text-emerald-700'
                          : isDark
                          ? 'text-amber-300'
                          : 'text-amber-700'
                      }`}
                    >
                      · {cg.readyCount}/{cg.items.length} Ready
                    </span>
                  </div>

                  {canBump && cg.chefId !== 'unassigned' && (
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(
                          `/api/kds/orders/${order.id}/bump`,
                          'POST',
                          {
                            station:
                              forcedStation ||
                              (stationFilter !== 'All' ? stationFilter : undefined),
                            filterChefId: cg.chefId,
                            chefId: cg.chefId,
                          },
                          `${cg.chefName}'s items on ${order.tableLabel || order.tableId} updated.`
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                        cgDone
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-[#8B1E3F] hover:bg-[#a1244a] text-white'
                      }`}
                    >
                      {cgDone ? 'Serve Chef Items' : 'Next Chef Step'}
                    </button>
                  )}
                </div>

                <div className={`divide-y ${isDark ? 'divide-slate-800/80' : 'divide-gray-100'}`}>
                  {cg.items.map((item) => (
                    <KdsDishRow
                      key={item.id}
                      order={order}
                      item={item}
                      showChefAssignControl={true}
                      isDark={isDark}
                      largeDisplay={largeDisplay}
                      canBump={canBump}
                      canConfigureTimer={canConfigureTimer}
                      chefs={chefs}
                      dishMeta={menuLookup[item.menuItemId]}
                      owner={resolveItemChef(item)}
                      onAdvanceItem={onAdvanceItem}
                      onReassignItemChef={onReassignItemChef}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ticket Bottom Primary Bump Action */}
      <div
        className={`p-3 border-t ${
          isDark ? 'border-slate-800 bg-slate-950/60' : 'border-gray-100 bg-gray-50'
        }`}
      >
        <button
          type="button"
          disabled={!canBump}
          onClick={() =>
            apiCall(
              `/api/kds/orders/${order.id}/bump`,
              'POST',
              {
                station:
                  forcedStation || (stationFilter !== 'All' ? stationFilter : undefined),
                ...(chefFilter !== 'All' && chefFilter !== 'unassigned'
                  ? { filterChefId: chefFilter, chefId: chefFilter }
                  : {}),
              },
              `${order.tableLabel || order.tableId} (${order.orderNumber}) updated.`
            )
          }
          className={`w-full min-h-[46px] py-2.5 px-4 rounded-xl text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-40 ${
            allVisibleReady
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-[#8B1E3F] hover:bg-[#a1244a] text-white'
          }`}
        >
          <Check className="w-5 h-5 shrink-0" />
          <span>
            {allVisibleReady
              ? `Ready for ${waiterName || 'Waiter'} · Mark Served ✓`
              : forcedStation
              ? `Complete ${forcedStation} · تیار کریں`
              : 'All Ready / Next Step · اگلا مرحلہ'}
          </span>
        </button>
      </div>
    </div>
  );
};

interface KdsStationLanesViewProps {
  activeKitchenOrders: Order[];
  stationFilter: 'All' | KitchenStation;
  tableFilter: string;
  chefFilter: string;
  nowTick: number;
  targetMinutes: number;
  queueRankByOrderId: Record<string, number>;
  isDark: boolean;
  largeDisplay: boolean;
  canBump: boolean;
  canConfigureTimer: boolean;
  chefs: StaffMember[];
  staffById: Record<string, StaffMember>;
  menuLookup: Record<string, KdsDishMeta>;
  tableLookup: Record<string, { zone: string; label: string; waiterId: string | null }>;
  resolveItemChef: (item: OrderItem) => ResolvedChefOwner;
  onAdvanceItem: (orderId: string, item: OrderItem) => void;
  onReassignItemChef: (orderId: string, itemId: string, newChefId: string) => void;
  apiCall: ApiCallFn;
}

export const KdsStationLanesView: React.FC<KdsStationLanesViewProps> = ({
  activeKitchenOrders,
  stationFilter,
  tableFilter,
  chefFilter,
  nowTick,
  targetMinutes,
  queueRankByOrderId,
  isDark,
  largeDisplay,
  canBump,
  canConfigureTimer,
  chefs,
  staffById,
  menuLookup,
  tableLookup,
  resolveItemChef,
  onAdvanceItem,
  onReassignItemChef,
  apiCall,
}) => {
  const visibleStations =
    stationFilter === 'All'
      ? STATIONS.filter((st) =>
          activeKitchenOrders.some((o) =>
            o.items.some(
              (i) =>
                i.station === st &&
                i.status !== 'served' &&
                (chefFilter === 'All' || resolveItemChef(i).chefId === chefFilter)
            )
          )
        )
      : [stationFilter];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
      {visibleStations.map((station) => {
        const stMeta = STATION_META[station];
        const StIcon = stMeta.icon;
        const stationEntries = activeKitchenOrders
          .filter((order) => tableFilter === 'All' || order.tableId === tableFilter)
          .map((order) => {
            const visibleItems = order.items.filter(
              (i) =>
                i.station === station &&
                i.status !== 'served' &&
                (chefFilter === 'All' || resolveItemChef(i).chefId === chefFilter)
            );
            const startedAt = order.acceptedAt || order.createdAt;
            const countdown = getCountdown(startedAt, nowTick, targetMinutes);
            const arrival = formatArrivalInfo(startedAt, nowTick);
            const queueRank = queueRankByOrderId[order.id] || 99;
            const allVisibleReady =
              visibleItems.length > 0 && visibleItems.every((i) => i.status === 'ready');
            return { order, visibleItems, countdown, arrival, queueRank, allVisibleReady };
          })
          .filter((e) => e.visibleItems.length > 0)
          .sort((a, b) => a.queueRank - b.queueRank);

        return (
          <div
            key={station}
            className={`rounded-2xl border p-4 space-y-4 ${
              isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-gray-200'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-3 border-b ${
                isDark ? 'border-slate-800' : 'border-gray-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <StIcon
                  className={`w-5 h-5 ${isDark ? stMeta.darkAccent : stMeta.lightAccent}`}
                />
                <h3 className="text-base font-black">
                  {station} · {URDU_STATIONS[station]}
                </h3>
              </div>
              <span className="font-mono tabular-nums text-xs font-extrabold opacity-80">
                {stationEntries.length} ticket{stationEntries.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="space-y-4">
              {stationEntries.map((entry) => (
                <KdsTicketCard
                  key={`${entry.order.id}-${station}`}
                  entry={entry}
                  forcedStation={station}
                  isDark={isDark}
                  largeDisplay={largeDisplay}
                  canBump={canBump}
                  canConfigureTimer={canConfigureTimer}
                  chefs={chefs}
                  staffById={staffById}
                  menuLookup={menuLookup}
                  tableLookup={tableLookup}
                  stationFilter={stationFilter}
                  chefFilter={chefFilter}
                  resolveItemChef={resolveItemChef}
                  onAdvanceItem={onAdvanceItem}
                  onReassignItemChef={onReassignItemChef}
                  apiCall={apiCall}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
