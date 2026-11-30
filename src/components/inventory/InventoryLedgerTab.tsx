import React, { useMemo, useState } from 'react';
import { InventoryItem, InventoryLog } from '../../types/restaurant';

interface InventoryLedgerTabProps {
  currency: string;
  inventory: InventoryItem[];
  inventoryLogs: InventoryLog[];
}

export const InventoryLedgerTab: React.FC<InventoryLedgerTabProps> = ({
  currency,
  inventory,
  inventoryLogs,
}) => {
  const [logDirectionFilter, setLogDirectionFilter] = useState<'all' | 'in' | 'out' | 'orders'>('all');
  const [logItemFilter, setLogItemFilter] = useState<string>('all');

  const filteredLogs = useMemo(() => {
    return inventoryLogs.filter((log) => {
      if (logItemFilter !== 'all' && log.ingredientId !== logItemFilter) return false;
      const dir = log.direction || (log.delta >= 0 ? 'in' : 'out');
      if (logDirectionFilter === 'in' && dir !== 'in') return false;
      if (logDirectionFilter === 'out' && dir !== 'out') return false;
      if (logDirectionFilter === 'orders' && log.reason !== 'Order Deduction') return false;
      return true;
    });
  }, [inventoryLogs, logDirectionFilter, logItemFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 border border-gray-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Movements' },
            { id: 'in', label: 'Stock IN (+ مال آیا)' },
            { id: 'out', label: 'Stock OUT (- مال نکلا)' },
            { id: 'orders', label: 'Kitchen Order Auto-Deduct' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() =>
                setLogDirectionFilter(f.id as 'all' | 'in' | 'out' | 'orders')
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                logDirectionFilter === f.id
                  ? 'bg-gray-900 text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={logItemFilter}
          onChange={(e) => setLogItemFilter(e.target.value)}
          className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white font-semibold"
        >
          <option value="all">All Store Items</option>
          {inventory.map((it) => (
            <option key={it.id} value={it.id}>
              {it.name} ({it.unit})
            </option>
          ))}
        </select>
      </div>

      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 text-xs font-extrabold text-gray-800">
          Item-wise IN / OUT Hisab Summary · ہر سامان کا کل حساب کتاب
        </div>
        <div className="overflow-x-auto max-h-64 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-white sticky top-0 border-b border-gray-200 text-[11px] text-gray-500">
              <tr>
                <th className="py-2 px-4">Item</th>
                <th className="py-2 px-3 text-right">Total IN Qty</th>
                <th className="py-2 px-3 text-right">Total IN Rs.</th>
                <th className="py-2 px-3 text-right">Total OUT Qty</th>
                <th className="py-2 px-3 text-right">Total OUT Rs.</th>
                <th className="py-2 px-4 text-right">Closing Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {inventory
                .filter((it) => logItemFilter === 'all' || it.id === logItemFilter)
                .map((it) => (
                  <tr key={it.id} className="hover:bg-gray-50">
                    <td className="py-2 px-4 font-bold text-gray-900">
                      {it.name}{' '}
                      <span className="font-mono text-[11px] text-gray-400">
                        ({it.unit})
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-700">
                      +{(it.totalInQty || 0).toLocaleString()} {it.unit}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-emerald-700">
                      {currency}
                      {(it.totalInAmount || 0).toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-semibold text-rose-700">
                      -{(it.totalOutQty || 0).toLocaleString()} {it.unit}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-rose-700">
                      {currency}
                      {(it.totalOutAmount || 0).toLocaleString()}
                    </td>
                    <td className="py-2 px-4 text-right font-mono font-extrabold text-gray-900">
                      {it.quantity} {it.unit}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2.5 pr-4">Date &amp; Time</th>
              <th className="py-2.5 px-3">Item</th>
              <th className="py-2.5 px-3">Type / Reason</th>
              <th className="py-2.5 px-3">Party / Note</th>
              <th className="py-2.5 px-3 text-right">Qty IN / OUT</th>
              <th className="py-2.5 px-3 text-right">Amount</th>
              <th className="py-2.5 px-3">Staff</th>
              <th className="py-2.5 pl-3 text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-xs">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-gray-500">
                  No IN/OUT entries found for this filter.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const isIn = (log.direction || (log.delta >= 0 ? 'in' : 'out')) === 'in';
                const unit = log.unit || '';
                return (
                  <tr key={log.id} className="hover:bg-gray-50/70">
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-[11px] text-gray-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      {new Date(log.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-gray-900">
                      {log.ingredientName}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          isIn
                            ? 'bg-emerald-50 text-emerald-700'
                            : log.reason === 'Order Deduction'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {isIn ? 'IN' : 'OUT'} · {log.reason}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-gray-600">
                      <div>{log.supplierOrParty || '—'}</div>
                      {log.note && <div className="text-[11px] text-gray-400">{log.note}</div>}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums font-extrabold ${
                        isIn ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {log.delta >= 0 ? `+${log.delta}` : log.delta} {unit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-gray-800">
                      {currency}
                      {(log.totalValue || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-gray-600">{log.actorName}</td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-bold text-gray-900">
                      {log.newQuantity} {unit}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
