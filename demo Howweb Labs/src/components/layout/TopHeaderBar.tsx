import React from 'react';
import { AlertTriangle, Bell, Menu, QrCode, Smartphone, X } from 'lucide-react';
import {
  BranchProfile,
  InventoryItem,
  Permission,
  PublicRestaurantState,
} from '../../types/restaurant';
import { NavSection } from './types';

interface TopHeaderBarProps {
  state: PublicRestaurantState;
  activeBranch?: BranchProfile;
  currentNavLabel: string;
  hasPermission: (p: Permission) => boolean;
  setMobileMenuOpen: (open: boolean) => void;
  stockAlertOpen: boolean;
  setStockAlertOpen: React.Dispatch<React.SetStateAction<boolean>>;
  lowStockItems: InventoryItem[];
  lowStockCount: number;
  setActiveNav: (nav: NavSection) => void;
  splitGuestOpen: boolean;
  setSplitGuestOpen: React.Dispatch<React.SetStateAction<boolean>>;
  guestTableId: string;
  isVercel?: boolean;
  onOpenDemoHub: () => void;
}

export const TopHeaderBar: React.FC<TopHeaderBarProps> = ({
  state,
  activeBranch,
  currentNavLabel,
  hasPermission,
  setMobileMenuOpen,
  stockAlertOpen,
  setStockAlertOpen,
  lowStockItems,
  lowStockCount,
  setActiveNav,
  splitGuestOpen,
  setSplitGuestOpen,
  guestTableId,
  isVercel,
  onOpenDemoHub,
}) => {
  return (
    <header className="h-16 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden p-2 rounded-lg border border-gray-200 text-gray-700"
          aria-label="Open navigation"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="text-sm font-semibold text-gray-900 truncate flex items-center gap-2">
          <span className="hidden sm:inline-flex text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
            {isVercel ? 'Cloud Demo' : 'USB Demo'}
          </span>
          <span className="truncate">
            <span className="text-gray-400 font-normal">
              {state.settings.restaurantName}
              {activeBranch ? ` · ${activeBranch.name}` : ''} /{' '}
            </span>
            <span>{currentNavLabel}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenDemoHub}
          className="px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          title="Scan Guest, Waiter & Chef Mobile QR Codes"
        >
          <QrCode className="w-3.5 h-3.5 text-emerald-700" />
          <span className="hidden md:inline">Auto-Scan QRs</span>
          <span className="md:hidden">QRs</span>
        </button>
        {hasPermission('inventory:view') && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setStockAlertOpen((v) => !v)}
              className={`relative px-3 py-2 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                lowStockCount > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              }`}
              title="Pre-depletion Store Stock Notifications"
            >
              <Bell className={`w-3.5 h-3.5 ${lowStockCount > 0 ? 'text-amber-600 animate-pulse' : ''}`} />
              <span className="hidden sm:inline">Stock Alerts</span>
              {lowStockCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-mono font-extrabold leading-none">
                  {lowStockCount}
                </span>
              )}
            </button>

            {stockAlertOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3 bg-gray-900 text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold">
                      Stock Notifications · اسٹاک الرٹ
                    </div>
                    <div className="text-[11px] text-gray-300">
                      {lowStockCount > 0
                        ? `${lowStockCount} items khatam hone ke qareeb hain`
                        : 'Tamam saman stock optimal hai'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStockAlertOpen(false)}
                    className="p-1 rounded hover:bg-white/10"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                  {lowStockItems.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-500">
                      Sab saman (Chawal, Ghee, Masalay, Bundles) mojood hai.
                    </div>
                  ) : (
                    lowStockItems.map((it) => (
                      <div key={it.id} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-amber-50/40">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-gray-900 truncate flex items-center gap-1.5">
                            <AlertTriangle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                it.quantity <= 0 ? 'text-red-600' : 'text-amber-600'
                              }`}
                            />
                            <span className="truncate">{it.name}</span>
                          </div>
                          <div className="text-[11px] text-gray-500">
                            Limit: {it.parLevel} {it.unit} · {it.supplier}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-mono font-extrabold shrink-0 px-2 py-0.5 rounded ${
                            it.quantity <= 0
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {it.quantity} {it.unit}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-2.5 bg-gray-50 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNav('inventory');
                      setStockAlertOpen(false);
                    }}
                    className="w-full py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
                  >
                    Open Store Stock &amp; Restock Now
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          onClick={() => setSplitGuestOpen((v) => !v)}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            splitGuestOpen
              ? 'bg-gray-900 text-white'
              : 'bg-[#8B1E3F] text-white hover:bg-[#731834]'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>
            {splitGuestOpen
              ? 'Close Guest Phone'
              : `Guest Phone (${guestTableId})`}
          </span>
        </button>
      </div>
    </header>
  );
};
