import React from 'react';

interface FloorMetricsStripProps {
  qrOnlineCount: number;
  totalTables: number;
  occupiedCount: number;
  pendingOrdersCount: number;
  helpTablesCount: number;
}

export const FloorMetricsStrip: React.FC<FloorMetricsStripProps> = ({
  qrOnlineCount,
  totalTables,
  occupiedCount,
  pendingOrdersCount,
  helpTablesCount,
}) => {
  const freeCount = Math.max(0, totalTables - occupiedCount);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4">
        <div className="text-xs font-semibold text-emerald-900">Khali Tables · خالی ٹیبل</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
          {freeCount} / {totalTables}
        </div>
        <div className="text-xs text-emerald-800 mt-1">
          Ready for guests · {qrOnlineCount} QR online
        </div>
      </div>
      <div className="bg-rose-50 border-2 border-rose-300 rounded-xl p-4">
        <div className="text-xs font-semibold text-rose-950">Full / Occupied · پُر ٹیبل</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-[#8B1E3F] mt-1">
          {occupiedCount} / {totalTables}
        </div>
        <div className="text-xs text-rose-900 mt-1">
          {Math.round((occupiedCount / Math.max(1, totalTables)) * 100)}% floor seated
        </div>
      </div>
      <div className={`rounded-xl p-4 border-2 ${pendingOrdersCount > 0 ? 'bg-blue-50 border-blue-400' : 'bg-white border-gray-200'}`}>
        <div className="text-xs text-gray-600 font-medium">Incoming Mobile Orders</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-blue-600 mt-1">
          {pendingOrdersCount}
        </div>
        <div className="text-xs text-blue-700 mt-1">Awaiting 1-tap approval</div>
      </div>
      <div className={`rounded-xl p-4 border-2 ${helpTablesCount > 0 ? 'bg-red-50 border-red-400' : 'bg-white border-gray-200'}`}>
        <div className="text-xs text-gray-600 font-medium">Waiter Calls Active</div>
        <div
          className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
            helpTablesCount > 0 ? 'text-red-600' : 'text-emerald-700'
          }`}
        >
          {helpTablesCount}
        </div>
        <div className="text-xs text-gray-600 mt-1">
          {helpTablesCount > 0 ? 'Immediate attention needed' : 'All tables assisted'}
        </div>
      </div>
    </div>
  );
};
