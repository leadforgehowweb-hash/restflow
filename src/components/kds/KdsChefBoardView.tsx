import React from 'react';
import { CheckCircle2, ChefHat, Clock, Flame, UserCheck } from 'lucide-react';
import { OrderItem, StaffMember } from '../../types/restaurant';
import { URDU_DISHES } from '../../utils/urduGuestCopy';
import { ChefLaneItem, ChefWorkloadBucket, KdsDishMeta } from './kdsHelpers';
import { KdsDishPhoto } from './KdsDishPhoto';

interface KdsChefBoardViewProps {
  visibleChefLanes: ChefWorkloadBucket[];
  isDark: boolean;
  canBump: boolean;
  menuLookup: Record<string, KdsDishMeta>;
  tableLookup?: Record<string, { zone: string; label: string; waiterId: string | null }>;
  staffById?: Record<string, StaffMember>;
  onAdvanceItem: (
    orderId: string,
    item: OrderItem,
    forcedNextStatus?: OrderItem['status'],
    explicitChefId?: string
  ) => void;
}

export const KdsChefBoardView: React.FC<KdsChefBoardViewProps> = ({
  visibleChefLanes,
  isDark,
  canBump,
  menuLookup,
  tableLookup = {},
  staffById = {},
  onAdvanceItem,
}) => {
  return (
    <div
      className={`grid gap-5 items-start ${
        visibleChefLanes.length <= 1
          ? 'grid-cols-1 max-w-2xl'
          : visibleChefLanes.length === 2
          ? 'grid-cols-1 lg:grid-cols-2'
          : 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3'
      }`}
    >
      {visibleChefLanes.map((lane) => {
        const totalItems = lane.cooking.length + lane.queued.length + lane.ready.length;
        const stationsText = Array.from(lane.stations).join(', ') || 'Kitchen';

        const renderLaneItemCard = (
          entry: ChefLaneItem,
          bucketType: 'cooking' | 'queued' | 'ready'
        ) => {
          const { order, item, queueRank, arrival, countdown } = entry;
          const urDish = URDU_DISHES[item.menuItemId];
          const dishMeta = menuLookup[item.menuItemId];
          const isPreMade = (item.prepMode || dishMeta?.prepMode) === 'pre_made';
          const waiterId = order.waiterId || tableLookup[order.tableId]?.waiterId || null;
          const waiterObj = waiterId ? staffById[waiterId] : undefined;
          const waiterName = waiterObj?.name || order.waiterName || null;

          const cardTone =
            bucketType === 'cooking'
              ? isDark
                ? 'bg-amber-950/30 border-amber-500/60'
                : 'bg-amber-50 border-amber-300'
              : bucketType === 'ready'
              ? isDark
                ? 'bg-emerald-950/30 border-emerald-600/50'
                : 'bg-emerald-50 border-emerald-300'
              : isDark
              ? 'bg-slate-950 border-slate-800'
              : 'bg-gray-50 border-gray-200';

          return (
            <div
              key={`${lane.chefId}-${order.id}-${item.id}`}
              className={`rounded-xl border p-3 space-y-2.5 ${cardTone}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span
                    className={`font-mono font-black px-2 py-0.5 rounded text-xs shrink-0 ${
                      queueRank === 1
                        ? 'bg-rose-600 text-white'
                        : isDark
                        ? 'bg-slate-800 text-sky-300'
                        : 'bg-white text-gray-900 border border-gray-200'
                    }`}
                  >
                    {queueRank === 1 ? '#1 FIRST' : `#${queueRank}`}
                  </span>
                  <span className="font-black text-sm sm:text-base truncate">
                    {order.tableLabel || order.tableId}
                  </span>
                  <span className="font-mono text-xs opacity-75">{order.orderNumber}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                      bucketType === 'ready'
                        ? 'bg-emerald-600 text-white'
                        : waiterName
                        ? isDark
                          ? 'bg-slate-800 text-emerald-300'
                          : 'bg-emerald-100 text-emerald-900'
                        : isDark
                        ? 'bg-slate-800 text-amber-300'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    <UserCheck className="w-3 h-3 shrink-0" />
                    <span>
                      {bucketType === 'ready'
                        ? `Pickup: ${waiterName || 'Waiter Pool'}`
                        : waiterName
                        ? `Waiter: ${waiterName}`
                        : 'Open Waiter'}
                    </span>
                  </span>
                </div>

                <div className="text-right font-mono tabular-nums text-xs font-bold shrink-0">
                  <span
                    className={
                      bucketType === 'ready'
                        ? isDark
                          ? 'text-emerald-300'
                          : 'text-emerald-700'
                        : countdown.overdue
                        ? isDark
                          ? 'text-rose-400'
                          : 'text-rose-700'
                        : isDark
                        ? 'text-amber-300'
                        : 'text-amber-800'
                    }
                  >
                    {countdown.text}
                  </span>
                  <span className="opacity-65 ml-1.5">· {arrival.arrivalTimeStr}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <KdsDishPhoto
                    menuItemId={item.menuItemId}
                    name={item.name}
                    imageUrl={dishMeta?.imageUrl}
                    dark={isDark}
                  />
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-mono font-black text-sm px-1.5 py-0.5 rounded bg-[#8B1E3F] text-white shrink-0">
                        {item.qty}×
                      </span>
                      <span className="font-extrabold text-sm sm:text-base truncate">
                        {item.name} ({item.size})
                      </span>
                    </div>
                    {urDish && (
                      <div
                        className={`text-xs sm:text-sm font-bold truncate ${
                          isDark ? 'text-amber-300' : 'text-[#8B1E3F]'
                        }`}
                      >
                        {urDish.name}
                      </div>
                    )}
                    <div className="text-[11px] opacity-80 font-semibold flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span>{item.station}</span>
                      <span aria-hidden="true">·</span>
                      <span>{isPreMade ? 'Pre-Made' : 'Cook Fresh'}</span>
                      {item.spiceLevel > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{'🌶'.repeat(item.spiceLevel)}</span>
                        </>
                      )}
                    </div>
                    {item.notes && (
                      <div className="text-[11px] font-bold text-amber-300 mt-0.5">
                        Note: {item.notes}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canBump}
                  onClick={() =>
                    onAdvanceItem(
                      order.id,
                      item,
                      bucketType === 'queued'
                        ? 'preparing'
                        : bucketType === 'cooking'
                        ? 'ready'
                        : 'served',
                      lane.chefId !== 'unassigned' ? lane.chefId : undefined
                    )
                  }
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 ${
                    bucketType === 'queued'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : bucketType === 'cooking'
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-600/50'
                      : 'bg-white hover:bg-gray-100 text-emerald-800 border border-emerald-300'
                  }`}
                >
                  {bucketType === 'queued'
                    ? 'Start · شروع'
                    : bucketType === 'cooking'
                    ? 'Ready · تیار ✓'
                    : 'Serve · دیں'}
                </button>
              </div>
            </div>
          );
        };

        return (
          <div
            key={`lane-${lane.chefId}`}
            className={`rounded-2xl border-2 overflow-hidden flex flex-col ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
            }`}
          >
            <div className="bg-[#8B1E3F] text-white p-4 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {lane.chef?.photoUrl ? (
                    <img
                      src={lane.chef.photoUrl}
                      alt={lane.chefName}
                      className="w-11 h-11 rounded-xl object-cover border border-white/40 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-white/15 text-white font-black flex items-center justify-center shrink-0">
                      <ChefHat className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-black truncate">
                      {lane.chefName}
                    </h3>
                    <div className="text-xs text-white/85 truncate">
                      {lane.employeeCode ? `${lane.employeeCode} · ` : ''}
                      {stationsText}
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono tabular-nums text-xs font-extrabold shrink-0">
                  <div>{totalItems} active</div>
                  <div className="text-white/80 text-[11px]">
                    {lane.chef?.shiftStatus === 'on_duty' ? 'ON DUTY' : 'OFF DUTY'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums text-xs font-extrabold pt-1">
                <div className="rounded-lg bg-amber-400 text-slate-950 py-1 px-2">
                  Cooking: {lane.cookingQty}
                </div>
                <div className="rounded-lg bg-black/25 text-white py-1 px-2">
                  Queue: {lane.queuedQty}
                </div>
                <div className="rounded-lg bg-emerald-500 text-white py-1 px-2">
                  Ready: {lane.readyQty}
                </div>
              </div>
            </div>

            <div className="p-3.5 space-y-4">
              {totalItems === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <div className="text-sm font-extrabold">
                    Abhi Koi Order Pending Nahi · فارغ
                  </div>
                  <p className="text-xs opacity-65">
                    Is chef ki koi dish aate hi yahan foran nazar ayegi.
                  </p>
                </div>
              ) : (
                <>
                  {lane.cooking.length > 0 && (
                    <div className="space-y-2">
                      <div
                        className={`text-xs font-extrabold flex items-center justify-between ${
                          isDark ? 'text-amber-300' : 'text-amber-800'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5" />
                          <span>Abhi Bana Raha Hai · Currently Cooking</span>
                        </span>
                        <span className="font-mono tabular-nums">{lane.cooking.length}</span>
                      </div>
                      <div className="space-y-2">
                        {lane.cooking.map((entry) => renderLaneItemCard(entry, 'cooking'))}
                      </div>
                    </div>
                  )}

                  {lane.queued.length > 0 && (
                    <div className="space-y-2">
                      <div
                        className={`text-xs font-extrabold flex items-center justify-between ${
                          isDark ? 'text-sky-300' : 'text-sky-800'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Aage Bananay Hain · Waiting Queue</span>
                        </span>
                        <span className="font-mono tabular-nums">{lane.queued.length}</span>
                      </div>
                      <div className="space-y-2">
                        {lane.queued.map((entry) => renderLaneItemCard(entry, 'queued'))}
                      </div>
                    </div>
                  )}

                  {lane.ready.length > 0 && (
                    <div className="space-y-2">
                      <div
                        className={`text-xs font-extrabold flex items-center justify-between ${
                          isDark ? 'text-emerald-300' : 'text-emerald-800'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Bna Chuka Hai · Ready Counter</span>
                        </span>
                        <span className="font-mono tabular-nums">{lane.ready.length}</span>
                      </div>
                      <div className="space-y-2">
                        {lane.ready.map((entry) => renderLaneItemCard(entry, 'ready'))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
