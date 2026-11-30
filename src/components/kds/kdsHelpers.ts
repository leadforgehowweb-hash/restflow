import { CakeSlice, ChefHat, Flame, Utensils, Wine } from 'lucide-react';
import {
  DishPrepMode,
  KitchenStation,
  Order,
  OrderItem,
  StaffMember,
} from '../../types/restaurant';

export const STATIONS: KitchenStation[] = ['Grill', 'Fry', 'Bar', 'Main', 'Dessert'];

export const STATION_META: Record<
  KitchenStation,
  {
    darkAccent: string;
    lightAccent: string;
    icon: typeof Flame;
  }
> = {
  Grill: {
    darkAccent: 'text-orange-300',
    lightAccent: 'text-orange-700',
    icon: Flame,
  },
  Fry: {
    darkAccent: 'text-amber-300',
    lightAccent: 'text-amber-700',
    icon: Utensils,
  },
  Bar: {
    darkAccent: 'text-sky-300',
    lightAccent: 'text-sky-700',
    icon: Wine,
  },
  Main: {
    darkAccent: 'text-rose-300',
    lightAccent: 'text-[#8B1E3F]',
    icon: ChefHat,
  },
  Dessert: {
    darkAccent: 'text-fuchsia-300',
    lightAccent: 'text-fuchsia-700',
    icon: CakeSlice,
  },
};

export interface KdsDishMeta {
  imageUrl?: string;
  prepMinutes: number;
  prepMode?: DishPrepMode;
  chefId?: string | null;
  chefName?: string | null;
}

export interface KdsCountdown {
  remainingSec: number;
  overdue: boolean;
  warning: boolean;
  text: string;
  pctRemaining: number;
}

export interface KdsArrivalInfo {
  arrivalTimeStr: string;
  waitLabel: string;
  elapsedMin: number;
}

export interface ChefLaneItem {
  order: Order;
  item: OrderItem;
  queueRank: number;
  startedAt: number;
  countdown: KdsCountdown;
  arrival: KdsArrivalInfo;
}

export interface ChefWorkloadBucket {
  chefId: string;
  chefName: string;
  employeeCode?: string;
  chef?: StaffMember;
  stations: Set<KitchenStation>;
  cooking: ChefLaneItem[];
  queued: ChefLaneItem[];
  ready: ChefLaneItem[];
  cookingQty: number;
  queuedQty: number;
  readyQty: number;
}

export interface FifoQueueEntry extends KdsArrivalInfo {
  order: Order;
  queueRank: number;
  startedAt: number;
  allReady: boolean;
}

export interface TableTicketEntry {
  order: Order;
  visibleItems: OrderItem[];
  countdown: KdsCountdown;
  arrival: KdsArrivalInfo;
  queueRank: number;
  allVisibleReady: boolean;
}

export interface TableQueueEntry {
  orderId: string;
  orderNumber: string;
  tableLabel: string;
  qty: number;
  rank: number;
  status: OrderItem['status'];
  chefName: string;
}

export interface AllDayDishSummary {
  key: string;
  menuItemId: string;
  name: string;
  urduName?: string;
  qty: number;
  station: KitchenStation;
  chefName: string;
  imageUrl?: string;
  tableQueues: TableQueueEntry[];
}

export interface ReadyDishSummary extends AllDayDishSummary {
  isPreMade: boolean;
}

export interface ResolvedChefOwner {
  chefId: string;
  chefName: string;
  employeeCode?: string;
  chefObj?: StaffMember;
}

export function formatArrivalInfo(startedAt: number, nowTick: number): KdsArrivalInfo {
  const arrivalTimeStr = new Date(startedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const elapsedMin = Math.max(0, Math.floor((nowTick - startedAt) / 60000));
  const waitLabel =
    elapsedMin >= 60
      ? `${Math.floor(elapsedMin / 60)}h ${elapsedMin % 60}m ago`
      : elapsedMin === 0
      ? 'Just now'
      : `${elapsedMin}m ago`;
  return { arrivalTimeStr, waitLabel, elapsedMin };
}

export function getCountdown(
  startedAt: number,
  nowTick: number,
  targetMinutes: number
): KdsCountdown {
  const totalSec = targetMinutes * 60;
  const elapsedSec = Math.max(0, Math.floor((nowTick - startedAt) / 1000));
  const remainingSec = totalSec - elapsedSec;
  const absSec = Math.abs(remainingSec);
  const totalMin = Math.floor(absSec / 60);
  const s = absSec % 60;
  const formatted =
    totalMin >= 60
      ? `${Math.floor(totalMin / 60)}h ${String(totalMin % 60).padStart(2, '0')}m`
      : `${String(totalMin).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const pctRemaining = Math.max(0, Math.min(100, Math.round((remainingSec / totalSec) * 100)));

  return {
    remainingSec,
    overdue: remainingSec <= 0,
    warning: remainingSec > 0 && remainingSec <= 300,
    text: remainingSec <= 0 ? `-${formatted}` : formatted,
    pctRemaining,
  };
}

export function nextItemStatus(s: OrderItem['status']): OrderItem['status'] {
  if (s === 'queued') return 'preparing';
  if (s === 'preparing') return 'ready';
  return 'served';
}
