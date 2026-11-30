import React, { useMemo, useState } from 'react';
import { Flame, Plus } from 'lucide-react';
import {
  DealBundleItem,
  MenuItem,
  Permission,
  PortionSize,
  PromoDeal,
  PublicRestaurantState,
} from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { MenuCatalogTab } from './menu/MenuCatalogTab';
import { DealsBuilderTab } from './menu/DealsBuilderTab';
import { TableZonesManagerTab } from './menu/TableZonesManagerTab';
import { MenuDishModal } from './menu/MenuDishModal';
import { DealBuilderModal } from './menu/DealBuilderModal';

interface MenuDealsViewProps {
  state: PublicRestaurantState;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  onOpenGuestTable: (tableId: string) => void;
}

export const MenuDealsView: React.FC<MenuDealsViewProps> = ({
  state,
  hasPermission,
  apiCall,
  onOpenGuestTable,
}) => {
  const [subTab, setSubTab] = useState<'menu' | 'deals' | 'qr'>('menu');
  const [editingDish, setEditingDish] = useState<Partial<MenuItem> | null>(null);
  const [editingDeal, setEditingDeal] = useState<Partial<PromoDeal> | null>(null);

  const currency = state.settings.currency;
  const canEdit = hasPermission('menu:edit');
  const chefOptions = useMemo(
    () => state.staff.filter((s) => s.role === 'chef'),
    [state.staff]
  );

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish) return;
    const price = Number(editingDish.price || 180);
    const res = await apiCall(
      '/api/menu',
      'POST',
      {
        ...editingDish,
        price,
        sizes: {
          S: Math.round(price * 0.8),
          M: price,
          L: Math.round(price * 1.3),
        },
      },
      `Saved ${editingDish.name || 'dish'} to live QR menu.`
    );
    if (res.ok) setEditingDish(null);
  };

  const computeOriginalForBundle = (items: DealBundleItem[]) =>
    items.reduce((sum, bi) => {
      const dish = state.menu.find((m) => m.id === bi.menuItemId);
      if (!dish) return sum;
      const sz: PortionSize = bi.size || 'M';
      return sum + (dish.sizes[sz] ?? dish.price) * bi.qty;
    }, 0);

  const handleSaveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeal) return;
    const bundleItems = (editingDeal.items || []).filter((i) => i.menuItemId && i.qty > 0);
    if (bundleItems.length === 0) return;

    const autoOrig = computeOriginalForBundle(bundleItems);
    const origPrice = Number(editingDeal.originalPrice || autoOrig || 500);
    const dealPrice = Number(editingDeal.dealPrice || Math.round(origPrice * 0.8));

    const res = await apiCall(
      '/api/deals',
      'POST',
      {
        ...editingDeal,
        items: bundleItems,
        originalPrice: origPrice,
        dealPrice,
      },
      `Saved deal "${editingDeal.title || 'Combo Deal'}" to live QR menu.`
    );
    if (res.ok) setEditingDeal(null);
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="w-full bg-white border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-gray-100 rounded-lg">
          <button
            onClick={() => setSubTab('menu')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              subTab === 'menu' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
            }`}
          >
            Menu Dishes ({state.menu.length})
          </button>
          <button
            onClick={() => setSubTab('deals')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1 ${
              subTab === 'deals' ? 'bg-white text-[#8B1E3F] shadow-xs' : 'text-gray-600'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Deals &amp; Combos ({state.deals.length})</span>
          </button>
          <button
            onClick={() => setSubTab('qr')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              subTab === 'qr' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
            }`}
          >
            Tables, Sections &amp; QR ({state.tables.length})
          </button>
        </div>

        {subTab === 'menu' && canEdit && (
          <button
            onClick={() =>
              setEditingDish({
                name: '',
                category: 'Mains',
                price: 260,
                description: '',
                spiceLevel: 1,
                allergens: [],
                station: 'Main',
                prepMode: 'cook_to_order',
                available: true,
                deal: null,
              })
            }
            className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#731834]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Dish</span>
          </button>
        )}

        {subTab === 'deals' && canEdit && (
          <button
            onClick={() => {
              const firstDish = state.menu[0];
              const secondDish = state.menu[1] || state.menu[0];
              const initItems: DealBundleItem[] = firstDish
                ? [
                    { menuItemId: firstDish.id, qty: 1, size: 'M' },
                    ...(secondDish && secondDish.id !== firstDish.id
                      ? [{ menuItemId: secondDish.id, qty: 1, size: 'M' as PortionSize }]
                      : []),
                  ]
                : [];
              const orig = computeOriginalForBundle(initItems);
              setEditingDeal({
                title: '',
                urduTitle: '',
                description: '',
                badge: 'Special Deal',
                items: initItems,
                originalPrice: orig,
                dealPrice: Math.round(orig * 0.8),
                imageUrl: firstDish?.imageUrl || '',
                active: true,
                featured: true,
              });
            }}
            className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#731834]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Deal</span>
          </button>
        )}
      </div>

      {subTab === 'deals' ? (
        <DealsBuilderTab
          deals={state.deals}
          currency={currency}
          canEdit={canEdit}
          apiCall={apiCall}
          onEditDeal={setEditingDeal}
        />
      ) : subTab === 'menu' ? (
        <MenuCatalogTab
          menu={state.menu}
          currency={currency}
          canEdit={canEdit}
          apiCall={apiCall}
          onEditDish={setEditingDish}
        />
      ) : (
        <TableZonesManagerTab
          tables={state.tables}
          tableZones={state.tableZones}
          canEdit={canEdit}
          apiCall={apiCall}
          onOpenGuestTable={onOpenGuestTable}
        />
      )}

      {editingDish && (
        <MenuDishModal
          editingDish={editingDish}
          setEditingDish={setEditingDish}
          currency={currency}
          chefOptions={chefOptions}
          onSubmit={handleSaveDish}
        />
      )}

      {editingDeal && (
        <DealBuilderModal
          editingDeal={editingDeal}
          setEditingDeal={setEditingDeal}
          menu={state.menu}
          currency={currency}
          computeOriginalForBundle={computeOriginalForBundle}
          onSubmit={handleSaveDeal}
        />
      )}
    </div>
  );
};
