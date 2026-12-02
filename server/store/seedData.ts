import { DEFAULT_PAYROLL_RULES } from '../../src/types/restaurant';
import { InternalRestaurantState } from './types';
import { createDefaultRolePermissions, createInitialStaff } from './seed/staffSeed';
import { createInitialDeals, createInitialInventory, createInitialMenu } from './seed/menuSeed';
import {
  createInitialInventoryLogs,
  createInitialOrders,
  createInitialPayments,
  createInitialTableZones,
  createInitialTables,
} from './seed/floorSeed';
import {
  createInitialAttendanceAndSalary,
  createInitialGames,
  createInitialHistoricalSales,
  createInitialProEntities,
  createInitialReservations,
  createInitialWaiterLogsAndReviews,
} from './seed/operationsSeed';

export function createInitialState(): InternalRestaurantState {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;

  const staff = createInitialStaff();
  const { waiterServiceLogs, waiterReviews, chefReviews, restaurantFeedbacks } =
    createInitialWaiterLogsAndReviews(now, hr);
  const { attendanceRecords, salaryTransactions } =
    createInitialAttendanceAndSalary(staff, now, min, hr);
  const { branches, riders, customers, expenses, suppliers, supplierTransactions, shiftClosings } =
    createInitialProEntities(now, hr);

  return {
    settings: {
      brandName: 'Howweb Labs',
      restaurantName: 'Spice Garden',
      wifiSsid: 'SPICE-GARDEN',
      wifiPassword: 'tasty@2026',
      currency: 'Rs. ',
      requirePinForSwitch: true,
      strictDeviceLock: true,
      kdsTargetMinutes: 15,
      payrollRules: { ...DEFAULT_PAYROLL_RULES },
      inventoryDefaultsSeededV2: true,
      gstPct: 5,
      serviceChargePct: 0,
      activeBranchId: 'br-main',
      shiftOpeningCash: 10000,
      shiftOpenedAt: now - 16 * hr,
      proFeaturesSeededV1: true,
    },
    tables: createInitialTables(now, min),
    tableZones: createInitialTableZones(),
    menu: createInitialMenu(),
    deals: createInitialDeals(),
    orders: createInitialOrders(now, min, hr),
    payments: createInitialPayments(now, min, hr),
    waiterServiceLogs,
    waiterReviews,
    chefReviews,
    restaurantFeedbacks,
    inventory: createInitialInventory(now, min, hr),
    inventoryLogs: createInitialInventoryLogs(now, min, hr),
    reservations: createInitialReservations(now, min, hr),
    staff,
    attendanceRecords,
    salaryTransactions,
    rolePermissions: createDefaultRolePermissions(),
    games: createInitialGames(now),
    historicalSales: createInitialHistoricalSales(),
    authorizedDevices: [],
    devicePairingTickets: [],
    riders,
    expenses,
    suppliers,
    supplierTransactions,
    shiftClosings,
    customers,
    branches,
    guestMessages: [],
    nextOrderSeq: 135,
    nextReceiptSeq: 2485,
    nextTokenSeq: 203,
  };
}
