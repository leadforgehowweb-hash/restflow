import React from 'react';
import {
  AlertTriangle,
  Award,
  ChefHat,
  Flame,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  Timer,
  Users,
} from 'lucide-react';
import { KitchenStation, Order, OrderItem } from '../../types/restaurant';
import { URDU_STATIONS } from '../../utils/urduGuestCopy';
import {
  ChefWorkloadBucket,
  ResolvedChefOwner,
  STATIONS,
  STATION_META,
} from './kdsHelpers';

interface KdsCommandBarProps {
  isDark: boolean;
  liveClockStr: string;
  viewMode: 'chefs_board' | 'tickets' | 'stations' | 'chefs';
  setViewMode: (m: 'chefs_board' | 'tickets' | 'stations' | 'chefs') => void;
  largeDisplay: boolean;
  setLargeDisplay: React.Dispatch<React.SetStateAction<boolean>>;
  setTvTheme: React.Dispatch<React.SetStateAction<'dark' | 'light'>>;
  kpiStats: {
    totalTickets: number;
    cookingOrQueuedItems: number;
    readyTickets: number;
    overdueTickets: number;
  };
  canConfigureTimer: boolean;
  targetMinutes: number;
  timerInput: number;
  setTimerInput: (n: number) => void;
  savingTimer: boolean;
  onSaveTargetTimer: (m: number) => void;
  chefFilter: string;
  setChefFilter: React.Dispatch<React.SetStateAction<string>>;
  chefWorkloads: ChefWorkloadBucket[];
  stationFilter: 'All' | KitchenStation;
  setStationFilter: (st: 'All' | KitchenStation) => void;
  activeKitchenOrders: Order[];
  resolveItemChef: (item: OrderItem) => ResolvedChefOwner;
}

export const KdsCommandBar: React.FC<KdsCommandBarProps> = ({
  isDark,
  liveClockStr,
  viewMode,
  setViewMode,
  largeDisplay,
  setLargeDisplay,
  setTvTheme,
  kpiStats,
  canConfigureTimer,
  targetMinutes,
  timerInput,
  setTimerInput,
  savingTimer,
  onSaveTargetTimer,
  chefFilter,
  setChefFilter,
  chefWorkloads,
  stationFilter,
  setStationFilter,
  activeKitchenOrders,
  resolveItemChef,
}) => {
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg sm:text-xl font-black tracking-tight flex items-center gap-2">
              <ChefHat className="w-6 h-6 text-amber-400 shrink-0" />
              <span>Smart Kitchen Display · کچن اسمارٹ اسکرین</span>
            </h2>
            <span
              className={`font-mono tabular-nums text-sm sm:text-base font-extrabold px-2.5 py-1 rounded-lg ${
                isDark ? 'bg-slate-800 text-sky-300' : 'bg-gray-100 text-gray-800'
              }`}
            >
              {liveClockStr}
            </span>
          </div>
          <p className={`text-xs sm:text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
            Har Chef ka alag live board, kaunsa chef abhi kis table ki kaunsi dish bana raha hai ya bana chuka hai — sab saaf tarteeb me.
          </p>
        </div>

        {/* Right Toolbar: View Mode + TV Text Size + Theme */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex flex-wrap items-center p-1 rounded-xl border gap-1 ${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-gray-100 border-gray-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setViewMode('chefs_board')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'chefs_board'
                  ? 'bg-[#8B1E3F] text-white'
                  : isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>By Chef · شیف وائز</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tickets')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'tickets'
                  ? 'bg-[#8B1E3F] text-white'
                  : isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>By Table · ٹیبل وائز</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('stations')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'stations'
                  ? 'bg-[#8B1E3F] text-white'
                  : isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>By Station</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('chefs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'chefs'
                  ? 'bg-[#8B1E3F] text-white'
                  : isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Chef S/M/L Records</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLargeDisplay((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              largeDisplay
                ? isDark
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-sky-50 border-sky-300 text-sky-800'
                : isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300'
                : 'bg-white border-gray-200 text-gray-700'
            }`}
          >
            {largeDisplay ? (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>TV Big View</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Compact View</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTvTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-100'
            }`}
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Day Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Night TV</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 4 Color-Coded Live Status Summary Counters + Admin Countdown Timer Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
        <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div
            className={`rounded-xl border px-3.5 py-2.5 ${
              isDark
                ? 'bg-sky-950/50 border-sky-500/40 text-sky-100'
                : 'bg-sky-50 border-sky-200 text-sky-950'
            }`}
          >
            <div className="text-[11px] font-bold opacity-80">Active Orders · آرڈر</div>
            <div className="text-2xl font-black font-mono tabular-nums mt-0.5">
              {kpiStats.totalTickets}
            </div>
          </div>

          <div
            className={`rounded-xl border px-3.5 py-2.5 ${
              isDark
                ? 'bg-amber-950/50 border-amber-500/40 text-amber-100'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <div className="text-[11px] font-bold opacity-80">Dishes Cooking · پک رہیں</div>
            <div className="text-2xl font-black font-mono tabular-nums mt-0.5">
              {kpiStats.cookingOrQueuedItems}
            </div>
          </div>

          <div
            className={`rounded-xl border px-3.5 py-2.5 ${
              isDark
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-100'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="text-[11px] font-bold opacity-80">Ready to Serve · تیار</div>
            <div className="text-2xl font-black font-mono tabular-nums mt-0.5">
              {kpiStats.readyTickets}
            </div>
          </div>

          <div
            className={`rounded-xl border px-3.5 py-2.5 ${
              kpiStats.overdueTickets > 0
                ? isDark
                  ? 'bg-rose-950/70 border-rose-500 text-rose-100'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
                : isDark
                ? 'bg-slate-800/70 border-slate-700 text-slate-300'
                : 'bg-gray-50 border-gray-200 text-gray-600'
            }`}
          >
            <div className="text-[11px] font-bold flex items-center gap-1 opacity-90">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>Late / Overdue · لیٹ</span>
            </div>
            <div className="text-2xl font-black font-mono tabular-nums mt-0.5">
              {kpiStats.overdueTickets}
            </div>
          </div>
        </div>

        <div
          className={`xl:col-span-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
            isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-gray-50 border-gray-200'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
            <Timer className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Order Target · ٹائمر:</span>
          </div>

          {canConfigureTimer ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {[10, 15, 20, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={savingTimer}
                  onClick={() => {
                    setTimerInput(m);
                    onSaveTargetTimer(m);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors whitespace-nowrap ${
                    targetMinutes === m
                      ? 'bg-[#8B1E3F] text-white'
                      : isDark
                      ? 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
                      : 'bg-white border border-gray-200 text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  {m}m
                </button>
              ))}
              <input
                type="number"
                min={2}
                max={120}
                value={timerInput}
                onChange={(e) => setTimerInput(Number(e.target.value))}
                className={`w-14 font-mono tabular-nums text-xs font-bold rounded-lg px-2 py-1.5 text-center border ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-white border-gray-200 text-gray-900'
                }`}
                aria-label="Kitchen countdown target minutes"
              />
              <button
                type="button"
                disabled={savingTimer}
                onClick={() => onSaveTargetTimer(timerInput)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
              >
                Set
              </button>
            </div>
          ) : (
            <span className="font-mono tabular-nums text-sm font-extrabold text-amber-400">
              {targetMinutes} min (Admin Set)
            </span>
          )}
        </div>
      </div>

      {/* LIVE CHEF ACTIVITY MONITOR */}
      <div
        className={`rounded-xl border p-3.5 space-y-3 ${
          isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-gray-50 border-gray-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-extrabold flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Live Chef Monitor · کون سا شیف کیا بنا رہا ہے / بنا چکا ہے</span>
          </div>
          {chefFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setChefFilter('All')}
              className="text-xs font-bold text-amber-400 hover:underline"
            >
              Show All Chefs · تمام شیفس دکھائیں
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {chefWorkloads.map((cw) => {
            const isSelected = chefFilter === cw.chefId;
            const stationList = Array.from(cw.stations);
            const activeLead = cw.cooking[0] || cw.queued[0];

            return (
              <button
                key={`monitor-${cw.chefId}`}
                type="button"
                onClick={() =>
                  setChefFilter((prev) => (prev === cw.chefId ? 'All' : cw.chefId))
                }
                className={`text-left rounded-xl border p-3 transition-colors space-y-2 ${
                  isSelected
                    ? 'bg-[#8B1E3F] border-[#8B1E3F] text-white'
                    : isDark
                    ? 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-100'
                    : 'bg-white border-gray-200 hover:border-gray-300 text-gray-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {cw.chef?.photoUrl ? (
                      <img
                        src={cw.chef.photoUrl}
                        alt={cw.chefName}
                        className="w-9 h-9 rounded-lg object-cover border border-amber-400/50 shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : isDark
                            ? 'bg-slate-800 text-amber-300'
                            : 'bg-rose-50 text-[#8B1E3F]'
                        }`}
                      >
                        {cw.chefName
                          .split(' ')
                          .map((w) => w[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold truncate">{cw.chefName}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected
                            ? 'text-white/85'
                            : isDark
                            ? 'text-slate-400'
                            : 'text-gray-500'
                        }`}
                      >
                        {stationList.length > 0 ? stationList.join(', ') : 'Kitchen'} ·{' '}
                        {cw.chef?.shiftStatus === 'on_duty' ? 'On Duty' : 'Off Duty'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 font-mono tabular-nums text-xs font-extrabold shrink-0">
                    <span
                      className={
                        isSelected
                          ? 'text-amber-200'
                          : isDark
                          ? 'text-amber-300'
                          : 'text-amber-700'
                      }
                    >
                      Cook:{cw.cookingQty}
                    </span>
                    <span
                      className={
                        isSelected
                          ? 'text-sky-200'
                          : isDark
                          ? 'text-sky-300'
                          : 'text-sky-700'
                      }
                    >
                      Q:{cw.queuedQty}
                    </span>
                    <span
                      className={
                        isSelected
                          ? 'text-emerald-200'
                          : isDark
                          ? 'text-emerald-300'
                          : 'text-emerald-700'
                      }
                    >
                      Done:{cw.readyQty}
                    </span>
                  </div>
                </div>

                <div
                  className={`text-xs font-semibold truncate ${
                    isSelected
                      ? 'text-white/95'
                      : cw.cooking.length > 0
                      ? isDark
                        ? 'text-amber-300'
                        : 'text-amber-800'
                      : cw.queued.length > 0
                      ? isDark
                        ? 'text-sky-300'
                        : 'text-sky-800'
                      : isDark
                      ? 'text-emerald-300'
                      : 'text-emerald-700'
                  }`}
                >
                  {activeLead
                    ? `${cw.cooking.length > 0 ? '🔥 Cooking' : '⏳ Next'}: #${
                        activeLead.queueRank
                      } ${activeLead.order.tableLabel || activeLead.order.tableId} — ${
                        activeLead.item.qty
                      }× ${activeLead.item.name} (${activeLead.item.size})`
                    : cw.readyQty > 0
                    ? `✓ Sab Ready (${cw.readyQty} dishes taiyar hain)`
                    : '✓ Free · Koi pending dish nahi'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Vivid Station Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {(['All', ...STATIONS] as const).map((st) => {
          const count = activeKitchenOrders.filter((o) =>
            st === 'All'
              ? o.items.some(
                  (i) =>
                    i.status !== 'served' &&
                    (chefFilter === 'All' || resolveItemChef(i).chefId === chefFilter)
                )
              : o.items.some(
                  (i) =>
                    i.station === st &&
                    i.status !== 'served' &&
                    (chefFilter === 'All' || resolveItemChef(i).chefId === chefFilter)
                )
          ).length;
          const active = stationFilter === st;
          const stMeta = st === 'All' ? null : STATION_META[st];
          const StIcon = stMeta?.icon;

          return (
            <button
              key={st}
              type="button"
              onClick={() => setStationFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 border ${
                active
                  ? 'bg-[#8B1E3F] border-[#8B1E3F] text-white'
                  : isDark
                  ? 'bg-slate-950 border-slate-800 text-slate-200 hover:bg-slate-800'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              {StIcon && <StIcon className="w-4 h-4 shrink-0" />}
              <span>
                {st} · {URDU_STATIONS[st]}
              </span>
              <span
                className={`font-mono tabular-nums px-1.5 py-0.5 rounded-md text-xs font-extrabold ${
                  active
                    ? 'bg-white/20 text-white'
                    : isDark
                    ? 'bg-slate-800 text-amber-300'
                    : 'bg-white text-gray-800 border border-gray-200'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
