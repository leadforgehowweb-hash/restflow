import React from 'react';
import { Tag } from 'lucide-react';
import { MenuItem } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface MenuCatalogTabProps {
  menu: MenuItem[];
  currency: string;
  canEdit: boolean;
  apiCall: ApiCallFn;
  onEditDish: (dish: MenuItem) => void;
}

export const MenuCatalogTab: React.FC<MenuCatalogTabProps> = ({
  menu,
  currency,
  canEdit,
  apiCall,
  onEditDish,
}) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
            <th className="py-2.5 pr-4">Dish</th>
            <th className="py-2.5 px-3">Category</th>
            <th className="py-2.5 px-3">KDS Station</th>
            <th className="py-2.5 px-3">Kitchen Mode · تیاری</th>
            <th className="py-2.5 px-3">Deal</th>
            <th className="py-2.5 px-3 text-right">S / M / L</th>
            <th className="py-2.5 px-3">Availability</th>
            <th className="py-2.5 pl-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {menu.map((dish) => {
            const isPreMade = dish.prepMode === 'pre_made';
            return (
              <tr key={dish.id} className="hover:bg-gray-50/70">
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    {dish.imageUrl ? (
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 shrink-0" />
                    )}
                    <div>
                      <div className="font-semibold text-gray-900">{dish.name}</div>
                      <div className="text-[11px] text-gray-500 max-w-xs truncate">
                        {dish.chefName ? `Chef: ${dish.chefName}` : 'Kitchen Team'} ·{' '}
                        {dish.allergens.length > 0 ? dish.allergens.join(', ') : 'Standard'}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-gray-600">
                  <div>{dish.category}</div>
                  {dish.subCategory && (
                    <div className="text-[11px] text-gray-400">{dish.subCategory}</div>
                  )}
                </td>
                <td className="py-3 px-3 text-gray-600">{dish.station}</td>
                <td className="py-3 px-3">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() =>
                      apiCall(
                        '/api/menu',
                        'POST',
                        {
                          id: dish.id,
                          prepMode: isPreMade ? 'cook_to_order' : 'pre_made',
                        },
                        `${dish.name} -> ${
                          isPreMade
                            ? 'Cook to Order (Cooking me ayegi)'
                            : 'Pre-Made (Direct Ready me ayegi)'
                        }.`
                      )
                    }
                    className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-colors whitespace-nowrap disabled:opacity-50 ${
                      isPreMade
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {isPreMade ? 'Pre-Made · Ready ✓' : 'Live Cook · Cooking 🔥'}
                  </button>
                </td>
                <td className="py-3 px-3">
                  {dish.deal ? (
                    <span className="font-semibold text-[#8B1E3F] inline-flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      {dish.deal.label}
                    </span>
                  ) : (
                    <span className="text-gray-400">None</span>
                  )}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-800">
                  {currency}
                  {dish.sizes.S} / {currency}
                  {dish.sizes.M} / {currency}
                  {dish.sizes.L}
                </td>
                <td className="py-3 px-3">
                  <button
                    disabled={!canEdit}
                    onClick={() =>
                      apiCall(
                        '/api/menu',
                        'POST',
                        { id: dish.id, available: !dish.available },
                        `${dish.name} marked ${!dish.available ? 'Available' : 'Sold Out'}.`
                      )
                    }
                    className={`font-semibold ${
                      dish.available ? 'text-emerald-700' : 'text-red-700'
                    } disabled:opacity-50`}
                  >
                    {dish.available ? 'In Stock' : '86 / Sold Out'}
                  </button>
                </td>
                <td className="py-3 pl-3 text-right">
                  <button
                    disabled={!canEdit}
                    onClick={() => onEditDish(dish)}
                    className="px-3 py-1 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
