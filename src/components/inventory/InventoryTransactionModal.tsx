import React, { useMemo, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, X } from 'lucide-react';
import { InventoryItem, InventoryLogReason } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface InventoryTransactionModalProps {
  currency: string;
  inventory: InventoryItem[];
  initialDirection: 'in' | 'out';
  initialItem?: InventoryItem;
  canAdjust: boolean;
  apiCall: ApiCallFn;
  onClose: () => void;
}

export const InventoryTransactionModal: React.FC<InventoryTransactionModalProps> = ({
  currency,
  inventory,
  initialDirection,
  initialItem,
  canAdjust,
  apiCall,
  onClose,
}) => {
  const defaultItem = initialItem || inventory[0];
  const [txDirection, setTxDirection] = useState<'in' | 'out'>(initialDirection);
  const [txItemId, setTxItemId] = useState<string>(defaultItem ? defaultItem.id : '');
  const [txQty, setTxQty] = useState<string>(initialDirection === 'in' ? '10' : '1');
  const [txUnitCost, setTxUnitCost] = useState<string>(
    defaultItem ? String(defaultItem.unitCost) : '0'
  );
  const [txReason, setTxReason] = useState<InventoryLogReason>(
    initialDirection === 'in' ? 'Stock IN (Purchase)' : 'Stock OUT (Kitchen Use)'
  );
  const [txParty, setTxParty] = useState(
    initialDirection === 'in' ? defaultItem?.supplier || '' : 'Main Kitchen'
  );
  const [txNote, setTxNote] = useState('');
  const [savingTx, setSavingTx] = useState(false);

  const selectedTxItem = useMemo(
    () => inventory.find((i) => i.id === txItemId) || null,
    [inventory, txItemId]
  );

  const txNumericQty = Math.max(0, Number(txQty || 0));
  const txEffectiveRate = Math.max(
    0,
    Number(txUnitCost !== '' ? txUnitCost : selectedTxItem?.unitCost || 0)
  );
  const txEstimatedTotal = Math.round(txNumericQty * txEffectiveRate);
  const txProjectedBalance = selectedTxItem
    ? Number(
        (
          selectedTxItem.quantity +
          (txDirection === 'in' ? txNumericQty : -txNumericQty)
        ).toFixed(2)
      )
    : 0;

  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdjust || !selectedTxItem) return;
    setSavingTx(true);
    const res = await apiCall(
      '/api/inventory/transaction',
      'POST',
      {
        ingredientId: selectedTxItem.id,
        direction: txDirection,
        qty: txNumericQty,
        unitCost: txEffectiveRate,
        reason: txReason,
        supplierOrParty: txParty.trim() || undefined,
        note: txNote.trim() || undefined,
      },
      txDirection === 'in'
        ? `Stock IN: +${txNumericQty} ${selectedTxItem.unit} ${selectedTxItem.name} added.`
        : `Stock OUT: -${txNumericQty} ${selectedTxItem.unit} ${selectedTxItem.name} issued.`
    );
    setSavingTx(false);
    if (res.ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleTransactionSubmit}
        className="bg-white w-full max-w-md rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4 my-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-gray-900">
              Stock IN / OUT Entry · آمد و خرچ اندراج
            </h3>
            <p className="text-xs text-gray-500">
              Saman aane (IN) ya nikalne (OUT) ka mukammal hisab darj karein.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setTxDirection('in');
              setTxReason('Stock IN (Purchase)');
              setTxParty(selectedTxItem?.supplier || '');
            }}
            className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
              txDirection === 'in'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ArrowDownCircle className="w-4 h-4" />
            <span>Stock IN (+ مال آیا)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTxDirection('out');
              setTxReason('Stock OUT (Kitchen Use)');
              setTxParty('Main Kitchen');
            }}
            className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
              txDirection === 'out'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ArrowUpCircle className="w-4 h-4" />
            <span>Stock OUT (- مال نکلا)</span>
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Select Item · سامان منتخب کریں
            </label>
            <select
              value={txItemId}
              onChange={(e) => {
                const next = inventory.find((x) => x.id === e.target.value);
                setTxItemId(e.target.value);
                if (next) {
                  setTxUnitCost(String(next.unitCost));
                  if (txDirection === 'in') setTxParty(next.supplier);
                }
              }}
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white font-semibold"
            >
              {inventory.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} — Bal: {it.quantity} {it.unit} (Alert: {it.parLevel} {it.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Quantity ({selectedTxItem?.unit || 'unit'}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={txQty}
                onChange={(e) => setTxQty(e.target.value)}
                className="w-full text-sm font-mono border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Rate per {selectedTxItem?.unit || 'unit'} ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={txUnitCost}
                onChange={(e) => setTxUnitCost(e.target.value)}
                className="w-full text-sm font-mono border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Reason · وجہ
              </label>
              <select
                value={txReason}
                onChange={(e) => setTxReason(e.target.value as InventoryLogReason)}
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white"
              >
                {txDirection === 'in' ? (
                  <>
                    <option value="Stock IN (Purchase)">Stock IN (Purchase / Khareed)</option>
                    <option value="Restock">Restock (Store Refill)</option>
                    <option value="Audit Adjustment">Audit Adjustment (+)</option>
                  </>
                ) : (
                  <>
                    <option value="Stock OUT (Kitchen Use)">Stock OUT (Kitchen Issue)</option>
                    <option value="Waste / Spoilage">Waste / Spoilage (Zaya)</option>
                    <option value="Audit Adjustment">Audit Adjustment (-)</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                {txDirection === 'in' ? 'Supplier / Shop' : 'Issued To / Dept'}
              </label>
              <input
                type="text"
                value={txParty}
                onChange={(e) => setTxParty(e.target.value)}
                placeholder={txDirection === 'in' ? 'Vendor name' : 'Main Kitchen / Tandoor'}
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Note / Bill No. (Optional)
            </label>
            <input
              type="text"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              placeholder="e.g. Cash bill #412 / Evening shift issue"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          {selectedTxItem && (
            <div
              className={`rounded-xl border p-3 text-xs space-y-1 ${
                txProjectedBalance < 0
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : txProjectedBalance <= selectedTxItem.parLevel
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-gray-50 border-gray-200 text-gray-800'
              }`}
            >
              <div className="flex justify-between font-bold">
                <span>Entry Amount ({txDirection.toUpperCase()}):</span>
                <span className="font-mono">
                  {currency}
                  {txEstimatedTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>New Balance After Save:</span>
                <span className="font-mono font-extrabold">
                  {txProjectedBalance} {selectedTxItem.unit}
                </span>
              </div>
              {txProjectedBalance < 0 && (
                <div className="font-bold text-red-700 pt-1">
                  Warning: Stock on hand is only {selectedTxItem.quantity} {selectedTxItem.unit}.
                </div>
              )}
              {txProjectedBalance >= 0 && txProjectedBalance <= selectedTxItem.parLevel && (
                <div className="font-bold text-amber-800 pt-1">
                  Note: New balance is at/below Alert Limit ({selectedTxItem.parLevel}{' '}
                  {selectedTxItem.unit}) — Low Stock Notification will trigger!
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={savingTx || !selectedTxItem || txProjectedBalance < 0}
            className={`px-5 py-2 rounded-lg text-white text-xs font-extrabold disabled:opacity-40 ${
              txDirection === 'in'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {savingTx
              ? 'Saving...'
              : txDirection === 'in'
              ? 'Confirm Stock IN (+)'
              : 'Confirm Stock OUT (-)'}
          </button>
        </div>
      </form>
    </div>
  );
};
