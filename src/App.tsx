import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BellRing,
  CalendarClock,
  ChefHat,
  LayoutGrid,
  Lock,
  LogOut,
  Package,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { AccountsKhataView } from './components/AccountsKhataView';
import { AnalyticsView } from './components/AnalyticsView';
import { ChefMobileView } from './components/ChefMobileView';
import { FloorView } from './components/FloorView';
import { GuestMobileView } from './components/GuestMobileView';
import { InventoryView } from './components/InventoryView';
import { KitchenDisplayView } from './components/KitchenDisplayView';
import { GuestQrHubView } from './components/layout/GuestQrHubView';
import { PinSwitchModal } from './components/layout/PinSwitchModal';
import { SidebarNav } from './components/layout/SidebarNav';
import { ToastStack } from './components/layout/ToastStack';
import { TopHeaderBar } from './components/layout/TopHeaderBar';
import { NavItemDef, NavSection } from './components/layout/types';
import { MenuDealsView } from './components/MenuDealsView';
import { ReservationsView } from './components/ReservationsView';
import { SecurityGateView } from './components/SecurityGateView';
import { StaffRolesView } from './components/StaffRolesView';
import { TakeawayDeliveryView } from './components/TakeawayDeliveryView';
import { WaiterMobileView } from './components/WaiterMobileView';
import { useRestaurantSocket } from './hooks/useRestaurantSocket';
import { Permission, ROLE_LABELS, StaffMember } from './types/restaurant';
import { getStoredQrBaseUrl, getSuggestedSharedUrl } from './utils/qrUrl';

export default function App() {
  const {
    state,
    connected,
    browserOnline,
    isOfflineFallback,
    loading,
    error,
    activeStaff,
    boundDevice,
    authStatus,
    isPrimaryOwner,
    hasPermission,
    claimAdminPasscode,
    loginAsOwner,
    unlockApprovedDevice,
    pairDeviceWithCode,
    requestDeviceApproval,
    switchStaff,
    logoutStaff,
    retryConnection,
    apiCall,
    toasts,
    pushToast,
    notifications,
    unreadNotificationCount,
    soundEnabled,
    toggleSound,
    browserNotifPermission,
    requestBrowserNotifPermission,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    setGuestTokenForTable,
  } = useRestaurantSocket();

  const initialParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      isGuestUrl: params.get('mode') === 'guest',
      isWaiterUrl: params.get('mode') === 'waiter',
      isChefUrl: params.get('mode') === 'chef',
      waiterId: params.get('waiterId') || '',
      chefId: params.get('chefId') || '',
      pairCode: params.get('pairCode') || '',
      table: params.get('table') || 'T7',
    };
  }, []);

  const [standaloneGuest, setStandaloneGuest] = useState(initialParams.isGuestUrl);
  const [standaloneWaiter, setStandaloneWaiter] = useState(initialParams.isWaiterUrl);
  const [standaloneChef, setStandaloneChef] = useState(initialParams.isChefUrl);
  const [guestTableId, setGuestTableId] = useState(initialParams.table);
  const [activeNav, setActiveNav] = useState<NavSection>('floor');
  const [splitGuestOpen, setSplitGuestOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stockAlertOpen, setStockAlertOpen] = useState(false);
  const [copiedGuestUrl, setCopiedGuestUrl] = useState(false);
  const [qrBaseUrl, setQrBaseUrl] = useState<string>(() => getStoredQrBaseUrl());
  const suggestedSharedUrl = getSuggestedSharedUrl();
  const [alertTarget, setAlertTarget] = useState<{
    tableId?: string;
    orderId?: string;
    kind?: string;
    seq: number;
  } | null>(null);

  const handleOpenAlertTarget = (target: {
    kind?: string;
    tableId?: string;
    orderId?: string;
    notifId?: string;
  }) => {
    if (target.notifId) {
      markNotificationRead(target.notifId);
    }
    if (target.kind === 'order_ready') {
      setActiveNav('kds');
      return;
    }
    setActiveNav('floor');
    if (target.tableId || target.orderId) {
      setAlertTarget({
        tableId: target.tableId,
        orderId: target.orderId,
        kind: target.kind,
        seq: Date.now(),
      });
    }
  };

  const [pinModalStaff, setPinModalStaff] = useState<StaffMember | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const handleRequestSwitchStaff = async (member: StaffMember) => {
    if (!isPrimaryOwner) return;
    if (member.id === 'st-owner' || (state?.settings.requirePinForSwitch && member.hasPin)) {
      setPinModalStaff(member);
      setPinInput('');
      setPinError(null);
      return;
    }
    await switchStaff(member.id);
  };

  useEffect(() => {
    if (!state || !activeStaff) return;
    const reqPerm: Record<NavSection, Permission | null> = {
      floor: 'floor:view',
      takeaway: 'floor:view',
      kds: 'kds:view',
      chef: 'kds:view',
      waiter: 'floor:view',
      guest: null,
      menu: 'menu:view',
      inventory: 'inventory:view',
      reservations: 'reservations:manage',
      analytics: 'analytics:view',
      accounts: 'analytics:view',
      rbac: null,
    };
    const needed = reqPerm[activeNav];
    if (needed && !hasPermission(needed)) {
      // Keep user on restricted screen or let them switch
    }
  }, [activeStaff, activeNav, hasPermission, state]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 max-w-sm w-full text-center space-y-3">
          <img
            src="/logohowweb.webp"
            alt="Howweb Labs"
            className="w-14 h-14 rounded-2xl object-cover border border-gray-200 bg-black mx-auto shadow-sm"
          />
          <div className="w-6 h-6 border-2 border-[#8B1E3F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-gray-900">
            Connecting to Howweb Labs Restaurant OS...
          </p>
          <p className="text-xs text-gray-500">Syncing floor tables, KDS, and inventory</p>
        </div>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 max-w-md w-full text-center space-y-3">
          <h1 className="text-base font-bold text-gray-900">Connection Unavailable</h1>
          <p className="text-xs text-gray-600">{error || 'Unable to load restaurant state.'}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // Standalone Guest QR Mode (No Login / No Pairing Required)
  if (standaloneGuest) {
    return (
      <div className="min-h-[100dvh] bg-[#F7F5F2] sm:py-5 sm:px-4">
        <GuestMobileView
          state={state}
          tableId={guestTableId}
          onChangeTable={setGuestTableId}
          apiCall={apiCall}
          browserOnline={browserOnline}
          connected={connected}
          isOfflineFallback={isOfflineFallback}
          onRetryConnection={retryConnection}
          pushToast={pushToast}
          soundEnabled={soundEnabled}
          onOpenStaffLogin={() => setStandaloneGuest(false)}
          setGuestTokenForTable={setGuestTokenForTable}
        />
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  // STRICT SECURITY GATE
  if (!activeStaff) {
    return (
      <>
        <SecurityGateView
          brandName={state.settings.brandName}
          restaurantName={state.settings.restaurantName}
          staffList={state.staff}
          authStatus={authStatus}
          initialModeHint={
            initialParams.isWaiterUrl || initialParams.isChefUrl || initialParams.pairCode
              ? 'worker'
              : 'owner'
          }
          initialPairCode={initialParams.pairCode}
          initialStaffHint={initialParams.waiterId || initialParams.chefId}
          onClaimAdmin={claimAdminPasscode}
          onOwnerLogin={loginAsOwner}
          onUnlockDevice={unlockApprovedDevice}
          onPairDevice={pairDeviceWithCode}
          onRequestApproval={requestDeviceApproval}
          onOpenGuestMenu={() => setStandaloneGuest(true)}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  // Role-Locked Waiter Mobile Mode
  if (activeStaff.role === 'waiter' || (standaloneWaiter && !isPrimaryOwner)) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] p-3 sm:p-6">
        <div className="max-w-5xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5">
          <div className="flex items-center gap-2.5 text-xs">
            <img
              src="/logohowweb.webp"
              alt={state.settings.brandName}
              className="w-7 h-7 rounded-lg object-cover border border-gray-200 bg-black shrink-0"
            />
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold text-gray-900">
              {state.settings.brandName} · Waiter Mobile App
            </span>
            {boundDevice && (
              <span className="text-[11px] font-mono text-gray-500">
                ({boundDevice.deviceName})
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {(() => {
              const readyCount = state.orders.filter(
                (o) =>
                  o.orderType !== 'takeaway' &&
                  o.orderType !== 'delivery' &&
                  o.tableId !== 'TAKEAWAY' &&
                  o.tableId !== 'DELIVERY' &&
                  (o.status === 'ready' ||
                    (o.status === 'in_kitchen' && o.items.some((i) => i.status === 'ready')))
              ).length;
              return readyCount > 0 ? (
                <span className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1">
                  <span>Kitchen Ready: {readyCount}</span>
                </span>
              ) : null;
            })()}
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{unreadNotificationCount} New</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleSound}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-gray-700"
            >
              {soundEnabled ? 'Sound On' : 'Muted'}
            </button>
            <button
              onClick={() => logoutStaff(false)}
              className="text-xs font-bold text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Lock / Sign Out</span>
            </button>
          </div>
        </div>
        <div className="max-w-5xl mx-auto">
          <WaiterMobileView
            state={state}
            activeStaff={activeStaff}
            hasPermission={hasPermission}
            apiCall={apiCall}
            lockedToStaffId={activeStaff.id}
            boundDevice={boundDevice}
          />
        </div>
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  // Role-Locked Chef Mobile Mode
  if (activeStaff.role === 'chef' || (standaloneChef && !isPrimaryOwner)) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] p-3 sm:p-6">
        <div className="max-w-5xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5">
          <div className="flex items-center gap-2.5 text-xs">
            <img
              src="/logohowweb.webp"
              alt={state.settings.brandName}
              className="w-7 h-7 rounded-lg object-cover border border-gray-200 bg-black shrink-0"
            />
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold text-gray-900">
              {state.settings.brandName} · Chef Mobile Duty App
            </span>
            {boundDevice && (
              <span className="text-[11px] font-mono text-gray-500">
                ({boundDevice.deviceName})
              </span>
            )}
          </div>
          <button
            onClick={() => logoutStaff(false)}
            className="text-xs font-bold text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock / Sign Out</span>
          </button>
        </div>
        <div className="max-w-5xl mx-auto">
          <ChefMobileView
            state={state}
            activeStaff={activeStaff}
            hasPermission={hasPermission}
            apiCall={apiCall}
            lockedToStaffId={activeStaff.id}
            boundDevice={boundDevice}
          />
        </div>
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  // Owner Standalone Previews
  if (standaloneWaiter && isPrimaryOwner) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] p-3 sm:p-6">
        <div className="max-w-5xl mx-auto mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/logohowweb.webp"
              alt={state.settings.brandName}
              className="w-6 h-6 rounded-md object-cover border border-gray-200 bg-black shrink-0"
            />
            <span className="text-xs font-semibold text-gray-600 truncate">
              {state.settings.brandName} · Waiter Mobile Duty App (Owner Preview)
            </span>
          </div>
          <button
            onClick={() => setStandaloneWaiter(false)}
            className="text-xs font-semibold text-[#8B1E3F] hover:underline"
          >
            Back to Owner OS
          </button>
        </div>
        <div className="max-w-5xl mx-auto">
          <WaiterMobileView
            state={state}
            activeStaff={activeStaff}
            hasPermission={hasPermission}
            apiCall={apiCall}
            initialWaiterId={initialParams.waiterId}
          />
        </div>
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  if (standaloneChef && isPrimaryOwner) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] p-3 sm:p-6">
        <div className="max-w-5xl mx-auto mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/logohowweb.webp"
              alt={state.settings.brandName}
              className="w-6 h-6 rounded-md object-cover border border-gray-200 bg-black shrink-0"
            />
            <span className="text-xs font-semibold text-gray-600 truncate">
              {state.settings.brandName} · Chef Mobile Duty App (Owner Preview)
            </span>
          </div>
          <button
            onClick={() => setStandaloneChef(false)}
            className="text-xs font-semibold text-[#8B1E3F] hover:underline"
          >
            Back to Owner OS
          </button>
        </div>
        <div className="max-w-5xl mx-auto">
          <ChefMobileView
            state={state}
            activeStaff={activeStaff}
            hasPermission={hasPermission}
            apiCall={apiCall}
            initialChefId={initialParams.chefId}
          />
        </div>
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  const pendingOrdersCount = state.orders.filter((o) => o.status === 'pending_staff').length;
  const activeDirectOrdersCount = state.orders.filter(
    (o) =>
      (o.orderType === 'takeaway' || o.orderType === 'delivery') &&
      !o.paidAt &&
      o.status !== 'rejected'
  ).length;
  const activeWaiterCallsCount = state.tables.filter((t) => t.waiterCall.active).length;
  const readyForPickupCount = state.orders.filter(
    (o) =>
      o.orderType !== 'takeaway' &&
      o.orderType !== 'delivery' &&
      o.tableId !== 'TAKEAWAY' &&
      o.tableId !== 'DELIVERY' &&
      (o.status === 'ready' ||
        (o.status === 'in_kitchen' && o.items.some((i) => i.status === 'ready')))
  ).length;
  const activeKdsCount = state.orders.filter(
    (o) => o.status === 'in_kitchen' || o.status === 'ready'
  ).length;
  const lowStockItems = state.inventory.filter((i) => i.quantity <= i.parLevel);
  const lowStockCount = lowStockItems.length;
  const activeBranch =
    (state.branches || []).find((b) => b.id === state.settings.activeBranchId) ||
    (state.branches || [])[0];

  const navItems: NavItemDef[] = [
    {
      id: 'floor',
      label: 'Floor & Orders',
      icon: LayoutGrid,
      perm: 'floor:view',
      badge: pendingOrdersCount + activeWaiterCallsCount,
    },
    {
      id: 'takeaway',
      label: 'Parcel & Delivery',
      icon: ShoppingBag,
      perm: 'floor:view',
      badge: activeDirectOrdersCount,
    },
    {
      id: 'kds',
      label: 'Kitchen Display',
      icon: ChefHat,
      perm: 'kds:view',
      badge: activeKdsCount,
    },
    {
      id: 'chef',
      label: 'Chef Mobile App',
      icon: Smartphone,
      perm: 'kds:view',
      badge: activeKdsCount,
    },
    {
      id: 'waiter',
      label: 'Waiter App & Scan',
      icon: BellRing,
      perm: 'floor:view',
      badge: activeWaiterCallsCount + readyForPickupCount,
    },
    {
      id: 'guest',
      label: 'Guest QR View',
      icon: QrCode,
      perm: null,
    },
    {
      id: 'menu',
      label: 'Menu & Tables',
      icon: UtensilsCrossed,
      perm: 'menu:view',
    },
    {
      id: 'inventory',
      label: 'Store Stock & Hisab',
      icon: Package,
      perm: 'inventory:view',
      badge: lowStockCount,
    },
    {
      id: 'reservations',
      label: 'Reservations',
      icon: CalendarClock,
      perm: 'reservations:manage',
    },
    {
      id: 'analytics',
      label: 'Sales Analytics',
      icon: BarChart3,
      perm: 'analytics:view',
    },
    {
      id: 'accounts',
      label: 'Khata, Shift & CRM',
      icon: Wallet,
      perm: 'analytics:view',
    },
    {
      id: 'rbac',
      label: 'Staff & Roles',
      icon: ShieldCheck,
      perm: null,
    },
  ];

  const currentNavMeta = navItems.find((n) => n.id === activeNav)!;
  const isAllowed = !currentNavMeta.perm || hasPermission(currentNavMeta.perm);

  const openGuestInSplit = (tId: string) => {
    setGuestTableId(tId);
    setSplitGuestOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      <SidebarNav
        state={state}
        activeStaff={activeStaff}
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        navItems={navItems}
        hasPermission={hasPermission}
        connected={connected}
        isPrimaryOwner={isPrimaryOwner}
        handleRequestSwitchStaff={handleRequestSwitchStaff}
        logoutStaff={logoutStaff}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeaderBar
          state={state}
          activeBranch={activeBranch}
          currentNavLabel={currentNavMeta.label}
          hasPermission={hasPermission}
          setMobileMenuOpen={setMobileMenuOpen}
          stockAlertOpen={stockAlertOpen}
          setStockAlertOpen={setStockAlertOpen}
          lowStockItems={lowStockItems}
          lowStockCount={lowStockCount}
          setActiveNav={setActiveNav}
          splitGuestOpen={splitGuestOpen}
          setSplitGuestOpen={setSplitGuestOpen}
          guestTableId={guestTableId}
          notifications={notifications}
          unreadNotificationCount={unreadNotificationCount}
          soundEnabled={soundEnabled}
          toggleSound={toggleSound}
          browserNotifPermission={browserNotifPermission}
          requestBrowserNotifPermission={requestBrowserNotifPermission}
          markNotificationRead={markNotificationRead}
          markAllNotificationsRead={markAllNotificationsRead}
          clearNotifications={clearNotifications}
          onOpenAlertTarget={handleOpenAlertTarget}
        />

        {/* Workspace Viewport (+ Optional Side-by-Side Guest Phone Simulator) */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6">
            {!isAllowed ? (
              <div className="max-w-lg mx-auto my-12 bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h2 className="text-base font-bold text-gray-900">
                  Restricted by Role Permissions
                </h2>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Active role{' '}
                  <strong className="text-gray-900">
                    {activeStaff ? ROLE_LABELS[activeStaff.role] : 'Guest'}
                  </strong>{' '}
                  does not have <span className="font-mono">{currentNavMeta.perm}</span>{' '}
                  access. Switch to Owner or Manager in the sidebar, or open Staff &amp; Roles
                  to customize permissions.
                </p>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => setActiveNav('rbac')}
                    className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold"
                  >
                    Open Staff &amp; Roles
                  </button>
                  <button
                    onClick={() =>
                      setActiveNav(hasPermission('kds:view') ? 'kds' : 'guest')
                    }
                    className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
                  >
                    Go to Permitted View
                  </button>
                </div>
              </div>
            ) : (
              <>
                {activeNav === 'floor' && (
                  <FloorView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                    onOpenGuestTable={openGuestInSplit}
                    alertTarget={alertTarget}
                  />
                )}
                {activeNav === 'takeaway' && (
                  <TakeawayDeliveryView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'kds' && (
                  <KitchenDisplayView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'guest' && (
                  <GuestQrHubView
                    state={state}
                    guestTableId={guestTableId}
                    setGuestTableId={setGuestTableId}
                    qrBaseUrl={qrBaseUrl}
                    setQrBaseUrl={setQrBaseUrl}
                    suggestedSharedUrl={suggestedSharedUrl}
                    copiedGuestUrl={copiedGuestUrl}
                    setCopiedGuestUrl={setCopiedGuestUrl}
                    setStandaloneGuest={setStandaloneGuest}
                    apiCall={apiCall}
                    browserOnline={browserOnline}
                    connected={connected}
                    isOfflineFallback={isOfflineFallback}
                    onRetryConnection={retryConnection}
                    pushToast={pushToast}
                    soundEnabled={soundEnabled}
                    setGuestTokenForTable={setGuestTokenForTable}
                  />
                )}
                {activeNav === 'menu' && (
                  <MenuDealsView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                    onOpenGuestTable={openGuestInSplit}
                  />
                )}
                {activeNav === 'inventory' && (
                  <InventoryView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'chef' && (
                  <ChefMobileView
                    state={state}
                    activeStaff={activeStaff}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'waiter' && (
                  <WaiterMobileView
                    state={state}
                    activeStaff={activeStaff}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'reservations' && (
                  <ReservationsView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'analytics' && (
                  <AnalyticsView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'accounts' && (
                  <AccountsKhataView
                    state={state}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                  />
                )}
                {activeNav === 'rbac' && (
                  <StaffRolesView
                    state={state}
                    activeStaff={activeStaff}
                    hasPermission={hasPermission}
                    apiCall={apiCall}
                    onRequestSwitchStaff={handleRequestSwitchStaff}
                  />
                )}
              </>
            )}
          </main>

          {/* Side-by-Side Live Guest Phone Simulator */}
          {splitGuestOpen && activeNav !== 'guest' && (
            <aside className="hidden md:flex w-[420px] shrink-0 border-l border-gray-200 bg-[#F3F4F6] p-4 flex-col overflow-y-auto">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-bold text-gray-800">
                  Guest Phone Simulator · {guestTableId}
                </span>
                <button
                  onClick={() => setSplitGuestOpen(false)}
                  className="p-1 rounded hover:bg-gray-200 text-gray-500"
                  aria-label="Close split guest view"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <GuestMobileView
                  state={state}
                  tableId={guestTableId}
                  onChangeTable={setGuestTableId}
                  apiCall={apiCall}
                  phoneFrame
                  browserOnline={browserOnline}
                  connected={connected}
                  isOfflineFallback={isOfflineFallback}
                  onRetryConnection={retryConnection}
                  pushToast={pushToast}
                  soundEnabled={soundEnabled}
                  setGuestTokenForTable={setGuestTokenForTable}
                />
              </div>
            </aside>
          )}
        </div>
      </div>

      {pinModalStaff && (
        <PinSwitchModal
          pinModalStaff={pinModalStaff}
          pinInput={pinInput}
          setPinInput={setPinInput}
          pinError={pinError}
          setPinError={setPinError}
          switchStaff={switchStaff}
          onClose={() => setPinModalStaff(null)}
        />
      )}

      <ToastStack toasts={toasts} onSelectToast={handleOpenAlertTarget} />
    </div>
  );
}
