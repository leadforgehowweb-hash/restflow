import React from 'react';
import { Check, CheckCircle2, Clock, Flame } from 'lucide-react';
import {
  DishPrepMode,
  Order,
  OrderItem,
  StaffMember,
} from '../../types/restaurant';
import { URDU_DISHES, URDU_STATIONS, URDU_ZONES } from '../../utils/urduGuestCopy';
import { ChefDishThumb } from './chefHelpers';

export interface ChefActiveOrderEntry {
  order: Order;
  items: OrderItem[];
  myCount: number;
  myReadyCount: number;
  tableActiveCount: number;
  tableReadyCount: number;
  countdown: {
    remainingSec: number;
    overdue: boolean;
    warning: boolean;
    text: string;
  };
  arrival: {
    arrivalTimeStr: string;
    waitLabel: string;
    elapsedMin: number;
  };
  queueRank: number;
}

export interface CurrentlyPreparingEntry {
  order: Order;
  item: OrderItem;
  queueRank: number;
  arrivalTimeStr: string;
  waitLabel: string;
  ownerChefName: string;
  ownerChefId: string;
}

interface ChefOrdersTabProps {
  selectedChef: StaffMember;
  scopeFilter: 'mine' | 'all_kitchen';
  tableFilter: string;
  setTableFilter: React.Dispatch<React.SetStateAction<string>>;
  myLiveStatusTotals: { cooking: number; queued: number; ready: number };
  currentlyPreparingItems: CurrentlyPreparingEntry[];
  myActiveOrders: ChefActiveOrderEntry[];
  filteredMyOrders: ChefActiveOrderEntry[];
  canBumpKitchen: boolean;
  tableLookup: Record<string, { zone: string; label: string; waiterId?: string | null }>;
  staffById?: Record<string, StaffMember>;
  menuLookup: Record<
    string,
    {
      imageUrl?: string;
      chefId?: string | null;
      chefName?: string | null;
      prepMinutes: number;
      prepMode?: DishPrepMode;
    }
  >;
  resolveItemChef: (item: OrderItem) => { chefId: string; chefName: string };
  updateItemStage: (
    orderId: string,
    itemId: string,
    status: OrderItem['status'],
    label: string,
    explicitChefId?: string
  ) => void;
}

export const ChefOrdersTab: React.FC<ChefOrdersTabProps> = ({
  selectedChef,
  scopeFilter,
  tableFilter,
  setTableFilter,
  myLiveStatusTotals,
  currentlyPreparingItems,
  myActiveOrders,
  filteredMyOrders,
  canBumpKitchen,
  tableLookup,
  staffById = {},
  menuLookup,
  resolveItemChef,
  updateItemStage,
}) => {
  return (
    <div className="space-y-4">
      {/* Personal Chef Live Status Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
          <div className="text-[11px] font-bold text-amber-900">
            Abhi Pak Raha · Cooking
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-amber-950">
            {myLiveStatusTotals.cooking}
          </div>
        </div>
        <div className="bg-sky-50 border border-sky-200 rounded-xl px-3 py-2.5">
          <div className="text-[11px] font-bold text-sky-900">
            Aage Banana · Queue
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-sky-950">
            {myLiveStatusTotals.queued}
          </div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
          <div className="text-[11px] font-bold text-emerald-900">
            Bna Chuka · Ready
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-emerald-950">
            {myLiveStatusTotals.ready}
          </div>
        </div>
      </div>

      {/* Currently Preparing Active Batch Banner */}
      {currentlyPreparingItems.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-black text-amber-950 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Abhi Aap Yeh Ready Kar Rahe Hain · Currently Cooking ({currentlyPreparingItems.length})
              </span>
            </div>
            <span className="text-[11px] font-bold text-amber-900">
              Pakne ke baad Pak Chuka dabayein
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {currentlyPreparingItems.map(
              ({ order, item, queueRank, arrivalTimeStr, ownerChefName, ownerChefId }) => (
                <div
                  key={`prep-${order.id}-${item.id}`}
                  className="bg-white border border-amber-300 rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#8B1E3F] text-white text-[11px] font-black">
                        #{queueRank} · {order.tableLabel || order.tableId} ({order.orderNumber})
                      </span>
                      <span className="text-[11px] font-mono text-gray-500">
                        Aya: {arrivalTimeStr}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-gray-900 mt-1 truncate">
                      {item.qty}× {item.name} ({item.size})
                    </div>
                    {URDU_DISHES[item.menuItemId] && (
                      <div className="text-xs font-bold text-[#8B1E3F]">
                        {URDU_DISHES[item.menuItemId].name}
                      </div>
                    )}
                    {scopeFilter === 'all_kitchen' && (
                      <div className="text-[11px] font-semibold text-gray-600">
                        Chef: {ownerChefName}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!canBumpKitchen}
                    onClick={() =>
                      updateItemStage(
                        order.id,
                        item.id,
                        'ready',
                        `${order.tableLabel || order.tableId} (${order.orderNumber}) ki ${item.name} (${item.size}) Ready ho gayi!`,
                        ownerChefId
                      )
                    }
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Ready for {order.tableLabel || order.tableId}</span>
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* FIFO Order Priority Sequence Strip */}
      {myActiveOrders.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#8B1E3F]" />
              <span>Kis Table Ka Order Pehle Aya (Queue Order · پہلے آیا پہلے بنائیں):</span>
            </span>
            {tableFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setTableFilter('All')}
                className="text-xs font-bold text-[#8B1E3F] hover:underline"
              >
                All Tables
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setTableFilter('All')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border whitespace-nowrap shrink-0 ${
                tableFilter === 'All'
                  ? 'bg-gray-900 border-gray-900 text-white'
                  : 'bg-gray-50 border-gray-200 text-gray-700'
              }`}
            >
              All ({myActiveOrders.length})
            </button>
            {myActiveOrders.map(({ order, queueRank, arrival }) => {
              const active = tableFilter === order.tableId;
              return (
                <button
                  key={`q-${order.id}`}
                  type="button"
                  onClick={() =>
                    setTableFilter((prev) =>
                      prev === order.tableId ? 'All' : order.tableId
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#8B1E3F] border-[#8B1E3F] text-white'
                      : queueRank === 1
                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                      : 'bg-gray-50 border-gray-200 text-gray-800'
                  }`}
                >
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono font-black text-[11px] ${
                      queueRank === 1
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white border border-gray-200 text-gray-900'
                    }`}
                  >
                    #{queueRank}
                  </span>
                  <span>
                    {order.tableLabel || order.tableId} ({order.orderNumber})
                  </span>
                  <span className="font-mono text-[11px] opacity-80">
                    {arrival.arrivalTimeStr} · {arrival.waitLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filteredMyOrders.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <div className="text-base font-extrabold text-gray-900">
            Abhi aap ki koi pending dish nahi hai · تمام ڈشز مکمل ہیں
          </div>
          <p className="text-xs text-gray-500">
            Naya order aate hi yahan aap ke mobile par foran shuru (Start), cooking (پک رہا) aur pak chuka (Ready) buttons ke sath nazar ayega.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {filteredMyOrders.map(
            ({
              order,
              items,
              myCount,
              myReadyCount,
              tableActiveCount,
              tableReadyCount,
              countdown,
              arrival,
              queueRank,
            }) => {
              const tableInfo = tableLookup[order.tableId];
              const zoneName = tableInfo?.zone || 'Main Hall';
              const zoneUrdu = URDU_ZONES[zoneName] || zoneName;
              const waiterId = order.waiterId || tableInfo?.waiterId || null;
              const waiterObj = waiterId ? staffById[waiterId] : undefined;
              const waiterName = waiterObj?.name || order.waiterName || null;
              const allReady = items.every((i) => i.status === 'ready');

              const headerColors = allReady
                ? 'bg-teal-600 text-white'
                : countdown.overdue
                ? 'bg-rose-600 text-white'
                : countdown.warning
                ? 'bg-amber-500 text-slate-950'
                : 'bg-emerald-600 text-white';

              return (
                <div
                  key={order.id}
                  className="bg-white border-2 border-gray-200 rounded-2xl overflow-hidden flex flex-col"
                >
                  {/* Colorful Big Queue Rank + Table + Arrival Time + Countdown Header */}
                  <div className={`px-4 py-3 space-y-2 ${headerColors}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-black ${
                          queueRank === 1
                            ? 'bg-white text-gray-900 shadow-xs'
                            : 'bg-black/25 text-white'
                        }`}
                      >
                        {queueRank === 1
                          ? '#1 FIRST · سب سے پہلے'
                          : `Queue #${queueRank} · نمبر ${queueRank}`}
                      </span>
                      <span className="text-xs font-bold font-mono tabular-nums opacity-95">
                        Order Aya: {arrival.arrivalTimeStr} ({arrival.waitLabel})
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-xl sm:text-2xl font-black">
                            {order.tableLabel || order.tableId}
                          </span>
                          <span className="font-mono text-xs font-bold opacity-90">
                            {order.orderNumber}
                          </span>
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-black/20 text-white">
                            {allReady
                              ? `Ready for Waiter: ${waiterName || 'Pickup Pool'}`
                              : `Waiter: ${waiterName || 'Unassigned'}`}
                          </span>
                        </div>
                        <div className="text-xs font-bold opacity-95 truncate">
                          {zoneName} · {zoneUrdu} ·{' '}
                          {scopeFilter === 'mine'
                            ? `My Dishes: ${myReadyCount}/${myCount} Ready`
                            : `Table: ${tableReadyCount}/${tableActiveCount} Ready`}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-2xl font-black font-mono tabular-nums flex items-center gap-1">
                          <Clock className="w-4 h-4 shrink-0" />
                          <span>{countdown.text}</span>
                        </div>
                        <div className="text-[11px] font-bold opacity-95">
                          {allReady
                            ? 'Pak Chuka · تیار'
                            : countdown.overdue
                            ? 'Late · وقت ختم'
                            : 'Baqi Waqt'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Chef Dish Rows */}
                  <div className="divide-y divide-gray-100">
                    {items.map((item) => {
                      const urDish = URDU_DISHES[item.menuItemId];
                      const dishMeta = menuLookup[item.menuItemId];
                      const isPreMade =
                        (item.prepMode || dishMeta?.prepMode) === 'pre_made';
                      const owner = resolveItemChef(item);
                      const isMine = owner.chefId === selectedChef.id;

                      return (
                        <div
                          key={item.id}
                          className={`p-4 space-y-3 ${
                            scopeFilter === 'all_kitchen' && !isMine ? 'bg-gray-50/70' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs">
                            <span className="font-extrabold text-[#8B1E3F]">
                              For: {order.tableLabel || order.tableId} ({order.orderNumber}) · Queue #{queueRank}
                            </span>
                            <span
                              className={`text-[11px] font-bold ${
                                isMine ? 'text-emerald-700' : 'text-gray-600'
                              }`}
                            >
                              {isMine
                                ? `Meri Dish (${selectedChef.name})`
                                : `Doosre Chef: ${owner.chefName}`}
                              {' · '}
                              {item.status === 'preparing'
                                ? '🔥 Cooking'
                                : item.status === 'ready'
                                ? '✓ Ready'
                                : 'Queued'}
                            </span>
                          </div>
                          <div className="flex items-start gap-3">
                            <ChefDishThumb
                              menuItemId={item.menuItemId}
                              name={item.name}
                              imageUrl={dishMeta?.imageUrl}
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center flex-wrap gap-2">
                                <span className="font-mono font-black text-base px-2 py-0.5 rounded-lg bg-[#8B1E3F] text-white">
                                  {item.qty}×
                                </span>
                                <span className="font-mono font-black text-xs px-2 py-0.5 rounded-md bg-gray-900 text-white">
                                  Size: {item.size}
                                </span>
                                <span className="text-sm sm:text-base font-extrabold text-gray-900">
                                  {item.name}
                                </span>
                              </div>

                              {urDish && (
                                <div className="text-sm font-bold text-[#8B1E3F]">
                                  {urDish.name}
                                </div>
                              )}

                              <div className="text-xs text-gray-500 flex flex-wrap items-center gap-2">
                                <span>
                                  {item.station} · {URDU_STATIONS[item.station]}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={`font-bold ${
                                    isPreMade ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {isPreMade
                                    ? 'پہلے سے تیار (Ready Dish)'
                                    : 'تازہ پکائیں (Cook to Order)'}
                                </span>
                                {item.spiceLevel > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Spice {'🌶'.repeat(item.spiceLevel)}</span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-700 font-semibold">
                                  Chef: {owner.chefName}
                                </span>
                              </div>

                              {item.notes && (
                                <div className="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-block">
                                  Note: {item.notes}
                                </div>
                              )}
                            </div>
                          </div>

                          {isPreMade ? (
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                disabled={!canBumpKitchen || item.status === 'ready'}
                                onClick={() =>
                                  updateItemStage(
                                    order.id,
                                    item.id,
                                    'ready',
                                    `${item.name} (${item.size}) Ready Counter par tayyar hai.`,
                                    owner.chefId
                                  )
                                }
                                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 ${
                                  item.status === 'ready'
                                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                                    : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>Pre-Made Ready · پہلے سے تیار</span>
                              </button>
                              <button
                                type="button"
                                disabled={!canBumpKitchen}
                                onClick={() =>
                                  updateItemStage(
                                    order.id,
                                    item.id,
                                    'served',
                                    `${item.name} (${item.size}) Plate & Serve ho gaya!`,
                                    owner.chefId
                                  )
                                }
                                className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold border bg-gray-900 hover:bg-gray-800 text-white border-gray-900 inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                              >
                                <Check className="w-4 h-4 shrink-0" />
                                <span>Serve Direct · سرو کریں</span>
                              </button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-3 gap-2">
                              <button
                                type="button"
                                disabled={!canBumpKitchen || item.status === 'queued'}
                                onClick={() =>
                                  updateItemStage(
                                    order.id,
                                    item.id,
                                    'queued',
                                    `${item.name} marked Queued.`,
                                    owner.chefId
                                  )
                                }
                                className={`min-h-[44px] px-2 py-2 rounded-xl text-xs font-bold border transition-colors ${
                                  item.status === 'queued'
                                    ? 'bg-gray-900 text-white border-gray-900'
                                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                } disabled:opacity-60`}
                              >
                                1. Queue · قطار
                              </button>

                              <button
                                type="button"
                                disabled={!canBumpKitchen}
                                onClick={() =>
                                  updateItemStage(
                                    order.id,
                                    item.id,
                                    'preparing',
                                    `${item.name} — Cooking started by ${owner.chefName}!`,
                                    owner.chefId
                                  )
                                }
                                className={`min-h-[44px] px-2 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                                  item.status === 'preparing'
                                    ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                                } disabled:opacity-40`}
                              >
                                {item.status === 'preparing'
                                  ? '🔥 Cooking · پک رہا'
                                  : 'Start Cooking · شروع'}
                              </button>

                              <button
                                type="button"
                                disabled={!canBumpKitchen}
                                onClick={() =>
                                  updateItemStage(
                                    order.id,
                                    item.id,
                                    'ready',
                                    `${item.name} (${item.size}) Pak Chuka · Ready!`,
                                    owner.chefId
                                  )
                                }
                                className={`min-h-[44px] px-2 py-2 rounded-xl text-xs font-extrabold border transition-colors inline-flex items-center justify-center gap-1 ${
                                  item.status === 'ready'
                                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                                    : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                                } disabled:opacity-40`}
                              >
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>Pak Chuka · پک چکا</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}
    </div>
  );
};
