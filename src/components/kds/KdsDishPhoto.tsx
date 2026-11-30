import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { Order, OrderItem, StaffMember } from '../../types/restaurant';
import { DISH_IMAGE_FALLBACKS, URDU_DISHES, URDU_STATIONS } from '../../utils/urduGuestCopy';
import { KdsDishMeta, ResolvedChefOwner, STATION_META } from './kdsHelpers';

interface KdsDishPhotoProps {
  menuItemId: string;
  name: string;
  imageUrl?: string;
  large?: boolean;
  dark?: boolean;
}

export const KdsDishPhoto: React.FC<KdsDishPhotoProps> = ({
  menuItemId,
  name,
  imageUrl,
  large,
  dark,
}) => {
  const [failed, setFailed] = useState(false);
  const src = imageUrl || DISH_IMAGE_FALLBACKS[menuItemId];
  const sizeClass = large ? 'w-16 h-16' : 'w-14 h-14';

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-xl flex items-center justify-center shrink-0 border ${
          dark
            ? 'bg-slate-800 border-slate-700 text-amber-300'
            : 'bg-rose-50 border-rose-200 text-[#8B1E3F]'
        }`}
      >
        <UtensilsCrossed className="w-5 h-5 opacity-80" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-xl object-cover shrink-0 border ${
        dark ? 'border-slate-700 bg-slate-800' : 'border-gray-200 bg-gray-100'
      }`}
    />
  );
};

interface KdsDishRowProps {
  order: Order;
  item: OrderItem;
  showChefAssignControl: boolean;
  isDark: boolean;
  largeDisplay: boolean;
  canBump: boolean;
  canConfigureTimer: boolean;
  chefs: StaffMember[];
  dishMeta?: KdsDishMeta;
  owner: ResolvedChefOwner;
  onAdvanceItem: (orderId: string, item: OrderItem) => void;
  onReassignItemChef: (orderId: string, itemId: string, newChefId: string) => void;
}

export const KdsDishRow: React.FC<KdsDishRowProps> = ({
  order,
  item,
  showChefAssignControl,
  isDark,
  largeDisplay,
  canBump,
  canConfigureTimer,
  chefs,
  dishMeta,
  owner,
  onAdvanceItem,
  onReassignItemChef,
}) => {
  const urDish = URDU_DISHES[item.menuItemId];
  const stMeta = STATION_META[item.station] || STATION_META.Main;
  const StIcon = stMeta.icon;
  const isPreMade = (item.prepMode || dishMeta?.prepMode) === 'pre_made';

  const isReady = item.status === 'ready';
  const isCooking = item.status === 'preparing';

  const stepBtnClass = isReady
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
    : isCooking
    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400'
    : isDark
    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-600'
    : 'bg-gray-100 hover:bg-gray-200 text-gray-900 border-gray-300';

  const stepLabel = isReady
    ? isPreMade
      ? 'Pre-Made · تیار ✓'
      : 'Ready · تیار ✓'
    : isCooking
    ? 'Cooking · پک رہا'
    : 'Start · شروع';

  return (
    <div
      className={`p-3 flex items-center justify-between gap-3 transition-colors ${
        isReady
          ? isDark
            ? 'bg-emerald-950/30'
            : 'bg-emerald-50/60'
          : isCooking
          ? isDark
            ? 'bg-amber-950/20'
            : 'bg-amber-50/40'
          : ''
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <KdsDishPhoto
          menuItemId={item.menuItemId}
          name={item.name}
          imageUrl={dishMeta?.imageUrl}
          large={largeDisplay}
          dark={isDark}
        />

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span
              className={`font-mono font-black tabular-nums px-2 py-0.5 rounded-lg shrink-0 bg-[#8B1E3F] text-white ${
                largeDisplay ? 'text-base sm:text-lg' : 'text-sm'
              }`}
            >
              {item.qty}×
            </span>
            <span
              className={`font-extrabold truncate ${
                largeDisplay ? 'text-base' : 'text-sm'
              } ${
                isReady
                  ? isDark
                    ? 'text-emerald-300 line-through opacity-80'
                    : 'text-emerald-800 line-through opacity-80'
                  : isDark
                  ? 'text-white'
                  : 'text-gray-900'
              }`}
            >
              {item.name} ({item.size})
            </span>
          </div>

          {urDish && (
            <div
              className={`font-bold truncate ${
                largeDisplay ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
              } ${
                isReady
                  ? isDark
                    ? 'text-emerald-400/80'
                    : 'text-emerald-700'
                  : isDark
                  ? 'text-amber-300'
                  : 'text-[#8B1E3F]'
              }`}
            >
              {urDish.name}
            </div>
          )}

          <div
            className={`flex flex-wrap items-center gap-2 text-xs font-semibold ${
              isDark ? 'text-slate-300' : 'text-gray-600'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1 ${
                isDark ? stMeta.darkAccent : stMeta.lightAccent
              }`}
            >
              <StIcon className="w-3.5 h-3.5 shrink-0" />
              <span>
                {item.station} · {URDU_STATIONS[item.station]}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                isPreMade
                  ? isDark
                    ? 'text-emerald-300 font-bold'
                    : 'text-emerald-700 font-bold'
                  : isDark
                  ? 'text-amber-300 font-bold'
                  : 'text-amber-700 font-bold'
              }
            >
              {isPreMade ? 'پہلے سے تیار (Ready Dish)' : 'تازہ پکائیں (Cooking)'}
            </span>
            {item.spiceLevel > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className={isDark ? 'text-rose-300' : 'text-rose-700'}>
                  Spice {'🌶'.repeat(item.spiceLevel)}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-bold">
            <span
              className={
                isReady
                  ? isDark
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
                  : isCooking
                  ? isDark
                    ? 'text-amber-300'
                    : 'text-amber-800'
                  : isDark
                  ? 'text-sky-300'
                  : 'text-sky-700'
              }
            >
              {isReady
                ? `Ready by ${owner.chefName}`
                : isCooking
                ? `Preparing by ${owner.chefName}`
                : `Chef: ${owner.chefName}`}
            </span>

            {showChefAssignControl && canConfigureTimer && chefs.length > 1 && (
              <select
                value={owner.chefId === 'unassigned' ? '' : owner.chefId}
                onChange={(e) => {
                  if (e.target.value) {
                    onReassignItemChef(order.id, item.id, e.target.value);
                  }
                }}
                aria-label={`Assign chef for ${item.name}`}
                className={`text-[11px] font-semibold rounded-md px-1.5 py-0.5 border ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-200'
                    : 'bg-white border-gray-200 text-gray-800'
                }`}
              >
                {owner.chefId === 'unassigned' && <option value="">Assign Chef...</option>}
                {chefs.map((c) => (
                  <option key={c.id} value={c.id}>
                    Switch: {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {item.notes && (
            <div
              className={`text-xs font-bold mt-1 px-2 py-0.5 rounded-md inline-block ${
                isDark
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
              }`}
            >
              Note: {item.notes}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        disabled={!canBump}
        onClick={() => onAdvanceItem(order.id, item)}
        className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-extrabold shrink-0 whitespace-nowrap inline-flex items-center justify-center transition-colors disabled:cursor-not-allowed ${stepBtnClass}`}
      >
        {stepLabel}
      </button>
    </div>
  );
};
