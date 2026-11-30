import React, { useState } from 'react';
import { AlertTriangle, BellRing, Edit3, Trash2 } from 'lucide-react';
import { InventoryItem } from '../../types/restaurant';

interface InventoryStockTableProps {
  currency: string;
  items: InventoryItem[];
  canAdjust: boolean;
  onOpenTx: (direction: 'in' | 'out', item: InventoryItem) => void;
  onOpenEdit: (item: InventoryItem) => void;
  onDeleteItem: (id: string, name: string) => Promise<void>;
}

export const InventoryStockTable: React.FC<InventoryStockTableProps> = ({
  currency,
  items,
  canAdjust,
  onOpenTx,
  onOpenEdit,
  onDeleteItem,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
            <th className="py-2.5 pr-4">Saman / Item</th>
            <th className="py-2.5 px-3">Category &amp; SKU</th>
            <th className="py-2.5 px-3">Unit</th>
            <th className="py-2.5 px-3 text-right">On Hand</th>
            <th className="py-2.5 px-3 text-right">Alert Limit</th>
            <th className="py-2.5 px-3 text-right">Rate / Unit</th>
            <th className="py-2.5 px-3 text-right">Stock Value</th>
            <th className="py-2.5 px-3">Status</th>
            <th className="py-2.5 pl-3 text-right">IN / OUT &amp; Edit</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 text-xs">
          {items.length === 0 ? (
            <tr>
              <td colSpan={9} className="py-10 text-center text-gray-500">
                Koi item filter se match nahi hua. Upar &quot;Add New Saman / Item&quot; se naya item shamil karein.
              </td>
            </tr>
          ) : (
            items.map((item) => {
              const isOut = item.quantity <= 0;
              const isLow = item.quantity > 0 && item.quantity <= item.parLevel;
              const isSoon =
                item.parLevel > 0 &&
                item.quantity > item.parLevel &&
                item.quantity <= item.parLevel * 1.25;
              const stockValue = Math.round(item.quantity * item.unitCost);
              const pct =
                item.parLevel > 0
                  ? Math.min(100, Math.round((item.quantity / (item.parLevel * 2)) * 100))
                  : 100;

              return (
                <tr key={item.id} className="hover:bg-gray-50/70">
                  <td className="py-3 pr-4">
                    <div className="font-bold text-gray-900">{item.name}</div>
                    <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
                      {item.urduName && <span className="text-gray-700">{item.urduName} ·</span>}
                      <span>{item.supplier}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-gray-800 font-medium">{item.category}</div>
                    <div className="font-mono text-[11px] text-gray-400">{item.sku}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-md bg-gray-100 border border-gray-200 font-mono font-bold text-gray-800">
                      {item.unit}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="font-mono tabular-nums font-extrabold text-gray-900">
                      {item.quantity} {item.unit}
                    </div>
                    <div className="w-20 ml-auto h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full rounded-full ${
                          isOut
                            ? 'bg-red-500'
                            : isLow
                            ? 'bg-amber-500'
                            : isSoon
                            ? 'bg-yellow-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-600">
                    {item.parLevel} {item.unit}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-700">
                    {currency}
                    {item.unitCost.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-gray-900">
                    {currency}
                    {stockValue.toLocaleString()}
                  </td>
                  <td className="py-3 px-3">
                    {isOut ? (
                      <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 font-bold inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Out (0)
                      </span>
                    ) : isLow ? (
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold inline-flex items-center gap-1">
                        <BellRing className="w-3 h-3" />
                        Low Alert
                      </span>
                    ) : isSoon ? (
                      <span className="px-2 py-0.5 rounded-md bg-yellow-100 text-yellow-800 font-semibold">
                        Soon Low
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                        Optimal
                      </span>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canAdjust}
                        onClick={() => onOpenTx('in', item)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 font-bold disabled:opacity-40"
                        title="Stock IN (Mal Aaya)"
                      >
                        + IN
                      </button>
                      <button
                        type="button"
                        disabled={!canAdjust || item.quantity <= 0}
                        onClick={() => onOpenTx('out', item)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 font-bold disabled:opacity-40"
                        title="Stock OUT (Mal Nikla)"
                      >
                        - OUT
                      </button>
                      <button
                        type="button"
                        disabled={!canAdjust}
                        onClick={() => onOpenEdit(item)}
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-100 disabled:opacity-40"
                        title="Edit Item / Unit / Alert Limit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteId === item.id ? (
                        <span className="inline-flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-1.5 py-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteItem(item.id, item.name);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[11px] font-bold text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-gray-500 hover:text-gray-800"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAdjust}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-200 disabled:opacity-40"
                          title="Delete Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
