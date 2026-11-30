import { PortionSize } from '../../types/restaurant';

export interface CartLine {
  key: string;
  menuItemId?: string;
  dealId?: string;
  name: string;
  size: PortionSize;
  unitPrice: number;
  qty: number;
}
