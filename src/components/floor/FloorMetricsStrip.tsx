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
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">QR Tables Online</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
          {qrOnlineCount} / {totalTables}
        </div>
        <div className="text-xs text-gray-500 mt-1">Self-ordering active</div>
      </div>
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Floor Occupancy</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-gray-900 mt-1">
          {occupiedCount} / {totalTables}
        </div>
        <div className="text-xs text-gray-500 mt-1">
          {Math.round((occupiedCount / Math.max(1, totalTables)) * 100)}% seated
        </div>
      </div>
      <div className={`rounded-xl p-4 border ${pendingOrdersCount > 0 ? 'bg-blue-50 border-blue-400' : 'bg-white border-gray-200'}`}>
        <div className="text-xs text-gray-600 font-medium">Incoming Mobile Orders</div>
        <div className="text-2xl font-bold font-mono tabular-nums text-blue-600 mt-1">
          {pendingOrdersCount}
        </div>
        <div className="text-xs text-blue-700 mt-1">Awaiting 1-tap approval</div>
      </div>
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="text-xs text-gray-500">Waiter Calls Active</div>
        <div
          className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
            helpTablesCount > 0 ? 'text-amber-600' : 'text-emerald-700'
          }`}
        >
          {helpTablesCount}
        </div>
        <div className="text-xs text-gray-500 mt-1">
          {helpTablesCount > 0 ? 'Immediate attention needed' : 'All tables assisted'}
        </div>
      </div>
    </div>
  );
};
