import React from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { DealBundleItem, MenuItem, PortionSize, PromoDeal } from '../../types/restaurant';

interface DealBuilderModalProps {
  editingDeal: Partial<PromoDeal>;
  setEditingDeal: React.Dispatch<React.SetStateAction<Partial<PromoDeal> | null>>;
  menu: MenuItem[];
  currency: string;
  computeOriginalForBundle: (items: DealBundleItem[]) => number;
  onSubmit: (e: React.FormEvent) => void;
}

export const DealBuilderModal: React.FC<DealBuilderModalProps> = ({
  editingDeal,
  setEditingDeal,
  menu,
  currency,
  computeOriginalForBundle,
  onSubmit,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="bg-white w-full max-w-lg rounded-2xl border border-gray-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-900">
            {editingDeal.id ? `Edit Deal: ${editingDeal.title}` : 'Create New Combo Deal'}
          </h3>
          <button
            type="button"
            onClick={() => setEditingDeal(null)}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Deal Title (English)
              </label>
              <input
                required
                placeholder="e.g. Weekend Family Platter"
                value={editingDeal.title || ''}
                onChange={(e) =>
                  setEditingDeal((prev) => ({ ...prev!, title: e.target.value }))
                }
                className="w-full border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Urdu Title (اردو نام - optional)
              </label>
              <input
                dir="rtl"
                placeholder="مثال: فیملی اسپیشل ڈیل"
                value={editingDeal.urduTitle || ''}
                onChange={(e) =>
                  setEditingDeal((prev) => ({ ...prev!, urduTitle: e.target.value }))
                }
                className="w-full border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="space-y-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-800">
                Included Dishes in Deal ({(editingDeal.items || []).length})
              </span>
              <button
                type="button"
                onClick={() => {
                  const first = menu[0];
                  if (!first) return;
                  const nextItems = [
                    ...(editingDeal.items || []),
                    { menuItemId: first.id, qty: 1, size: 'M' as PortionSize },
                  ];
                  const nextOrig = computeOriginalForBundle(nextItems);
                  setEditingDeal((prev) => ({
                    ...prev!,
                    items: nextItems,
                    originalPrice: nextOrig,
                  }));
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 font-semibold text-[#8B1E3F] hover:bg-rose-50 inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Item</span>
              </button>
            </div>

            {(editingDeal.items || []).map((bi, idx) => (
              <div key={`${bi.menuItemId}-${idx}`} className="flex items-center gap-2">
                <select
                  value={bi.menuItemId}
                  onChange={(e) => {
                    const nextItems = [...(editingDeal.items || [])];
                    nextItems[idx] = { ...nextItems[idx], menuItemId: e.target.value };
                    const nextOrig = computeOriginalForBundle(nextItems);
                    setEditingDeal((prev) => ({
                      ...prev!,
                      items: nextItems,
                      originalPrice: nextOrig,
                    }));
                  }}
                  className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 bg-white"
                >
                  {menu.map((dish) => (
                    <option key={dish.id} value={dish.id}>
                      {dish.name} ({currency}
                      {dish.price})
                    </option>
                  ))}
                </select>
                <select
                  value={bi.size || 'M'}
                  onChange={(e) => {
                    const nextItems = [...(editingDeal.items || [])];
                    nextItems[idx] = { ...nextItems[idx], size: e.target.value as PortionSize };
                    const nextOrig = computeOriginalForBundle(nextItems);
                    setEditingDeal((prev) => ({
                      ...prev!,
                      items: nextItems,
                      originalPrice: nextOrig,
                    }));
                  }}
                  className="w-14 border border-gray-200 rounded-lg px-1.5 py-1.5 bg-white font-mono"
                >
                  <option value="S">S</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={bi.qty}
                  onChange={(e) => {
                    const nextItems = [...(editingDeal.items || [])];
                    nextItems[idx] = { ...nextItems[idx], qty: Math.max(1, Number(e.target.value)) };
                    const nextOrig = computeOriginalForBundle(nextItems);
                    setEditingDeal((prev) => ({
                      ...prev!,
                      items: nextItems,
                      originalPrice: nextOrig,
                    }));
                  }}
                  className="w-14 border border-gray-200 rounded-lg px-2 py-1.5 bg-white font-mono text-center"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextItems = (editingDeal.items || []).filter((_, i) => i !== idx);
                    const nextOrig = computeOriginalForBundle(nextItems);
                    setEditingDeal((prev) => ({
                      ...prev!,
                      items: nextItems,
                      originalPrice: nextOrig,
                    }));
                  }}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Regular Price ({currency})
              </label>
              <input
                type="number"
                required
                min={10}
                value={editingDeal.originalPrice || 0}
                onChange={(e) =>
                  setEditingDeal((prev) => ({
                    ...prev!,
                    originalPrice: Number(e.target.value),
                  }))
                }
                className="w-full font-mono border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Deal Price ({currency})
              </label>
              <input
                type="number"
                required
                min={10}
                value={editingDeal.dealPrice || 0}
                onChange={(e) =>
                  setEditingDeal((prev) => ({
                    ...prev!,
                    dealPrice: Number(e.target.value),
                  }))
                }
                className="w-full font-mono font-bold text-[#8B1E3F] border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Badge Text</label>
              <input
                placeholder="Save 20%"
                value={editingDeal.badge || ''}
                onChange={(e) =>
                  setEditingDeal((prev) => ({ ...prev!, badge: e.target.value }))
                }
                className="w-full border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Description (leave blank to auto-list dishes)
            </label>
            <input
              placeholder="e.g. 1x Paneer Tikka + 2x Veg Biryani + 2x Lassi"
              value={editingDeal.description || ''}
              onChange={(e) =>
                setEditingDeal((prev) => ({ ...prev!, description: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Cover Dish Photo</label>
            <select
              value={editingDeal.imageUrl || ''}
              onChange={(e) =>
                setEditingDeal((prev) => ({ ...prev!, imageUrl: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
            >
              <option value="">Auto from first dish</option>
              {menu.map((dish) =>
                dish.imageUrl ? (
                  <option key={dish.id} value={dish.imageUrl}>
                    {dish.name} Photo
                  </option>
                ) : null
              )}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setEditingDeal(null)}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={(editingDeal.items || []).length === 0}
            className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold hover:bg-[#731834] disabled:opacity-40"
          >
            Save Deal
          </button>
        </div>
      </form>
    </div>
  );
};
