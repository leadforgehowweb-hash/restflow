import React from 'react';
import { Permission } from '../../types/restaurant';

export type NavSection =
  | 'floor'
  | 'takeaway'
  | 'kds'
  | 'chef'
  | 'waiter'
  | 'guest'
  | 'menu'
  | 'inventory'
  | 'reservations'
  | 'analytics'
  | 'accounts'
  | 'rbac';

export interface NavItemDef {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  perm: Permission | null;
  badge?: number;
}
