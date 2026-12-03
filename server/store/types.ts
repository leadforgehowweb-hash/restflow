import {
  AttendanceRecord,
  AuthorizedDevice,
  BranchProfile,
  ChefReview,
  CustomerProfile,
  DailySalesPoint,
  DeliveryRider,
  DevicePairingTicket,
  ExpenseRecord,
  GuestMessage,
  InventoryItem,
  InventoryLog,
  MenuItem,
  Order,
  PaymentRecord,
  Permission,
  PromoDeal,
  Reservation,
  RestaurantFeedback,
  RestaurantSettings,
  RoleId,
  SalaryTransaction,
  ShiftClosingReport,
  StaffMember,
  SupplierAccount,
  SupplierTransaction,
  TableState,
  TicTacToeGame,
  WaiterReview,
  WaiterServiceLog,
} from '../../src/types/restaurant';

export interface InternalStaffMember extends StaffMember {
  pinHash: string | null;
  pinSalt: string | null;
}

export interface InternalAuthorizedDevice extends AuthorizedDevice {
  deviceSecretHash: string;
  hardwareSignatureHash?: string | null;
}

export interface InternalDevicePairingTicket extends DevicePairingTicket {
  codeHash: string;
}

export interface InternalRestaurantState {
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
  staff: InternalStaffMember[];
  attendanceRecords: AttendanceRecord[];
  salaryTransactions: SalaryTransaction[];
  rolePermissions: Record<RoleId, Permission[]>;
  games: Record<string, TicTacToeGame>;
  historicalSales: DailySalesPoint[];
  authorizedDevices: InternalAuthorizedDevice[];
  devicePairingTickets: InternalDevicePairingTicket[];
  riders: DeliveryRider[];
  expenses: ExpenseRecord[];
  suppliers: SupplierAccount[];
  supplierTransactions: SupplierTransaction[];
  shiftClosings: ShiftClosingReport[];
  customers: CustomerProfile[];
  branches: BranchProfile[];
  guestMessages: GuestMessage[];
  nextOrderSeq: number;
  nextReceiptSeq: number;
  nextTokenSeq: number;
}

export interface StoreContext {
  state: InternalRestaurantState;
  schedulePersist: () => void;
  getStaffById: (id: string) => InternalStaffMember | undefined;
  isPrimaryOwner: (staffId: string) => boolean;
  isAdminPasscodeConfigured: () => boolean;
  stripStaffForDisplay: (s: InternalStaffMember) => StaffMember;
  getActiveBranch: () => BranchProfile;
  syncMenuAvailabilityForIngredient: (ingredientId: string, nextQty: number) => void;
}
