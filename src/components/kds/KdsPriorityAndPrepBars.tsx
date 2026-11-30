import React from 'react';
import { CheckCircle2, Clock, Flame } from 'lucide-react';
import {
  AllDayDishSummary,
  FifoQueueEntry,
  ReadyDishSummary,
} from './kdsHelpers';
import { KdsDishPhoto } from './KdsDishPhoto';

interface KdsPriorityAndPrepBarsProps {
  isDark: boolean;
  fifoQueueList: FifoQueueEntry[];
  tableFilter: string;
  setTableFilter: React.Dispatch<React.SetStateAction<string>>;
  allDayCounts: AllDayDishSummary[];
  readyCounterCounts: ReadyDishSummary[];
}

export const KdsPriorityAndPrepBars: React.FC<KdsPriorityAndPrepBarsProps> = ({
  isDark,
  fifoQueueList,
  tableFilter,
  setTableFilter,
  allDayCounts,
  readyCounterCounts,
}) => {
  return (
    <>
      {fifoQueueList.length > 0 && (
        <div
          className={`rounded-2xl border px-4 py-3 space-y-2 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Order Priority Queue (Pehle Aaya Pehle Banao) · آرڈر آنے کی ترتیب</span>
            </span>
            {tableFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setTableFilter('All')}
                className="text-xs font-bold text-amber-400 hover:underline"
              >
                Show All Tables
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setTableFilter('All')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border whitespace-nowrap shrink-0 ${
                tableFilter === 'All'
                  ? 'bg-sky-600 border-sky-500 text-white'
                  : isDark
                  ? 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              All Tables ({fifoQueueList.length})
            </button>
            {fifoQueueList.map((q) => {
              const selected = tableFilter === q.order.tableId;
              return (
                <button
                  key={q.order.id}
                  type="button"
                  onClick={() =>
                    setTableFilter((prev) =>
                      prev === q.order.tableId ? 'All' : q.order.tableId
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors ${
                    selected
                      ? 'bg-[#8B1E3F] border-[#8B1E3F] text-white'
                      : q.queueRank === 1
                      ? isDark
                        ? 'bg-rose-950/60 border-rose-500/60 text-rose-100 hover:bg-rose-950'
                        : 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100'
                      : isDark
                      ? 'bg-slate-950 border-slate-800 text-slate-200 hover:bg-slate-800'
                      : 'bg-gray-50 border-gray-200 text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <span
                    className={`font-mono font-black px-1.5 py-0.5 rounded text-[11px] ${
                      q.queueRank === 1
                        ? 'bg-amber-400 text-slate-950'
                        : isDark
                        ? 'bg-slate-800 text-sky-300'
                        : 'bg-white text-gray-900 border border-gray-200'
                    }`}
                  >
                    #{q.queueRank}
                  </span>
                  <span>
                    {q.order.tableLabel || q.order.tableId} ({q.order.orderNumber})
                  </span>
                  <span className="font-mono text-[11px] opacity-80">
                    {q.arrivalTimeStr} · {q.waitLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(allDayCounts.length > 0 || readyCounterCounts.length > 0) && (
        <div
          className={`rounded-2xl border px-4 py-3.5 space-y-3 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
          }`}
        >
          {allDayCounts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Dishes Cooking Now · ابھی پکانے والی ڈشز (Chef &amp; Table Sequence)</span>
                </span>
                <span className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                  {allDayCounts.reduce((s, c) => s + c.qty, 0)} portions to cook
                </span>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {allDayCounts.map((c) => (
                  <div
                    key={c.key}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border shrink-0 ${
                      isDark
                        ? 'bg-slate-950 border-slate-800'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <KdsDishPhoto
                      menuItemId={c.menuItemId}
                      name={c.name}
                      imageUrl={c.imageUrl}
                      dark={isDark}
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono tabular-nums font-black text-base px-2 py-0.5 rounded-md bg-amber-500 text-slate-950">
                          {c.qty}×
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                          {c.name}
                        </span>
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          isDark ? 'text-amber-300' : 'text-[#8B1E3F]'
                        }`}
                      >
                        {c.urduName ? `${c.urduName} · ` : ''}
                        {c.station} · Chef: {c.chefName}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {c.tableQueues.map((tq, qIdx) => (
                          <span
                            key={`${c.key}-${tq.orderId}-${qIdx}`}
                            className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                              qIdx === 0
                                ? 'bg-[#8B1E3F] text-white'
                                : isDark
                                ? 'bg-slate-800 text-slate-200'
                                : 'bg-white text-gray-800 border border-gray-200'
                            }`}
                          >
                            #{tq.rank} {tq.tableLabel} ({tq.qty}×)
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {readyCounterCounts.length > 0 && (
            <div
              className={`space-y-2 ${
                allDayCounts.length > 0
                  ? isDark
                    ? 'pt-2.5 border-t border-slate-800'
                    : 'pt-2.5 border-t border-gray-200'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className={isDark ? 'text-emerald-300' : 'text-emerald-800'}>
                    Ready Counter (Pre-Made / Prepared) · تیار شدہ ڈشز (Chef &amp; Table)
                  </span>
                </span>
                <span className={`text-xs font-mono ${isDark ? 'text-emerald-300/80' : 'text-emerald-700'}`}>
                  {readyCounterCounts.reduce((s, c) => s + c.qty, 0)} portions ready
                </span>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {readyCounterCounts.map((c) => (
                  <div
                    key={`ready-${c.key}`}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border shrink-0 ${
                      isDark
                        ? 'bg-emerald-950/35 border-emerald-700/50'
                        : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <KdsDishPhoto
                      menuItemId={c.menuItemId}
                      name={c.name}
                      imageUrl={c.imageUrl}
                      dark={isDark}
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono tabular-nums font-black text-base px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                          {c.qty}×
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                          {c.name}
                        </span>
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          isDark ? 'text-emerald-300' : 'text-emerald-800'
                        }`}
                      >
                        {c.urduName ? `${c.urduName} · ` : ''}
                        {c.isPreMade ? 'Pre-Made' : 'Ready'} · {c.chefName}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {c.tableQueues.map((tq, qIdx) => (
                          <span
                            key={`r-${c.key}-${tq.orderId}-${qIdx}`}
                            className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                              isDark
                                ? 'bg-emerald-900/70 text-emerald-100'
                                : 'bg-white text-emerald-900 border border-emerald-200'
                            }`}
                          >
                            #{tq.rank} {tq.tableLabel} ({tq.qty}×)
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
