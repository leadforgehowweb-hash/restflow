import React, { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowDownUp,
  ArrowUpCircle,
  BellRing,
  BookOpen,
  PackageCheck,
  Plus,
  Search,
} from 'lucide-react';
import {
  INVENTORY_CATEGORY_OPTIONS,
  INVENTORY_UNIT_OPTIONS,
  InventoryItem,
  Permission,
  PublicRestaurantState,
} from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { InventorySummaryAndAlerts } from './inventory/InventorySummaryAndAlerts';
import { InventoryStockTable } from './inventory/InventoryStockTable';
import { InventoryLedgerTab } from './inventory/InventoryLedgerTab';
import { InventoryAlertsTab } from './inventory/InventoryAlertsTab';
import { InventoryRecipesTab } from './inventory/InventoryRecipesTab';
import { InventoryItemModal } from './inventory/InventoryItemModal';
import { InventoryTransactionModal } from './inventory/InventoryTransactionModal';

interface InventoryViewProps {
  state: PublicRestaurantState;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
}

const PRESET_UNIT_VALUES = INVENTORY_UNIT_OPTIONS.map((u) => u.value);

function getUnitLabel(unit: string): string {
  const found = INVENTORY_UNIT_OPTIONS.find((u) => u.value.toLowerCase() === unit.toLowerCase());
  return found ? `${found.value} · ${found.urdu}` : unit;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  state,
  hasPermission,
  apiCall,
}) => {
  const canAdjust = hasPermission('inventory:adjust');
  const currency = state.settings.currency;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [unitFilter, setUnitFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState<'all' | 'alerts' | 'out'>('all');
  const [activeTab, setActiveTab] = useState<'stock' | 'hisab' | 'alerts' | 'recipes'>('stock');

  const [itemModalState, setItemModalState] = useState<{ open: boolean; item: InventoryItem | null }>({
    open: false,
    item: null,
  });
  const [txModalState, setTxModalState] = useState<{
    open: boolean;
    direction: 'in' | 'out';
    item?: InventoryItem;
  }>({ open: false, direction: 'in' });

  const outOfStockItems = useMemo(
    () => state.inventory.filter((i) => i.quantity <= 0),
    [state.inventory]
  );

  const lowStockItems = useMemo(
    () => state.inventory.filter((i) => i.quantity > 0 && i.quantity <= i.parLevel),
    [state.inventory]
  );

  const warningSoonItems = useMemo(
    () =>
      state.inventory.filter(
        (i) => i.parLevel > 0 && i.quantity > i.parLevel && i.quantity <= i.parLevel * 1.25
      ),
    [state.inventory]
  );

  const totalAlertsCount = outOfStockItems.length + lowStockItems.length;

  const totalInventoryValue = useMemo(
    () => Math.round(state.inventory.reduce((sum, i) => sum + i.quantity * i.unitCost, 0)),
    [state.inventory]
  );

  const hisabTotals = useMemo(() => {
    let totalInAmount = 0;
    let totalOutAmount = 0;
    let totalInEntries = 0;
    let totalOutEntries = 0;
    for (const i of state.inventory) {
      totalInAmount += i.totalInAmount || 0;
      totalOutAmount += i.totalOutAmount || 0;
    }
    for (const l of state.inventoryLogs) {
      const dir = l.direction || (l.delta >= 0 ? 'in' : 'out');
      if (dir === 'in') totalInEntries += 1;
      else totalOutEntries += 1;
    }
    return {
      totalInAmount: Math.round(totalInAmount),
      totalOutAmount: Math.round(totalOutAmount),
      totalInEntries,
      totalOutEntries,
    };
  }, [state.inventory, state.inventoryLogs]);

  const allCategories = useMemo(() => {
    const set = new Set<string>(INVENTORY_CATEGORY_OPTIONS);
    for (const i of state.inventory) {
      if (i.category) set.add(i.category);
    }
    return Array.from(set);
  }, [state.inventory]);

  const allUnits = useMemo(() => {
    const set = new Set<string>(PRESET_UNIT_VALUES);
    for (const i of state.inventory) {
      if (i.unit) set.add(i.unit);
    }
    return Array.from(set);
  }, [state.inventory]);

  const filteredInventory = useMemo(() => {
    return state.inventory.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (unitFilter !== 'All' && item.unit !== unitFilter) return false;
      if (stockFilter === 'alerts' && item.quantity > item.parLevel) return false;
      if (stockFilter === 'out' && item.quantity > 0) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          (item.urduName || '').toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          item.supplier.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.unit.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.inventory, categoryFilter, unitFilter, stockFilter, search]);

  const openTransactionModal = (direction: 'in' | 'out', item?: InventoryItem) => {
    setTxModalState({ open: true, direction, item });
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-base sm:text-lg font-extrabold text-gray-900">
            Store Inventory &amp; Hisab Kitab · اسٹور سامان کا حساب کتاب
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Chawal, Ghee, Oil, Masalay aur Packaging — KG, Liters, Pieces, Dozen (درجن), Bundle (بنڈل) ya custom unit me IN / OUT record rakhein.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canAdjust || state.inventory.length === 0}
            onClick={() => openTransactionModal('in')}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 shadow-xs"
          >
            <ArrowDownCircle className="w-4 h-4" />
            <span>Stock IN (مال آیا)</span>
          </button>
          <button
            type="button"
            disabled={!canAdjust || state.inventory.length === 0}
            onClick={() => openTransactionModal('out')}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 shadow-xs"
          >
            <ArrowUpCircle className="w-4 h-4" />
            <span>Stock OUT (مال نکلا)</span>
          </button>
          <button
            type="button"
            disabled={!canAdjust}
            onClick={() => setItemModalState({ open: true, item: null })}
            className="px-3.5 py-2 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Saman / Item</span>
          </button>
        </div>
      </div>

      <InventorySummaryAndAlerts
        currency={currency}
        totalItems={state.inventory.length}
        totalInventoryValue={totalInventoryValue}
        hisabTotals={hisabTotals}
        outOfStockItems={outOfStockItems}
        lowStockItems={lowStockItems}
        warningSoonItems={warningSoonItems}
        canAdjust={canAdjust}
        onOpenAlertsTab={() => setActiveTab('alerts')}
        onQuickIn={(item) => openTransactionModal('in', item)}
      />

      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-gray-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('stock')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'stock'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>Store Stock ({state.inventory.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('hisab')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'hisab'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              <span>IN / OUT Hisab ({state.inventoryLogs.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'alerts'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <BellRing className={`w-3.5 h-3.5 ${totalAlertsCount > 0 ? 'text-amber-600' : ''}`} />
              <span>Stock Alerts</span>
              {totalAlertsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-mono">
                  {totalAlertsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('recipes')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'recipes'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Recipe BOM &amp; Costing</span>
            </button>
          </div>

          {activeTab === 'stock' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Chawal, Ghee, SKU, Supplier..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="All">All Categories</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="All">All Units</option>
                {allUnits.map((u) => (
                  <option key={u} value={u}>
                    {getUnitLabel(u)}
                  </option>
                ))}
              </select>

              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as 'all' | 'alerts' | 'out')}
                className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white font-semibold"
              >
                <option value="all">All Stock Status</option>
                <option value="alerts">Low &amp; Out Alerts Only</option>
                <option value="out">Out of Stock (0) Only</option>
              </select>
            </div>
          )}
        </div>

        {activeTab === 'stock' && (
          <InventoryStockTable
            currency={currency}
            items={filteredInventory}
            canAdjust={canAdjust}
            onOpenTx={(dir, item) => openTransactionModal(dir, item)}
            onOpenEdit={(item) => setItemModalState({ open: true, item })}
            onDeleteItem={async (id, name) => {
              await apiCall(
                `/api/inventory/items/${id}`,
                'DELETE',
                undefined,
                `${name} removed from store inventory.`
              );
            }}
          />
        )}

        {activeTab === 'hisab' && (
          <InventoryLedgerTab
            currency={currency}
            inventory={state.inventory}
            inventoryLogs={state.inventoryLogs}
          />
        )}

        {activeTab === 'alerts' && (
          <InventoryAlertsTab
            currency={currency}
            outOfStockItems={outOfStockItems}
            lowStockItems={lowStockItems}
            warningSoonItems={warningSoonItems}
            canAdjust={canAdjust}
            onAddNewWithLimit={() => setItemModalState({ open: true, item: null })}
            onOpenStockIn={(item) => openTransactionModal('in', item)}
            onEditItem={(item) => setItemModalState({ open: true, item })}
          />
        )}

        {activeTab === 'recipes' && (
          <InventoryRecipesTab
            currency={currency}
            menu={state.menu}
            inventory={state.inventory}
          />
        )}
      </div>

      {itemModalState.open && (
        <InventoryItemModal
          currency={currency}
          initialItem={itemModalState.item}
          allCategories={allCategories}
          canAdjust={canAdjust}
          apiCall={apiCall}
          onClose={() => setItemModalState({ open: false, item: null })}
        />
      )}

      {txModalState.open && (
        <InventoryTransactionModal
          currency={currency}
          inventory={state.inventory}
          initialDirection={txModalState.direction}
          initialItem={txModalState.item}
          canAdjust={canAdjust}
          apiCall={apiCall}
          onClose={() => setTxModalState({ open: false, direction: 'in' })}
        />
      )}
    </div>
  );
};
