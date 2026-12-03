export type RoleId = 'owner' | 'manager' | 'waiter' | 'chef' | 'cashier';

export type Permission =
  | 'floor:view'
  | 'floor:manage'
  | 'orders:accept'
  | 'kds:view'
  | 'kds:bump'
  | 'menu:view'
  | 'menu:edit'
  | 'inventory:view'
  | 'inventory:adjust'
  | 'analytics:view'
  | 'billing:pay'
  | 'billing:discount'
  | 'reservations:manage'
  | 'rbac:manage';

export type KitchenStation = 'Grill' | 'Fry' | 'Bar' | 'Main' | 'Dessert';

export type MenuCategory = 'Starters' | 'Mains' | 'Desserts' | 'Drinks';

export type PortionSize = 'S' | 'M' | 'L';

export type DishPrepMode = 'pre_made' | 'cook_to_order';

export type TableStatus = 'free' | 'occupied' | 'waiting_order' | 'needs_help';

export type OrderStatus =
  | 'pending_staff'
  | 'in_kitchen'
  | 'ready'
  | 'served'
  | 'rejected';

export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Card' | 'JazzCash';

export type StaffGender = 'male' | 'female';

export type AttendanceStatus = 'present' | 'late' | 'leave' | 'half_day';

export interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkInAt: number | null;
  checkOutAt: number | null;
  workedMinutes: number;
  scheduledIn: string;
  scheduledOut: string;
  dutyNote?: string;
  leaveReason?: string;
  method: 'qr_scan' | 'manual';
}

export interface StaffMember {
  id: string;
  employeeCode?: string;
  name: string;
  fatherName?: string;
  gender?: StaffGender;
  role: RoleId;
  email: string;
  phone?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyPhone?: string;
  cnic?: string;
  bloodGroup?: string;
  joiningDate?: string;
  photoUrl?: string | null;
  dutyInTime?: string;
  dutyOutTime?: string;
  weeklyOffDay?: string;
  assignedDutyZone?: string;
  assignedTableFrom?: number | null;
  assignedTableTo?: number | null;
  assignedDutyNote?: string;
  hasPin: boolean;
  shiftStatus: 'on_duty' | 'off_duty';
  ordersHandled: number;
  avgResponseSec: number;
  tipsEarned: number;
  reviewsCount?: number;
  rewardsGiven?: number;
  bonusTotal?: number;
  baseSalary?: number;
  advanceTaken?: number;
  extraDeduction?: number;
}

export interface WaiterCall {
  active: boolean;
  reason: string;
  requestedAt: number | null;
  arrived: boolean;
  arrivedAt: number | null;
  arrivedByStaffId?: string | null;
  arrivedByStaffName?: string | null;
  arrivedByEmployeeCode?: string | null;
  arrivedByPhotoUrl?: string | null;
  guestConfirmed?: 'yes' | 'no' | null;
  guestConfirmedAt?: number | null;
}

export interface WaiterServiceLog {
  id: string;
  waiterId: string;
  waiterName: string;
  tableId: string;
  tableLabel: string;
  reason: string;
  requestedAt: number;
  arrivedAt: number;
  responseSec: number;
  guestConfirmed: 'yes' | 'no' | 'pending';
}

export interface WaiterReview {
  id: string;
  waiterId: string;
  waiterName: string;
  tableId: string;
  tableLabel: string;
  rating: number;
  comment: string;
  suggestion?: string;
  createdAt: number;
}

export interface ChefReview {
  id: string;
  chefId: string;
  chefName: string;
  dishId?: string | null;
  dishName?: string | null;
  tableId: string;
  tableLabel: string;
  rating: number;
  comment: string;
  suggestion?: string;
  createdAt: number;
}

export interface RestaurantFeedback {
  id: string;
  tableId: string;
  tableLabel: string;
  rating: number;
  comment: string;
  suggestion?: string;
  createdAt: number;
}

export interface TableCheckInRequest {
  requestId?: string;
  guestCount?: number;
  requestedAt: number;
  status: 'pending' | 'approved' | 'declined';
}

export interface TableState {
  id: string;
  number: number;
  label: string;
  seats: number;
  zone: string;
  status: TableStatus;
  assignedWaiterId: string | null;
  guestCount: number;
  guestGroupLabel: string;
  seatedAt: number | null;
  vacatedAt?: number | null;
  qrActive: boolean;
  currentSessionId: string;
  tablePin?: string;
  guestSessionNonce?: string;
  guestAccessEpoch?: number;
  guestAccessLocked?: boolean;
  guestCheckInRequest?: TableCheckInRequest | null;
  approvedCheckInRequestId?: string | null;
  waiterCall: WaiterCall;
  rewards: {
    points: number;
    nextRewardAt: number;
    rewardName: string;
    redeemedCount: number;
  };
}

export interface RecipeIngredient {
  ingredientId: string;
  qty: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  subCategory?: string;
  imageUrl?: string;
  price: number;
  description: string;
  spiceLevel: 0 | 1 | 2 | 3;
  allergens: string[];
  sizes: { S: number; M: number; L: number };
  deal: { label: string; discountPct: number } | null;
  station: KitchenStation;
  chefId?: string | null;
  chefName?: string | null;
  available: boolean;
  prepMinutes: number;
  prepMode?: DishPrepMode;
  recipe: RecipeIngredient[];
}

export interface DealBundleItem {
  menuItemId: string;
  qty: number;
  size?: PortionSize;
}

export interface PromoDeal {
  id: string;
  title: string;
  urduTitle?: string;
  description: string;
  urduDescription?: string;
  badge: string;
  items: DealBundleItem[];
  originalPrice: number;
  dealPrice: number;
  imageUrl?: string;
  active: boolean;
  featured?: boolean;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  size: PortionSize;
  spiceLevel: 0 | 1 | 2 | 3;
  qty: number;
  unitPrice: number;
  discountPct: number;
  lineTotal: number;
  station: KitchenStation;
  prepMode?: DishPrepMode;
  status: 'queued' | 'preparing' | 'ready' | 'served';
  notes?: string;
  preparedByStaffId?: string | null;
  preparedByStaffName?: string | null;
  preparedAt?: number | null;
}

export type OrderType = 'dine_in' | 'takeaway' | 'delivery';

export type OrderSource = 'guest_mobile' | 'pos' | 'waiter';

export type DeliveryStatus = 'pending' | 'out_for_delivery' | 'delivered';

export interface GuestMessage {
  id: string;
  tableId: string;
  tableLabel: string;
  sessionId: string;
  orderId?: string | null;
  orderNumber?: string | null;
  senderStaffId: string;
  senderName: string;
  senderRole: RoleId;
  message: string;
  createdAt: number;
  readByGuest: boolean;
  readAt?: number | null;
}

export interface DeliveryRider {
  id: string;
  name: string;
  phone: string;
  vehicleNumber: string;
  status: 'available' | 'on_delivery' | 'off_duty';
  deliveriesCompleted: number;
}

export type ExpenseCategory =
  | 'Utilities (Bijli / Gas)'
  | 'Kitchen Supplies'
  | 'Staff Meal / Tea'
  | 'Rent & Maintenance'
  | 'Rider Fuel'
  | 'Misc Petty Cash';

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  source: 'Cash Drawer' | 'Bank / JazzCash';
  note?: string;
  actorName: string;
  branchId?: string;
  branchName?: string;
  createdAt: number;
}

export interface SupplierAccount {
  id: string;
  name: string;
  phone?: string;
  category: string;
  openingBalance: number;
  totalCredit: number;
  totalPaid: number;
  balance: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SupplierTransaction {
  id: string;
  supplierId: string;
  supplierName: string;
  type: 'credit_purchase' | 'payment';
  amount: number;
  method?: string;
  invoiceRef?: string;
  note?: string;
  actorName: string;
  createdAt: number;
}

export interface ShiftClosingReport {
  id: string;
  branchId: string;
  branchName: string;
  openedByStaffName: string;
  closedByStaffName: string;
  openedAt: number;
  closedAt: number;
  openingCash: number;
  cashSales: number;
  cardSales: number;
  jazzCashSales: number;
  bankSales: number;
  totalSales: number;
  cashExpensesPaid: number;
  expectedCashInDrawer: number;
  actualCountedCash: number;
  variance: number;
  orderCount: number;
  notes?: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  address?: string;
  visitCount: number;
  totalSpent: number;
  loyaltyPoints: number;
  lastVisitAt?: number;
  notes?: string;
  createdAt: number;
}

export interface BranchProfile {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  active: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  orderType?: OrderType;
  source?: OrderSource;
  tokenNumber?: string;
  tableId: string;
  tableLabel: string;
  sessionId: string;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: number;
  acceptedAt: number | null;
  readyAt?: number | null;
  pickedUpAt?: number | null;
  completedAt: number | null;
  acceptedByStaffId: string | null;
  waiterId?: string | null;
  waiterName?: string | null;
  waiterEmployeeCode?: string | null;
  servedByWaiterId?: string | null;
  servedByWaiterName?: string | null;
  servedByEmployeeCode?: string | null;
  subtotal: number;
  discountTotal: number;
  total: number;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  deliveryFee?: number;
  deliveryStatus?: DeliveryStatus;
  riderId?: string | null;
  riderName?: string | null;
  branchId?: string;
  branchName?: string;
  paidAt?: number | null;
  receiptNumber?: string | null;
}

export interface PaymentRecord {
  id: string;
  receiptNumber: string;
  tableId: string;
  tableLabel: string;
  sessionId: string;
  items: {
    name: string;
    size: PortionSize;
    qty: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discountTotal: number;
  gstPct?: number;
  gstAmount?: number;
  serviceChargePct?: number;
  serviceChargeAmount?: number;
  deliveryFee?: number;
  loyaltyDiscount?: number;
  tipAmount: number;
  total: number;
  splitWays: number;
  method: PaymentMethod;
  paidAt: number;
  waiterId: string | null;
  emailSentTo: string | null;
  orderType?: OrderType;
  tokenNumber?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  riderName?: string;
  branchId?: string;
  branchName?: string;
  review: {
    rating: number;
    comment: string;
    createdAt: number;
  } | null;
}

export const INVENTORY_UNIT_OPTIONS: {
  value: string;
  label: string;
  urdu: string;
}[] = [
  { value: 'kg', label: 'kg (Kilogram)', urdu: 'کلو گرام' },
  { value: 'g', label: 'g (Grams)', urdu: 'گرام' },
  { value: 'L', label: 'L (Liters)', urdu: 'لیٹر' },
  { value: 'ml', label: 'ml (Milliliters)', urdu: 'ملی لیٹر' },
  { value: 'pcs', label: 'pcs (Pieces)', urdu: 'پیس / عدد' },
  { value: 'dozen', label: 'dozen (12 pcs)', urdu: 'درجن' },
  { value: 'bundle', label: 'bundle (Gaddi)', urdu: 'بنڈل / گڈی' },
  { value: 'pack', label: 'pack / box', urdu: 'پیکٹ / ڈبہ' },
  { value: 'bag', label: 'bag / sack', urdu: 'بوری' },
];

export const INVENTORY_CATEGORY_OPTIONS: string[] = [
  'Dry Goods',
  'Grains & Rice',
  'Cooking Oil & Ghee',
  'Spices & Masala',
  'Proteins',
  'Dairy',
  'Produce',
  'Beverages',
  'Packaging & Supplies',
];

export interface InventoryItem {
  id: string;
  name: string;
  urduName?: string;
  sku: string;
  category: string;
  quantity: number;
  unit: string;
  parLevel: number;
  unitCost: number;
  supplier: string;
  notes?: string;
  totalInQty?: number;
  totalOutQty?: number;
  totalInAmount?: number;
  totalOutAmount?: number;
  lastRestockedAt: number;
  lastUpdatedAt?: number;
}

export type InventoryLogReason =
  | 'Stock IN (Purchase)'
  | 'Stock OUT (Kitchen Use)'
  | 'Order Deduction'
  | 'Restock'
  | 'Waste / Spoilage'
  | 'Audit Adjustment';

export interface InventoryLog {
  id: string;
  ingredientId: string;
  ingredientName: string;
  unit?: string;
  direction?: 'in' | 'out';
  delta: number;
  previousQuantity?: number;
  newQuantity: number;
  unitCost?: number;
  totalValue?: number;
  reason: InventoryLogReason;
  supplierOrParty?: string;
  note?: string;
  actorName: string;
  createdAt: number;
}

export interface Reservation {
  id: string;
  guestName: string;
  phone: string;
  partySize: number;
  timeSlot: string;
  tableId: string | null;
  status: 'confirmed' | 'waitlist' | 'seated' | 'completed' | 'cancelled';
  notes: string;
  createdAt: number;
}

export interface TicTacToeGame {
  id: string;
  roomLabel: string;
  tableA: string;
  tableB: string;
  board: ('X' | 'O' | null)[];
  turn: 'X' | 'O';
  winner: 'X' | 'O' | 'draw' | null;
  mode: 'pvp_tables' | 'vs_bot';
  updatedAt: number;
}

export interface DailySalesPoint {
  dateLabel: string;
  revenue: number;
  orders: number;
  tips: number;
}

export interface PayrollRuleSettings {
  attendanceWeightPct: number;
  punctualityWeightPct: number;
  serviceWeightPct: number;
  speedWeightPct: number;
  ratingWeightPct: number;
  bestWorkerMinPct: number;
  goodWorkerMinPct: number;
  bestRewardBonusPct: number;
  lowPerfPenaltyTriggerPct: number;
  lowPerfDeductionPct: number;
  freeLeaveAllowanceDays: number;
  perExtraLeaveCutPct: number;
  perLateCutPct: number;
  maxTotalDeductionPct: number;
}

export const DEFAULT_PAYROLL_RULES: PayrollRuleSettings = {
  attendanceWeightPct: 25,
  punctualityWeightPct: 10,
  serviceWeightPct: 25,
  speedWeightPct: 15,
  ratingWeightPct: 25,
  bestWorkerMinPct: 88,
  goodWorkerMinPct: 75,
  bestRewardBonusPct: 12,
  lowPerfPenaltyTriggerPct: 70,
  lowPerfDeductionPct: 10,
  freeLeaveAllowanceDays: 2,
  perExtraLeaveCutPct: 3,
  perLateCutPct: 1,
  maxTotalDeductionPct: 40,
};

export interface SalaryTransaction {
  id: string;
  staffId: string;
  staffName: string;
  type: 'advance' | 'advance_repay' | 'deduction' | 'reward' | 'salary_update';
  amount: number;
  note: string;
  actorName: string;
  createdAt: number;
}

export type DeviceApprovalStatus = 'pending' | 'approved' | 'revoked';

export interface AuthorizedDevice {
  id: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
  role: RoleId;
  deviceName: string;
  userAgentShort?: string;
  hardwareBound?: boolean;
  hardwareLabel?: string | null;
  replacedAt?: number | null;
  replacedByDeviceId?: string | null;
  status: DeviceApprovalStatus;
  requestedAt: number;
  approvedAt: number | null;
  approvedByStaffName?: string | null;
  lastSeenAt: number;
}

export interface DevicePairingTicket {
  id: string;
  code: string;
  staffId: string;
  staffName: string;
  role: RoleId;
  deviceName: string;
  replaceExisting?: boolean;
  createdAt: number;
  expiresAt: number;
}

export interface RestaurantSettings {
  brandName: string;
  restaurantName: string;
  wifiSsid: string;
  wifiPassword: string;
  currency: string;
  requirePinForSwitch: boolean;
  kdsTargetMinutes: number;
  payrollRules: PayrollRuleSettings;
  adminPasscodeConfigured?: boolean;
  strictDeviceLock?: boolean;
  requireTableSessionLock?: boolean;
  inventoryDefaultsSeededV2?: boolean;
  gstPct?: number;
  serviceChargePct?: number;
  activeBranchId?: string;
  shiftOpeningCash?: number;
  shiftOpenedAt?: number;
  proFeaturesSeededV1?: boolean;
}

export interface PublicRestaurantState {
  settings: RestaurantSettings;
  tables: TableState[];
  tableZones: string[];
  menu: MenuItem[];
  deals: PromoDeal[];
  orders: Order[];
  payments: PaymentRecord[];
  waiterServiceLogs: WaiterServiceLog[];
  waiterReviews: WaiterReview[];
  chefReviews: ChefReview[];
  restaurantFeedbacks: RestaurantFeedback[];
  inventory: InventoryItem[];
  inventoryLogs: InventoryLog[];
  reservations: Reservation[];
  staff: StaffMember[];
  attendanceRecords: AttendanceRecord[];
  salaryTransactions: SalaryTransaction[];
  rolePermissions: Record<RoleId, Permission[]>;
  games: Record<string, TicTacToeGame>;
  historicalSales: DailySalesPoint[];
  authorizedDevices?: AuthorizedDevice[];
  devicePairingTickets?: DevicePairingTicket[];
  riders?: DeliveryRider[];
  expenses?: ExpenseRecord[];
  suppliers?: SupplierAccount[];
  supplierTransactions?: SupplierTransaction[];
  shiftClosings?: ShiftClosingReport[];
  customers?: CustomerProfile[];
  branches?: BranchProfile[];
  guestMessages?: GuestMessage[];
  serverTime: number;
}

export const ALL_PERMISSIONS: { id: Permission; label: string; group: string }[] = [
  { id: 'floor:view', label: 'View Live Floor Map', group: 'Floor & Service' },
  { id: 'floor:manage', label: 'Seat, Free & Assign Waiters', group: 'Floor & Service' },
  { id: 'orders:accept', label: 'Accept / Reject Guest Orders', group: 'Floor & Service' },
  { id: 'kds:view', label: 'View Kitchen Display (KDS)', group: 'Kitchen' },
  { id: 'kds:bump', label: 'Prepare & Bump KDS Tickets', group: 'Kitchen' },
  { id: 'menu:view', label: 'View Menu & Deals', group: 'Menu & Tables' },
  { id: 'menu:edit', label: 'Edit Dishes, Deals & QR Tables', group: 'Menu & Tables' },
  { id: 'inventory:view', label: 'View Stock & Recipes', group: 'Inventory' },
  { id: 'inventory:adjust', label: 'Restock & Adjust Inventory', group: 'Inventory' },
  { id: 'billing:pay', label: 'Process Split & Table Payments', group: 'Billing' },
  { id: 'billing:discount', label: 'Apply Custom Comps / Discounts', group: 'Billing' },
  { id: 'reservations:manage', label: 'Manage Reservations & Waitlist', group: 'Operations' },
  { id: 'analytics:view', label: 'View Sales & Profit Analytics', group: 'Reporting' },
  { id: 'rbac:manage', label: 'Manage Staff & Role Permissions', group: 'Security' },
];

export const ROLE_LABELS: Record<RoleId, string> = {
  owner: 'Owner',
  manager: 'Manager',
  waiter: 'Waiter',
  chef: 'Chef',
  cashier: 'Cashier',
};
