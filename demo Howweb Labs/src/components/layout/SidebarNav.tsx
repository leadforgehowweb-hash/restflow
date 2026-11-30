import React from 'react';
import { Lock, LogOut, QrCode, X } from 'lucide-react';
import {
  Permission,
  PublicRestaurantState,
  ROLE_LABELS,
  StaffMember,
} from '../../types/restaurant';
import { NavItemDef, NavSection } from './types';

interface SidebarNavProps {
  state: PublicRestaurantState;
  activeStaff: StaffMember;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  navItems: NavItemDef[];
  hasPermission: (p: Permission) => boolean;
  connected: boolean;
  isCloudPolling?: boolean;
  isVercel?: boolean;
  isPrimaryOwner: boolean;
  handleRequestSwitchStaff: (member: StaffMember) => void;
  logoutStaff: (revokeDevice?: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  onOpenDemoHub: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  state,
  activeStaff,
  activeNav,
  setActiveNav,
  navItems,
  hasPermission,
  connected,
  isCloudPolling,
  isVercel,
  isPrimaryOwner,
  handleRequestSwitchStaff,
  logoutStaff,
  mobileMenuOpen,
  setMobileMenuOpen,
  onOpenDemoHub,
}) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-white border-r border-gray-200 flex-col justify-between">
        <div>
          {/* Sidebar Brand */}
          <div className="h-16 px-4 border-b border-gray-200 flex items-center gap-3">
            <img
              src="/logohowweb.webp"
              alt={state.settings.brandName}
              className="w-10 h-10 rounded-xl object-cover border border-gray-200 bg-black shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-gray-900 truncate">
                {state.settings.brandName}
              </div>
              <div className="text-[11px] text-emerald-700 font-bold truncate">
                {state.settings.restaurantName} · {isVercel ? 'Cloud Demo' : 'USB Demo'}
              </div>
            </div>
          </div>

          <div className="px-3 pt-3">
            <button
              type="button"
              onClick={onOpenDemoHub}
              className="w-full px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Mobile Auto-Scan QRs</span>
            </button>
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const allowed = !item.perm || hasPermission(item.perm);
              const active = activeNav === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
                    active
                      ? 'bg-[#8B1E3F] text-white'
                      : allowed
                      ? 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                      : 'text-gray-400 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {!allowed ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  ) : item.badge && item.badge > 0 ? (
                    <span
                      className={`font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Staff Role Switcher (Primary Owner Only) + Sign Out */}
        <div className="p-4 border-t border-gray-200 space-y-2.5 bg-[#FAFAFB]">
          <div className="flex items-center justify-between text-[11px] text-gray-500">
            <span>{isPrimaryOwner ? 'Primary Owner Preview' : 'Signed In As'}</span>
            <span className="font-medium text-gray-700">
              {connected ? (isCloudPolling ? 'Cloud Sync' : 'Live Sync') : 'Reconnecting'}
            </span>
          </div>

          {isPrimaryOwner ? (
            <select
              aria-label="Switch active staff role"
              value={activeStaff?.id || ''}
              onChange={(e) => {
                const found = state.staff.find((s) => s.id === e.target.value);
                if (found) handleRequestSwitchStaff(found);
              }}
              className="w-full text-xs font-semibold bg-white border border-gray-200 rounded-lg px-2.5 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/25"
            >
              {state.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {ROLE_LABELS[s.role]}
                </option>
              ))}
            </select>
          ) : (
            <div className="text-xs font-bold text-gray-900 bg-white border border-gray-200 rounded-lg px-2.5 py-2">
              {activeStaff.name} · {ROLE_LABELS[activeStaff.role]}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-gray-500">
              {(state.rolePermissions[activeStaff.role] || []).length} permissions
            </span>
            <button
              type="button"
              onClick={() => logoutStaff(false)}
              className="text-[11px] font-bold text-rose-700 hover:underline inline-flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" />
              <span>Lock / Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/40 flex">
          <div className="w-64 bg-white h-full p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/logohowweb.webp"
                    alt={state.settings.brandName}
                    className="w-8 h-8 rounded-lg object-cover border border-gray-200 bg-black shrink-0"
                  />
                  <span className="text-sm font-extrabold text-gray-900 truncate">
                    {state.settings.brandName}
                  </span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="mt-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveNav(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 ${
                        active
                          ? 'bg-[#8B1E3F] text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            {isPrimaryOwner ? (
              <select
                value={activeStaff?.id || ''}
                onChange={(e) => {
                  const found = state.staff.find((s) => s.id === e.target.value);
                  if (found) handleRequestSwitchStaff(found);
                }}
                className="w-full text-xs font-semibold bg-white border border-gray-200 rounded-lg px-2.5 py-2"
              >
                {state.staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {ROLE_LABELS[s.role]}
                  </option>
                ))}
              </select>
            ) : (
              <button
                type="button"
                onClick={() => logoutStaff(false)}
                className="w-full py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-bold"
              >
                Lock / Sign Out ({activeStaff.name})
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};
