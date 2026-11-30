import React from 'react';
import { X } from 'lucide-react';
import {
  DishPrepMode,
  KitchenStation,
  MenuCategory,
  MenuItem,
  StaffMember,
} from '../../types/restaurant';

interface MenuDishModalProps {
  editingDish: Partial<MenuItem>;
  setEditingDish: React.Dispatch<React.SetStateAction<Partial<MenuItem> | null>>;
  currency: string;
  chefOptions: StaffMember[];
  onSubmit: (e: React.FormEvent) => void;
}

export const MenuDishModal: React.FC<MenuDishModalProps> = ({
  editingDish,
  setEditingDish,
  currency,
  chefOptions,
  onSubmit,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="bg-white w-full max-w-md rounded-2xl border border-gray-200 p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-900">
            {editingDish.id ? `Edit ${editingDish.name}` : 'Add New Menu Dish'}
          </h3>
          <button
            type="button"
            onClick={() => setEditingDish(null)}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">Dish Name</label>
            <input
              required
              value={editingDish.name || ''}
              onChange={(e) =>
                setEditingDish((prev) => ({ ...prev!, name: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Category</label>
              <select
                value={editingDish.category || 'Mains'}
                onChange={(e) =>
                  setEditingDish((prev) => ({
                    ...prev!,
                    category: e.target.value as MenuCategory,
                  }))
                }
                className="w-full border border-gray-200 rounded-lg px-2 py-2"
              >
                <option value="Starters">Starters</option>
                <option value="Mains">Mains</option>
                <option value="Desserts">Desserts</option>
                <option value="Drinks">Drinks</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Station</label>
              <select
                value={editingDish.station || 'Main'}
                onChange={(e) =>
                  setEditingDish((prev) => ({
                    ...prev!,
                    station: e.target.value as KitchenStation,
                  }))
                }
                className="w-full border border-gray-200 rounded-lg px-2 py-2"
              >
                <option value="Grill">Grill</option>
                <option value="Fry">Fry</option>
                <option value="Bar">Bar</option>
                <option value="Main">Main</option>
                <option value="Dessert">Dessert</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Base Price ({currency})
              </label>
              <input
                type="number"
                required
                min={10}
                value={editingDish.price || 180}
                onChange={(e) =>
                  setEditingDish((prev) => ({
                    ...prev!,
                    price: Number(e.target.value),
                  }))
                }
                className="w-full font-mono border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Description</label>
            <textarea
              rows={2}
              value={editingDish.description || ''}
              onChange={(e) =>
                setEditingDish((prev) => ({ ...prev!, description: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Assigned Chef
              </label>
              <select
                value={editingDish.chefId || ''}
                onChange={(e) => {
                  const chosen = chefOptions.find((c) => c.id === e.target.value);
                  setEditingDish((prev) => ({
                    ...prev!,
                    chefId: chosen ? chosen.id : null,
                    chefName: chosen ? chosen.name : null,
                  }));
                }}
                className="w-full border border-gray-200 rounded-lg px-2 py-2 bg-white"
              >
                <option value="">Kitchen Default</option>
                {chefOptions.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Spice Level (0–3)
              </label>
              <select
                value={editingDish.spiceLevel ?? 1}
                onChange={(e) =>
                  setEditingDish((prev) => ({
                    ...prev!,
                    spiceLevel: Number(e.target.value) as 0 | 1 | 2 | 3,
                  }))
                }
                className="w-full border border-gray-200 rounded-lg px-2.5 py-2"
              >
                <option value={0}>0 · None</option>
                <option value={1}>1 · Mild</option>
                <option value={2}>2 · Medium</option>
                <option value={3}>3 · Hot</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Deal Discount %
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={editingDish.deal?.discountPct || 0}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  setEditingDish((prev) => ({
                    ...prev!,
                    deal: pct > 0 ? { label: `Deal · ${pct}%`, discountPct: pct } : null,
                  }));
                }}
                className="w-full font-mono border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-1.5">
            <label className="font-bold text-gray-800 block">
              Kitchen Prep Type · پکانے کی قسم
            </label>
            <select
              value={editingDish.prepMode || 'cook_to_order'}
              onChange={(e) =>
                setEditingDish((prev) => ({
                  ...prev!,
                  prepMode: e.target.value as DishPrepMode,
                }))
              }
              className="w-full border border-gray-200 rounded-lg px-2.5 py-2 bg-white font-semibold"
            >
              <option value="cook_to_order">
                Live Cook (Cooking me jaye · تازہ پکائیں — Fries, Roti, Tikka)
              </option>
              <option value="pre_made">
                Pre-Made (Direct Ready me jaye · پہلے سے تیار — Biryani, Dal)
              </option>
            </select>
            <p className="text-[11px] text-gray-500">
              Jo dishes pehle se bani hoti hain (Biryani, Daal) unhe Pre-Made rakhein taake order par direct Ready show hon.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setEditingDish(null)}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold hover:bg-[#731834]"
          >
            Save Dish
          </button>
        </div>
      </form>
    </div>
  );
};
