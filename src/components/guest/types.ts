import React from 'react';
import { MenuCategory, PortionSize } from '../../types/restaurant';

export type GuestTab = 'home' | 'menu' | 'zone' | 'waiter' | 'review' | 'pay';

export interface PendingOfflineOrder {
  id: string;
  tableId: string;
  items: CartEntry[];
  total: number;
  createdAt: number;
}

export interface CartEntry {
  key: string;
  menuItemId?: string;
  dealId?: string;
  name: string;
  urduName?: string;
  size: PortionSize;
  unitPrice: number;
  dealNetPrice?: number;
  discountPct: number;
  qty: number;
}

export interface MainCategoryDef {
  id: 'All' | 'Deals' | MenuCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const DISH_IMAGE_FALLBACKS: Record<string, string> = {
  'menu-paneer-tikka': '/src/assets/images/dish_paneer_tikka_1795245300265.jpg',
  'menu-chicken-seekh': '/src/assets/images/dish_chicken_seekh_1795245299900.jpg',
  'menu-veg-biryani': '/src/assets/images/dish_veg_biryani_1795245300737.jpg',
  'menu-dal-makhani': '/src/assets/images/dish_dal_makhani_1795245303432.jpg',
  'menu-tandoori-roti': '/src/assets/images/dish_tandoori_roti_1795245299901.jpg',
  'menu-french-fries': '/src/assets/images/dish_french_fries_1795245300763.jpg',
  'menu-spring-roll': '/src/assets/images/dish_spring_roll_1795245300825.jpg',
  'menu-veg-pakora': '/src/assets/images/dish_veg_pakora_1795245300333.jpg',
  'menu-choco-lava': '/src/assets/images/dish_choco_lava_1795245301177.jpg',
  'menu-fresh-lime': '/src/assets/images/dish_fresh_lime_1795245300186.jpg',
  'menu-cold-coffee': '/src/assets/images/dish_cold_coffee_1795245300327.jpg',
  'menu-mango-lassi': '/src/assets/images/dish_mango_lassi_1795245300171.jpg',
};
