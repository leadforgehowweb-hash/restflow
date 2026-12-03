import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  ChefHat,
  KeyRound,
  Menu,
  Package,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppNotification } from '../../hooks/useRestaurantSocket';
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
  notifications: AppNotification[];
  unreadNotificationCount: number;
  soundEnabled: boolean;
  toggleSound: () => void;
  browserNotifPermission: 'default' | 'granted' | 'denied' | 'unsupported';
  requestBrowserNotifPermission: () => Promise<string>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  onOpenAlertTarget: (target: {
    kind?: AppNotification['kind'];
    tableId?: string;
    orderId?: string;
    notifId?: string;
  }) => void;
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
  notifications,
  unreadNotificationCount,
  soundEnabled,
  toggleSound,
  browserNotifPermission,
  requestBrowserNotifPermission,
  markNotificationRead: _markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
  onOpenAlertTarget,
}) => {
  const [notifInboxOpen, setNotifInboxOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notifInboxOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setNotifInboxOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifInboxOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifInboxOpen]);

  const livePendingOrders = state.orders.filter((o) => o.status === 'pending_staff');
  const liveWaiterCalls = state.tables.filter((t) => t.waiterCall.active);
  const liveCheckIns = state.tables.filter((t) => t.guestCheckInRequest?.status === 'pending');
  const badgeTotal =
    unreadNotificationCount > 0
      ? unreadNotificationCount
      : livePendingOrders.length + liveWaiterCalls.length + liveCheckIns.length;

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
        <div className="text-sm font-semibold text-gray-900 truncate">
          <span className="text-gray-400 font-normal">
            {state.settings.restaurantName}
            {activeBranch ? ` · ${activeBranch.name}` : ''} /{' '}
          </span>
          <span>{currentNavLabel}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Live Sound Toggle */}
        <button
          type="button"
          onClick={toggleSound}
          className={`px-2.5 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            soundEnabled
              ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
              : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
          }`}
          title={soundEnabled ? 'Alert Sound ON (click to mute)' : 'Alert Sound MUTED (click to unmute)'}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span className="hidden xl:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
        </button>

        {/* Live Orders & Waiter Notification Bell */}
        <div className="relative" ref={notifContainerRef}>
          <button
            type="button"
            onClick={() => {
              setStockAlertOpen(false);
              setNotifInboxOpen((v) => !v);
            }}
            className={`relative px-3 py-2 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              badgeTotal > 0
                ? 'border-blue-500 bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
            title="Live Mobile Orders & Waiter Notifications"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Live Alerts</span>
            {badgeTotal > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold leading-none ${
                  unreadNotificationCount > 0 || livePendingOrders.length > 0
                    ? 'bg-white text-blue-700'
                    : 'bg-red-600 text-white'
                }`}
              >
                {badgeTotal}
              </span>
            )}
          </button>

          {notifInboxOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-gray-200 rounded-2xl shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 bg-blue-600 text-white flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5" />
                    <span>Live Alerts · لائیو نوٹیفیکیشن</span>
                  </div>
                  <div className="text-[11px] text-blue-100">
                    {livePendingOrders.length} orders · {liveWaiterCalls.length} waiter calls · {liveCheckIns.length} QR unlocks
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {notifications.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="p-1.5 rounded hover:bg-white/15 text-white"
                        title="Mark all read"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={clearNotifications}
                        className="p-1.5 rounded hover:bg-white/15 text-white"
                        title="Clear alerts"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifInboxOpen(false)}
                    className="p-1 rounded hover:bg-white/15"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Browser Push Notification Permission Strip */}
              {browserNotifPermission !== 'unsupported' && (
                <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-gray-600 font-medium">
                    {browserNotifPermission === 'granted'
                      ? 'Browser popup alerts active'
                      : browserNotifPermission === 'denied'
                      ? 'Browser popups blocked in site settings'
                      : 'Get popup alerts even in background tabs'}
                  </span>
                  {browserNotifPermission === 'default' && (
                    <button
                      type="button"
                      onClick={() => void requestBrowserNotifPermission()}
                      className="px-2.5 py-1 rounded-md bg-blue-600 text-white font-bold hover:bg-blue-700 shrink-0"
                    >
                      Enable Popups
                    </button>
                  )}
                </div>
              )}

              <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                {/* Active Waiting Mobile Orders Summary */}
                {livePendingOrders.map((ord) => (
                  <button
                    key={`live-${ord.id}`}
                    type="button"
                    onClick={() => {
                      onOpenAlertTarget({
                        kind: 'mobile_order',
                        tableId: ord.tableId,
                        orderId: ord.id,
                      });
                      setNotifInboxOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 bg-blue-50/75 hover:bg-blue-100/80 flex items-start justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-blue-900 flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="truncate">
                          Waiting Mobile Order · {ord.tableLabel} ({ord.orderNumber})
                        </span>
                      </div>
                      <div className="text-[11px] text-blue-700">
                        {ord.items.reduce((s, i) => s + i.qty, 0)} items · {state.settings.currency}
                        {ord.total.toLocaleString()}
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] font-bold shrink-0">
                      Open
                    </span>
                  </button>
                ))}

                {/* Active Waiter Calls Summary */}
                {liveWaiterCalls.map((tbl) => (
                  <button
                    key={`call-${tbl.id}`}
                    type="button"
                    onClick={() => {
                      onOpenAlertTarget({
                        kind: 'waiter_call',
                        tableId: tbl.id,
                      });
                      setNotifInboxOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 bg-red-50/80 hover:bg-red-100/80 flex items-start justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-red-900 flex items-center gap-1.5">
                        <BellRing className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        <span className="truncate">
                          Waiter Call · {tbl.label} ({tbl.zone})
                        </span>
                      </div>
                      <div className="text-[11px] text-red-700 truncate">
                        {tbl.waiterCall.reason || 'Guest requested waiter'}
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold shrink-0">
                      Open
                    </span>
                  </button>
                ))}

                {/* Active Table QR Unlock Requests */}
                {liveCheckIns.map((tbl) => (
                  <button
                    key={`checkin-${tbl.id}`}
                    type="button"
                    onClick={() => {
                      onOpenAlertTarget({
                        kind: 'table_checkin',
                        tableId: tbl.id,
                      });
                      setNotifInboxOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 bg-amber-50/85 hover:bg-amber-100/85 flex items-start justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="truncate">
                          QR Unlock Request · {tbl.label} ({tbl.guestCheckInRequest?.guestCount || 2} guests)
                        </span>
                      </div>
                      <div className="text-[11px] text-amber-800">
                        {tbl.zone} · Tap Open to Approve or Decline
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded bg-amber-600 text-white text-[11px] font-bold shrink-0">
                      Open
                    </span>
                  </button>
                ))}

                {notifications.length === 0 &&
                livePendingOrders.length === 0 &&
                liveWaiterCalls.length === 0 &&
                liveCheckIns.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-500">
                    Koi naya alert nahi hai. Jab guest mobile se order bheje ga, QR unlock mange ga, ya waiter call kare ga to yahan notification aye ga.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onOpenAlertTarget({
                          kind: n.kind,
                          tableId: n.tableId,
                          orderId: n.orderId,
                          notifId: n.id,
                        });
                        setNotifInboxOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 flex items-start gap-2.5 transition-colors hover:bg-gray-50 cursor-pointer ${
                        !n.read ? 'bg-blue-50/40' : 'bg-white'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          n.kind === 'mobile_order'
                            ? 'bg-blue-100 text-blue-700'
                            : n.kind === 'waiter_call'
                            ? 'bg-red-100 text-red-700'
                            : n.kind === 'table_checkin'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {n.kind === 'mobile_order' ? (
                          <Smartphone className="w-3.5 h-3.5" />
                        ) : n.kind === 'waiter_call' ? (
                          <BellRing className="w-3.5 h-3.5" />
                        ) : n.kind === 'table_checkin' ? (
                          <KeyRound className="w-3.5 h-3.5" />
                        ) : (
                          <ChefHat className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-gray-900 truncate">{n.title}</span>
                          {!n.read && (
                            <span className="text-[10px] font-extrabold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                              NEW
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-600 line-clamp-2">{n.body}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5 font-mono">
                          {new Date(n.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {hasPermission('inventory:view') && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifInboxOpen(false);
                setStockAlertOpen((v) => !v);
              }}
              className={`relative px-3 py-2 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                lowStockCount > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              }`}
              title="Pre-depletion Store Stock Notifications"
            >
              <Package className={`w-3.5 h-3.5 ${lowStockCount > 0 ? 'text-amber-600' : ''}`} />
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
