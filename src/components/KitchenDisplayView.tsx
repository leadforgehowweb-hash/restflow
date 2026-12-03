import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  KitchenStation,
  OrderItem,
  Permission,
  PublicRestaurantState,
  StaffMember,
} from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { URDU_DISHES } from '../utils/urduGuestCopy';
import {
  AllDayDishSummary,
  ChefLaneItem,
  ChefWorkloadBucket,
  KdsDishMeta,
  ReadyDishSummary,
  ResolvedChefOwner,
  TableQueueEntry,
  formatArrivalInfo,
  getCountdown,
  nextItemStatus,
} from './kds/kdsHelpers';
import { KdsCommandBar } from './kds/KdsCommandBar';
import { KdsWaiterReadyBar } from './kds/KdsWaiterReadyBar';
import { KdsPriorityAndPrepBars } from './kds/KdsPriorityAndPrepBars';
import { KdsChefBoardView } from './kds/KdsChefBoardView';
import { KdsChefRecordsView } from './kds/KdsChefRecordsView';
import { KdsStationLanesView, KdsTicketCard } from './kds/KdsTicketCard';

interface KitchenDisplayViewProps {
  state: PublicRestaurantState;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
}

export const KitchenDisplayView: React.FC<KitchenDisplayViewProps> = ({
  state,
  hasPermission,
  apiCall,
}) => {
  const [viewMode, setViewMode] = useState<'chefs_board' | 'tickets' | 'stations' | 'chefs'>(
    'chefs_board'
  );
  const [chefFilter, setChefFilter] = useState<string>('All');
  const [stationFilter, setStationFilter] = useState<'All' | KitchenStation>('All');
  const [tableFilter, setTableFilter] = useState<string>('All');
  const [tvTheme, setTvTheme] = useState<'dark' | 'light'>('dark');
  const [largeDisplay, setLargeDisplay] = useState<boolean>(true);
  const [nowTick, setNowTick] = useState(Date.now());

  const targetMinutes = state.settings.kdsTargetMinutes || 15;
  const [timerInput, setTimerInput] = useState<number>(targetMinutes);
  const [savingTimer, setSavingTimer] = useState(false);

  const canConfigureTimer = hasPermission('menu:edit');
  const canBump = hasPermission('kds:bump');
  const isDark = tvTheme === 'dark';

  useEffect(() => {
    setTimerInput(targetMinutes);
  }, [targetMinutes]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const chefs = useMemo(
    () => state.staff.filter((s) => s.role === 'chef'),
    [state.staff]
  );

  const staffById = useMemo(() => {
    const map: Record<string, StaffMember> = {};
    for (const s of state.staff) {
      map[s.id] = s;
    }
    return map;
  }, [state.staff]);

  const menuLookup = useMemo(() => {
    const map: Record<string, KdsDishMeta> = {};
    for (const m of state.menu) {
      map[m.id] = {
        imageUrl: m.imageUrl,
        prepMinutes: m.prepMinutes,
        prepMode: m.prepMode,
        chefId: m.chefId,
        chefName: m.chefName,
      };
    }
    return map;
  }, [state.menu]);

  const tableLookup = useMemo(() => {
    const map: Record<string, { zone: string; label: string; waiterId: string | null }> = {};
    for (const t of state.tables) {
      map[t.id] = { zone: t.zone, label: t.label, waiterId: t.assignedWaiterId };
    }
    return map;
  }, [state.tables]);

  const resolveItemChef = (item: OrderItem): ResolvedChefOwner => {
    const explicit = item.preparedByStaffId ? staffById[item.preparedByStaffId] : undefined;
    if (explicit && explicit.role === 'chef') {
      return {
        chefId: explicit.id,
        chefName: explicit.name,
        employeeCode: explicit.employeeCode,
        chefObj: explicit,
      };
    }
    const menuMeta = menuLookup[item.menuItemId];
    const assigned = menuMeta?.chefId ? staffById[menuMeta.chefId] : undefined;
    if (assigned) {
      return {
        chefId: assigned.id,
        chefName: assigned.name,
        employeeCode: assigned.employeeCode,
        chefObj: assigned,
      };
    }
    if (item.preparedByStaffId && item.preparedByStaffName) {
      return {
        chefId: item.preparedByStaffId,
        chefName: item.preparedByStaffName,
        employeeCode: staffById[item.preparedByStaffId]?.employeeCode,
        chefObj: staffById[item.preparedByStaffId],
      };
    }
    return { chefId: 'unassigned', chefName: 'Kitchen Team' };
  };

  const activeKitchenOrders = useMemo(
    () =>
      state.orders.filter(
        (o) => o.status === 'in_kitchen' || o.status === 'ready'
      ),
    [state.orders]
  );

  const fifoQueueList = useMemo(() => {
    return [...activeKitchenOrders]
      .filter((o) => o.items.some((i) => i.status !== 'served'))
      .sort((a, b) => (a.acceptedAt || a.createdAt) - (b.acceptedAt || b.createdAt))
      .map((order, idx) => {
        const startedAt = order.acceptedAt || order.createdAt;
        const activeItems = order.items.filter((i) => i.status !== 'served');
        const allReady =
          activeItems.length > 0 && activeItems.every((i) => i.status === 'ready');
        return {
          order,
          queueRank: idx + 1,
          startedAt,
          allReady,
          ...formatArrivalInfo(startedAt, nowTick),
        };
      });
  }, [activeKitchenOrders, nowTick]);

  const queueRankByOrderId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of fifoQueueList) {
      map[q.order.id] = q.queueRank;
    }
    return map;
  }, [fifoQueueList]);

  const chefWorkloads = useMemo(() => {
    const buckets: Record<string, ChefWorkloadBucket> = {};

    for (const c of chefs) {
      buckets[c.id] = {
        chefId: c.id,
        chefName: c.name,
        employeeCode: c.employeeCode,
        chef: c,
        stations: new Set<KitchenStation>(),
        cooking: [],
        queued: [],
        ready: [],
        cookingQty: 0,
        queuedQty: 0,
        readyQty: 0,
      };
    }

    for (const m of state.menu) {
      if (m.chefId && buckets[m.chefId]) {
        buckets[m.chefId].stations.add(m.station);
      }
    }

    const fifoOrders = [...activeKitchenOrders].sort(
      (a, b) => (a.acceptedAt || a.createdAt) - (b.acceptedAt || b.createdAt)
    );

    for (const order of fifoOrders) {
      if (tableFilter !== 'All' && order.tableId !== tableFilter) continue;
      const startedAt = order.acceptedAt || order.createdAt;
      const countdown = getCountdown(startedAt, nowTick, targetMinutes);
      const arrival = formatArrivalInfo(startedAt, nowTick);
      const queueRank = queueRankByOrderId[order.id] || 99;

      for (const item of order.items) {
        if (item.status === 'served') continue;
        if (stationFilter !== 'All' && item.station !== stationFilter) continue;

        const owner = resolveItemChef(item);
        if (!buckets[owner.chefId]) {
          buckets[owner.chefId] = {
            chefId: owner.chefId,
            chefName: owner.chefName,
            employeeCode: owner.employeeCode,
            chef: owner.chefObj,
            stations: new Set<KitchenStation>(),
            cooking: [],
            queued: [],
            ready: [],
            cookingQty: 0,
            queuedQty: 0,
            readyQty: 0,
          };
        }
        const b = buckets[owner.chefId];
        b.stations.add(item.station);

        const laneItem: ChefLaneItem = {
          order,
          item,
          queueRank,
          startedAt,
          countdown,
          arrival,
        };

        if (item.status === 'preparing') {
          b.cooking.push(laneItem);
          b.cookingQty += item.qty;
        } else if (item.status === 'queued') {
          b.queued.push(laneItem);
          b.queuedQty += item.qty;
        } else if (item.status === 'ready') {
          b.ready.push(laneItem);
          b.readyQty += item.qty;
        }
      }
    }

    return Object.values(buckets);
  }, [
    chefs,
    state.menu,
    activeKitchenOrders,
    tableFilter,
    stationFilter,
    nowTick,
    targetMinutes,
    queueRankByOrderId,
    staffById,
    menuLookup,
  ]);

  const visibleChefLanes = useMemo(() => {
    return chefWorkloads.filter((cw) => {
      if (chefFilter !== 'All') return cw.chefId === chefFilter;
      if (cw.chefId === 'unassigned') {
        return cw.cooking.length + cw.queued.length + cw.ready.length > 0;
      }
      return true;
    });
  }, [chefWorkloads, chefFilter]);

  const sortedFilteredTickets = useMemo(() => {
    return activeKitchenOrders
      .filter((order) => tableFilter === 'All' || order.tableId === tableFilter)
      .map((order) => {
        const visibleItems = order.items.filter((i) => {
          if (i.status === 'served') return false;
          if (stationFilter !== 'All' && i.station !== stationFilter) return false;
          if (chefFilter !== 'All' && resolveItemChef(i).chefId !== chefFilter) return false;
          return true;
        });
        const startedAt = order.acceptedAt || order.createdAt;
        const countdown = getCountdown(startedAt, nowTick, targetMinutes);
        const arrival = formatArrivalInfo(startedAt, nowTick);
        const queueRank = queueRankByOrderId[order.id] || 99;
        const allVisibleReady =
          visibleItems.length > 0 && visibleItems.every((i) => i.status === 'ready');
        return { order, visibleItems, countdown, arrival, queueRank, allVisibleReady };
      })
      .filter((entry) => entry.visibleItems.length > 0)
      .sort((a, b) => {
        if (a.allVisibleReady !== b.allVisibleReady) return a.allVisibleReady ? 1 : -1;
        return a.queueRank - b.queueRank;
      });
  }, [
    activeKitchenOrders,
    stationFilter,
    tableFilter,
    chefFilter,
    nowTick,
    targetMinutes,
    queueRankByOrderId,
    menuLookup,
    staffById,
  ]);

  const { allDayCounts, readyCounterCounts } = useMemo(() => {
    const cookCounts: Record<string, AllDayDishSummary> = {};
    const readyCounts: Record<string, ReadyDishSummary> = {};

    const fifoOrders = [...activeKitchenOrders].sort(
      (a, b) => (a.acceptedAt || a.createdAt) - (b.acceptedAt || b.createdAt)
    );

    for (const order of fifoOrders) {
      if (tableFilter !== 'All' && order.tableId !== tableFilter) continue;
      const rank = queueRankByOrderId[order.id] || 99;
      for (const item of order.items) {
        if (item.status === 'served') continue;
        if (stationFilter !== 'All' && item.station !== stationFilter) continue;
        const owner = resolveItemChef(item);
        if (chefFilter !== 'All' && owner.chefId !== chefFilter) continue;

        const key = `${item.menuItemId}-${item.size}`;
        const urDish = URDU_DISHES[item.menuItemId];
        const dishMeta = menuLookup[item.menuItemId];
        const isPreMade = (item.prepMode || dishMeta?.prepMode) === 'pre_made';
        const qEntry: TableQueueEntry = {
          orderId: order.id,
          orderNumber: order.orderNumber,
          tableLabel: order.tableLabel || order.tableId,
          qty: item.qty,
          rank,
          status: item.status,
          chefName: owner.chefName,
        };

        if (item.status === 'ready') {
          if (!readyCounts[key]) {
            readyCounts[key] = {
              key,
              menuItemId: item.menuItemId,
              name: `${item.name} (${item.size})`,
              urduName: urDish?.name,
              qty: 0,
              station: item.station,
              chefName: owner.chefName,
              isPreMade,
              imageUrl: dishMeta?.imageUrl,
              tableQueues: [],
            };
          }
          readyCounts[key].qty += item.qty;
          readyCounts[key].tableQueues.push(qEntry);
          continue;
        }

        if (!cookCounts[key]) {
          cookCounts[key] = {
            key,
            menuItemId: item.menuItemId,
            name: `${item.name} (${item.size})`,
            urduName: urDish?.name,
            qty: 0,
            station: item.station,
            chefName: owner.chefName,
            imageUrl: dishMeta?.imageUrl,
            tableQueues: [],
          };
        }
        cookCounts[key].qty += item.qty;
        cookCounts[key].tableQueues.push(qEntry);
      }
    }

    const sortByEarliestRank = <T extends { tableQueues: TableQueueEntry[]; qty: number }>(
      arr: T[]
    ) =>
      arr.sort((a, b) => {
        const ra = a.tableQueues[0]?.rank ?? 99;
        const rb = b.tableQueues[0]?.rank ?? 99;
        if (ra !== rb) return ra - rb;
        return b.qty - a.qty;
      });

    return {
      allDayCounts: sortByEarliestRank(Object.values(cookCounts)),
      readyCounterCounts: sortByEarliestRank(Object.values(readyCounts)),
    };
  }, [
    activeKitchenOrders,
    stationFilter,
    tableFilter,
    chefFilter,
    menuLookup,
    queueRankByOrderId,
    staffById,
  ]);

  const kpiStats = useMemo(() => {
    let cookingOrQueuedItems = 0;
    let readyTickets = 0;
    let overdueTickets = 0;

    for (const t of sortedFilteredTickets) {
      for (const it of t.visibleItems) {
        if (it.status !== 'ready') cookingOrQueuedItems += it.qty;
      }
      if (t.allVisibleReady) readyTickets += 1;
      else if (t.countdown.overdue) overdueTickets += 1;
    }

    return {
      totalTickets: sortedFilteredTickets.length,
      cookingOrQueuedItems,
      readyTickets,
      overdueTickets,
    };
  }, [sortedFilteredTickets]);

  const handleSaveTargetTimer = async (minutesToSave: number) => {
    const cleanMin = Math.max(2, Math.min(120, Math.round(minutesToSave || 15)));
    setSavingTimer(true);
    await apiCall(
      '/api/settings/kds-timer',
      'POST',
      { kdsTargetMinutes: cleanMin },
      `Kitchen countdown target updated to ${cleanMin} minutes.`
    );
    setSavingTimer(false);
  };

  const handleAdvanceItem = (
    orderId: string,
    item: OrderItem,
    forcedNextStatus?: OrderItem['status'],
    explicitChefId?: string
  ) => {
    const owner = resolveItemChef(item);
    const chefIdToUse =
      explicitChefId || (owner.chefId !== 'unassigned' ? owner.chefId : undefined);
    apiCall(`/api/kds/orders/${orderId}/items/${item.id}`, 'POST', {
      status: forcedNextStatus || nextItemStatus(item.status),
      ...(chefIdToUse ? { chefId: chefIdToUse } : {}),
    });
  };

  const handleReassignItemChef = (orderId: string, itemId: string, newChefId: string) => {
    const chef = staffById[newChefId];
    apiCall(
      `/api/kds/orders/${orderId}/items/${itemId}/assign-chef`,
      'POST',
      { chefId: newChefId },
      chef ? `Dish assigned to Chef ${chef.name}.` : 'Chef updated.'
    );
  };

  const liveClockStr = new Date(nowTick).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div
      className={`w-full min-w-0 rounded-2xl p-4 sm:p-6 space-y-5 transition-colors ${
        isDark
          ? 'bg-slate-950 text-slate-100 border border-slate-800'
          : 'bg-gray-50 text-gray-900 border border-gray-200'
      }`}
    >
      <KdsCommandBar
        isDark={isDark}
        liveClockStr={liveClockStr}
        viewMode={viewMode}
        setViewMode={setViewMode}
        largeDisplay={largeDisplay}
        setLargeDisplay={setLargeDisplay}
        setTvTheme={setTvTheme}
        kpiStats={kpiStats}
        canConfigureTimer={canConfigureTimer}
        targetMinutes={targetMinutes}
        timerInput={timerInput}
        setTimerInput={setTimerInput}
        savingTimer={savingTimer}
        onSaveTargetTimer={handleSaveTargetTimer}
        chefFilter={chefFilter}
        setChefFilter={setChefFilter}
        chefWorkloads={chefWorkloads}
        stationFilter={stationFilter}
        setStationFilter={setStationFilter}
        activeKitchenOrders={activeKitchenOrders}
        resolveItemChef={resolveItemChef}
      />

      <KdsWaiterReadyBar
        isDark={isDark}
        activeKitchenOrders={activeKitchenOrders}
        tableLookup={tableLookup}
        staffById={staffById}
        nowTick={nowTick}
        canServePickup={canBump || hasPermission('floor:manage')}
        apiCall={apiCall}
      />

      <KdsPriorityAndPrepBars
        isDark={isDark}
        fifoQueueList={fifoQueueList}
        tableFilter={tableFilter}
        setTableFilter={setTableFilter}
        allDayCounts={allDayCounts}
        readyCounterCounts={readyCounterCounts}
      />

      {viewMode === 'chefs' ? (
        <KdsChefRecordsView state={state} isDark={isDark} />
      ) : viewMode === 'chefs_board' ? (
        <KdsChefBoardView
          visibleChefLanes={visibleChefLanes}
          isDark={isDark}
          canBump={canBump}
          menuLookup={menuLookup}
          tableLookup={tableLookup}
          staffById={staffById}
          onAdvanceItem={handleAdvanceItem}
        />
      ) : sortedFilteredTickets.length === 0 ? (
        <div
          className={`rounded-2xl border p-12 text-center space-y-2 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
          }`}
        >
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <div className="text-lg font-extrabold">
            All Kitchen Orders Complete · تمام آرڈر تیار ہیں
          </div>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
            Naya order aate hi yahan color-coded table card aur live timer foran show ho jayega.
          </p>
        </div>
      ) : viewMode === 'tickets' ? (
        <div
          className={`grid gap-5 items-start ${
            largeDisplay
              ? 'grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3'
              : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {sortedFilteredTickets.map((entry) => (
            <KdsTicketCard
              key={`${entry.order.id}-all`}
              entry={entry}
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
              onAdvanceItem={handleAdvanceItem}
              onReassignItemChef={handleReassignItemChef}
              apiCall={apiCall}
            />
          ))}
        </div>
      ) : (
        <KdsStationLanesView
          activeKitchenOrders={activeKitchenOrders}
          stationFilter={stationFilter}
          tableFilter={tableFilter}
          chefFilter={chefFilter}
          nowTick={nowTick}
          targetMinutes={targetMinutes}
          queueRankByOrderId={queueRankByOrderId}
          isDark={isDark}
          largeDisplay={largeDisplay}
          canBump={canBump}
          canConfigureTimer={canConfigureTimer}
          chefs={chefs}
          staffById={staffById}
          menuLookup={menuLookup}
          tableLookup={tableLookup}
          resolveItemChef={resolveItemChef}
          onAdvanceItem={handleAdvanceItem}
          onReassignItemChef={handleReassignItemChef}
          apiCall={apiCall}
        />
      )}
    </div>
  );
};
