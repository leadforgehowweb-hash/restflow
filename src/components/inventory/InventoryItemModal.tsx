import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  INVENTORY_CATEGORY_OPTIONS,
  INVENTORY_UNIT_OPTIONS,
  InventoryItem,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

const PRESET_UNIT_VALUES = INVENTORY_UNIT_OPTIONS.map((u) => u.value);

interface InventoryItemModalProps {
  currency: string;
  initialItem: InventoryItem | null;
  allCategories: string[];
  canAdjust: boolean;
  apiCall: ApiCallFn;
  onClose: () => void;
}

export const InventoryItemModal: React.FC<InventoryItemModalProps> = ({
  currency,
  initialItem,
  allCategories,
  canAdjust,
  apiCall,
  onClose,
}) => {
  const editingItemId = initialItem?.id || null;
  const [itemName, setItemName] = useState(initialItem?.name || '');
  const [itemUrduName, setItemUrduName] = useState(initialItem?.urduName || '');
  const [itemSku, setItemSku] = useState(initialItem?.sku || '');
  const [itemCategoryMode, setItemCategoryMode] = useState<'preset' | 'custom'>(
    initialItem && !INVENTORY_CATEGORY_OPTIONS.includes(initialItem.category)
      ? 'custom'
      : 'preset'
  );
  const [itemCategory, setItemCategory] = useState(
    initialItem && INVENTORY_CATEGORY_OPTIONS.includes(initialItem.category)
      ? initialItem.category
      : 'Grains & Rice'
  );
  const [itemCustomCategory, setItemCustomCategory] = useState(
    initialItem && !INVENTORY_CATEGORY_OPTIONS.includes(initialItem.category)
      ? initialItem.category
      : ''
  );
  const [itemUnitMode, setItemUnitMode] = useState<'preset' | 'custom'>(
    initialItem && !PRESET_UNIT_VALUES.includes(initialItem.unit) ? 'custom' : 'preset'
  );
  const [itemUnit, setItemUnit] = useState(
    initialItem && PRESET_UNIT_VALUES.includes(initialItem.unit) ? initialItem.unit : 'kg'
  );
  const [itemCustomUnit, setItemCustomUnit] = useState(
    initialItem && !PRESET_UNIT_VALUES.includes(initialItem.unit) ? initialItem.unit : ''
  );
  const [itemQty, setItemQty] = useState(initialItem ? String(initialItem.quantity) : '10');
  const [itemParLevel, setItemParLevel] = useState(
    initialItem ? String(initialItem.parLevel) : '5'
  );
  const [itemUnitCost, setItemUnitCost] = useState(
    initialItem ? String(initialItem.unitCost) : '250'
  );
  const [itemSupplier, setItemSupplier] = useState(initialItem?.supplier || '');
  const [itemNotes, setItemNotes] = useState(initialItem?.notes || '');
  const [savingItem, setSavingItem] = useState(false);

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdjust) return;
    const resolvedUnit =
      itemUnitMode === 'custom' ? itemCustomUnit.trim() : itemUnit.trim();
    const resolvedCategory =
      itemCategoryMode === 'custom'
        ? itemCustomCategory.trim() || 'General Store'
        : itemCategory;
    if (!itemName.trim() || !resolvedUnit) return;

    setSavingItem(true);
    const res = await apiCall(
      '/api/inventory/items',
      'POST',
      {
        id: editingItemId || undefined,
        name: itemName.trim(),
        urduName: itemUrduName.trim() || undefined,
        sku: itemSku.trim() || undefined,
        category: resolvedCategory,
        unit: resolvedUnit,
        quantity: Number(itemQty || 0),
        parLevel: Number(itemParLevel || 0),
        unitCost: Number(itemUnitCost || 0),
        supplier: itemSupplier.trim() || undefined,
        notes: itemNotes.trim() || undefined,
      },
      editingItemId
        ? `${itemName.trim()} settings updated.`
        : `${itemName.trim()} (${resolvedUnit}) store me add ho gaya!`
    );
    setSavingItem(false);
    if (res.ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSaveItem}
        className="bg-white w-full max-w-lg rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4 my-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-gray-900">
              {editingItemId
                ? 'Edit Store Saman / Alert Settings'
                : 'Add New Saman / Store Item'}
            </h3>
            <p className="text-xs text-gray-500">
              KG, Liters, Pieces, Bundle, Dozen (درجن) ya apni marzi ki koi bhi unit set karein.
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Item Name (English) *
            </label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Super Kernel Basmati Rice"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Urdu Name (Optional)
            </label>
            <input
              type="text"
              value={itemUrduName}
              onChange={(e) => setItemUrduName(e.target.value)}
              placeholder="مثلاً باسمتی چاول / دیسی گھی"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Category · قسم
            </label>
            <select
              value={itemCategoryMode === 'custom' ? '__custom__' : itemCategory}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setItemCategoryMode('custom');
                } else {
                  setItemCategoryMode('preset');
                  setItemCategory(e.target.value);
                }
              }}
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white"
            >
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">+ Custom Category...</option>
            </select>
            {itemCategoryMode === 'custom' && (
              <input
                type="text"
                required
                value={itemCustomCategory}
                onChange={(e) => setItemCustomCategory(e.target.value)}
                placeholder="Type custom category..."
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 mt-1.5"
              />
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              SKU / Code (Optional)
            </label>
            <input
              type="text"
              value={itemSku}
              onChange={(e) => setItemSku(e.target.value)}
              placeholder="Auto generated if blank"
              className="w-full text-xs font-mono border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-gray-800">
              Measurement Unit · ناپ تول کی اکائی *
            </label>
            <button
              type="button"
              onClick={() =>
                setItemUnitMode((m) => (m === 'preset' ? 'custom' : 'preset'))
              }
              className="text-[11px] font-bold text-[#8B1E3F] hover:underline"
            >
              {itemUnitMode === 'preset' ? '+ Write Custom Unit' : 'Choose Preset Unit'}
            </button>
          </div>

          {itemUnitMode === 'preset' ? (
            <div className="grid grid-cols-3 gap-1.5">
              {INVENTORY_UNIT_OPTIONS.map((u) => (
                <button
                  key={u.value}
                  type="button"
                  onClick={() => setItemUnit(u.value)}
                  className={`px-2 py-1.5 rounded-lg border text-left transition-colors ${
                    itemUnit === u.value
                      ? 'bg-[#8B1E3F] border-[#8B1E3F] text-white'
                      : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <div className="text-xs font-extrabold font-mono">{u.value}</div>
                  <div
                    className={`text-[10px] truncate ${
                      itemUnit === u.value ? 'text-white/90' : 'text-gray-500'
                    }`}
                  >
                    {u.urdu}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <input
              type="text"
              required
              value={itemCustomUnit}
              onChange={(e) => setItemCustomUnit(e.target.value)}
              placeholder="e.g. tin, bottle, crate, tray, jar, box..."
              className="w-full text-xs border border-gray-300 rounded-lg px-3 py-2 bg-white font-semibold"
            />
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              {editingItemId ? 'Current Stock' : 'Opening Stock'} (
              {itemUnitMode === 'custom' ? itemCustomUnit || 'unit' : itemUnit})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={itemQty}
              onChange={(e) => setItemQty(e.target.value)}
              className="w-full text-sm font-mono border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-amber-800 block mb-1">
              Alert Limit (Par) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={itemParLevel}
              onChange={(e) => setItemParLevel(e.target.value)}
              className="w-full text-sm font-mono border border-amber-300 bg-amber-50/40 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Rate / Unit ({currency})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={itemUnitCost}
              onChange={(e) => setItemUnitCost(e.target.value)}
              className="w-full text-sm font-mono border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Supplier / Mandi / Shop
            </label>
            <input
              type="text"
              value={itemSupplier}
              onChange={(e) => setItemSupplier(e.target.value)}
              placeholder="e.g. Akbari Mandi / Metro"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
              placeholder="Storage location / brand info"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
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
            disabled={savingItem}
            className="px-5 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-extrabold hover:bg-[#731834] disabled:opacity-50"
          >
            {savingItem
              ? 'Saving...'
              : editingItemId
              ? 'Update Item & Alert Limit'
              : 'Save Item to Store'}
          </button>
        </div>
      </form>
    </div>
  );
};
