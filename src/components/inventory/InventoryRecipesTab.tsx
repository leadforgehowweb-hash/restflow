import React from 'react';
import { InventoryItem, MenuItem } from '../../types/restaurant';

interface InventoryRecipesTabProps {
  currency: string;
  menu: MenuItem[];
  inventory: InventoryItem[];
}

export const InventoryRecipesTab: React.FC<InventoryRecipesTabProps> = ({
  currency,
  menu,
  inventory,
}) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
            <th className="py-2.5 pr-4">Menu Dish</th>
            <th className="py-2.5 px-3">Station</th>
            <th className="py-2.5 px-3">Ingredients Deducted per Order</th>
            <th className="py-2.5 px-3 text-right">Est. COGS</th>
            <th className="py-2.5 px-3 text-right">Menu Price (M)</th>
            <th className="py-2.5 pl-3 text-right">Gross Margin</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 text-xs">
          {menu.map((dish) => {
            const cogs = Math.round(
              dish.recipe.reduce((sum, r) => {
                const ing = inventory.find((i) => i.id === r.ingredientId);
                return sum + (ing ? ing.unitCost * r.qty : 0);
              }, 0)
            );
            const marginPct =
              dish.price > 0 ? Math.round(((dish.price - cogs) / dish.price) * 100) : 0;

            return (
              <tr key={dish.id} className="hover:bg-gray-50/70">
                <td className="py-3 pr-4 font-semibold text-gray-900">{dish.name}</td>
                <td className="py-3 px-3 text-gray-600">{dish.station}</td>
                <td className="py-3 px-3 text-gray-600">
                  {dish.recipe.length === 0
                    ? 'No BOM mapped'
                    : dish.recipe
                        .map((r) => {
                          const ing = inventory.find((i) => i.id === r.ingredientId);
                          return ing ? `${ing.name} (${r.qty} ${ing.unit})` : r.ingredientId;
                        })
                        .join(' · ')}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-700">
                  {currency}
                  {cogs}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-gray-900">
                  {currency}
                  {dish.price}
                </td>
                <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                  {marginPct}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
