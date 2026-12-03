import { BranchProfile, StaffMember } from '../src/types/restaurant';
import { createAuthStaffService } from './store/authStaffService';
import { createFinanceCrmService } from './store/financeCrmService';
import { createFloorOrderService } from './store/floorOrderService';
import { createInventoryService, syncMenuAvailabilityForIngredientHelper } from './store/inventoryService';
import { createMenuAndReviewsService } from './store/menuAndReviewsService';
import {
  isCloudRedisConfigured,
  loadAndMigrateState,
  loadStateFromCloudRedis,
  persistStateSync,
  saveStateToCloudRedis,
} from './store/persistence';
import { InternalRestaurantState, InternalStaffMember, StoreContext } from './store/types';

export {
  hashPin,
  sha256Hex,
  signDeviceCookieToken,
  signGuestToken,
  signStaffToken,
  verifyDeviceCookieToken,
  verifyGuestToken,
  verifyPinHash,
  verifyStaffToken,
} from './store/crypto';

class RestaurantStore {
  private state: InternalRestaurantState;
  private saveTimer: NodeJS.Timeout | null = null;
  private dirty = false;
  private ctx: StoreContext;

  private authStaff: ReturnType<typeof createAuthStaffService>;
  private floorOrder: ReturnType<typeof createFloorOrderService>;
  private inventorySvc: ReturnType<typeof createInventoryService>;
  private menuReviews: ReturnType<typeof createMenuAndReviewsService>;
  private financeCrm: ReturnType<typeof createFinanceCrmService>;

  constructor() {
    this.state = loadAndMigrateState();
    this.ctx = {
      state: this.state,
      schedulePersist: () => this.schedulePersist(),
      getStaffById: (id) => this.getStaffById(id),
      isPrimaryOwner: (staffId) => this.isPrimaryOwner(staffId),
      isAdminPasscodeConfigured: () => this.isAdminPasscodeConfigured(),
      stripStaffForDisplay: (s) => this.stripStaffForDisplay(s),
      getActiveBranch: () => this.getActiveBranch(),
      syncMenuAvailabilityForIngredient: (id, qty) =>
        syncMenuAvailabilityForIngredientHelper(this.ctx, id, qty),
    };
    this.authStaff = createAuthStaffService(this.ctx);
    this.floorOrder = createFloorOrderService(this.ctx);
    this.inventorySvc = createInventoryService(this.ctx);
    this.menuReviews = createMenuAndReviewsService(this.ctx);
    this.financeCrm = createFinanceCrmService(this.ctx);
  }

  public getStorageMode(): 'upstash_redis' | 'vercel_tmp' | 'local_file' {
    if (isCloudRedisConfigured()) return 'upstash_redis';
    if (process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION) return 'vercel_tmp';
    return 'local_file';
  }

  public async syncFromCloud(): Promise<void> {
    if (!isCloudRedisConfigured()) return;
    const cloudState = await loadStateFromCloudRedis();
    if (cloudState) {
      for (const key of Object.keys(this.state) as (keyof InternalRestaurantState)[]) {
        delete this.state[key];
      }
      Object.assign(this.state, cloudState);
    } else {
      await saveStateToCloudRedis(this.state);
    }
  }

  public async flushToCloud(): Promise<void> {
    if (!this.dirty) return;
    this.dirty = false;
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    persistStateSync(this.state);
    if (isCloudRedisConfigured()) {
      await saveStateToCloudRedis(this.state);
    }
  }

  private schedulePersist() {
    this.dirty = true;
    if (process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION) {
      persistStateSync(this.state);
      return;
    }
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.dirty = false;
      persistStateSync(this.state);
    }, 150);
  }

  private stripStaffForDisplay(s: InternalStaffMember): StaffMember {
    return {
      id: s.id,
      employeeCode: s.employeeCode,
      name: s.name,
      role: s.role,
      email: '',
      gender: s.gender,
      photoUrl: s.photoUrl ?? null,
      assignedDutyZone: s.assignedDutyZone,
      assignedTableFrom: s.assignedTableFrom ?? null,
      assignedTableTo: s.assignedTableTo ?? null,
      hasPin: s.hasPin,
      shiftStatus: s.shiftStatus,
      ordersHandled: s.ordersHandled,
      avgResponseSec: s.avgResponseSec,
      tipsEarned: 0,
      reviewsCount: s.reviewsCount,
    };
  }

  private getActiveBranch(): BranchProfile {
    const branches = this.state.branches || [];
    return (
      branches.find((b) => b.id === this.state.settings.activeBranchId) ||
      branches[0] || {
        id: 'br-main',
        name: 'Gulberg Main Branch',
        city: 'Lahore',
        address: 'MM Alam Road, Gulberg III, Lahore',
        phone: '+92 42 35751122',
        active: true,
      }
    );
  }

  public getStaffById(id: string): InternalStaffMember | undefined {
    return this.state.staff.find((s) => s.id === id);
  }

  public isAdminPasscodeConfigured(): boolean {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return true;
    }
    const owner = this.getStaffById('st-owner');
    return Boolean(owner && owner.hasPin && owner.pinHash && owner.pinSalt);
  }

  public isPrimaryOwner(staffId: string): boolean {
    const member = this.getStaffById(staffId);
    return Boolean(member && member.id === 'st-owner' && member.role === 'owner');
  }

  // Auth, Pairing, RBAC, Staff, Attendance & Payroll
  public getPublicState = () => this.authStaff.getPublicState();
  public getGuestSafeState = () => this.authStaff.getGuestSafeState();
  public getScopedStateForStaff = (staffId: string) => this.authStaff.getScopedStateForStaff(staffId);
  public hasPermission = (...a: Parameters<typeof this.authStaff.hasPermission>) => this.authStaff.hasPermission(...a);
  public verifyOwnerPasscode = (passcode: string) => this.authStaff.verifyOwnerPasscode(passcode);
  public claimPrimaryOwnerPasscode = (passcode: string) => this.authStaff.claimPrimaryOwnerPasscode(passcode);
  public authenticateStaff = (staffId: string, pin?: string) => this.authStaff.authenticateStaff(staffId, pin);
  public setStaffPin = (staffId: string, pin: string) => this.authStaff.setStaffPin(staffId, pin);
  public toggleRequirePin = (requirePin: boolean) => this.authStaff.toggleRequirePin(requirePin);
  public toggleStrictDeviceLock = (strict: boolean) => this.authStaff.toggleStrictDeviceLock(strict);
  public createDevicePairingTicket = (staffId: string, deviceName: string, replaceExisting = false) =>
    this.authStaff.createDevicePairingTicket(staffId, deviceName, replaceExisting);
  public redeemPairingCode = (
    code: string,
    deviceName?: string,
    ua?: string,
    hardwareId?: string,
    hardwareLabel?: string
  ) => this.authStaff.redeemPairingCode(code, deviceName, ua, hardwareId, hardwareLabel);
  public requestDeviceApproval = (
    idOrStaff: string,
    deviceName?: string,
    ua?: string,
    hardwareId?: string,
    hardwareLabel?: string
  ) => this.authStaff.requestDeviceApproval(idOrStaff, deviceName, ua, hardwareId, hardwareLabel);
  public approveDevice = (deviceId: string, actorName?: string) => this.authStaff.approveDevice(deviceId, actorName);
  public revokeDevice = (deviceId: string) => this.authStaff.revokeDevice(deviceId);
  public inspectDeviceCookie = (cookieToken?: string, hardwareId?: string) =>
    this.authStaff.inspectDeviceCookie(cookieToken, hardwareId);
  public authenticateByDeviceCookie = (
    cookieToken?: string,
    pin?: string,
    hardwareId?: string,
    hardwareLabel?: string
  ) => this.authStaff.authenticateByDeviceCookie(cookieToken, pin, hardwareId, hardwareLabel);
  public verifyBoundDeviceHardware = (
    deviceId: string | null | undefined,
    staffId: string,
    hardwareId?: string
  ) => this.authStaff.verifyBoundDeviceHardware(deviceId, staffId, hardwareId);
  public isDeviceRevoked = (deviceId?: string | null) => this.authStaff.isDeviceRevoked(deviceId);
  public awardWaiterBonus = (...a: Parameters<typeof this.authStaff.awardWaiterBonus>) => this.authStaff.awardWaiterBonus(...a);
  public updatePayrollRules = (...a: Parameters<typeof this.authStaff.updatePayrollRules>) => this.authStaff.updatePayrollRules(...a);
  public recordSalaryTransaction = (...a: Parameters<typeof this.authStaff.recordSalaryTransaction>) => this.authStaff.recordSalaryTransaction(...a);
  public createStaffMember = (...a: Parameters<typeof this.authStaff.createStaffMember>) => this.authStaff.createStaffMember(...a);
  public updateStaffMember = (...a: Parameters<typeof this.authStaff.updateStaffMember>) => this.authStaff.updateStaffMember(...a);
  public clockInOutByCodeOrId = (...a: Parameters<typeof this.authStaff.clockInOutByCodeOrId>) => this.authStaff.clockInOutByCodeOrId(...a);
  public markStaffLeave = (...a: Parameters<typeof this.authStaff.markStaffLeave>) => this.authStaff.markStaffLeave(...a);
  public updateRolePermission = (...a: Parameters<typeof this.authStaff.updateRolePermission>) => this.authStaff.updateRolePermission(...a);

  // Floor, Tables, Orders, KDS, Takeaway/Delivery & Riders
  public setKdsTargetMinutes = (minutes: number) => this.floorOrder.setKdsTargetMinutes(minutes);
  public placeGuestOrder = (...a: Parameters<typeof this.floorOrder.placeGuestOrder>) => this.floorOrder.placeGuestOrder(...a);
  public acceptOrder = (...a: Parameters<typeof this.floorOrder.acceptOrder>) => this.floorOrder.acceptOrder(...a);
  public rejectOrder = (orderId: string) => this.floorOrder.rejectOrder(orderId);
  public advanceOrderItemStatus = (...a: Parameters<typeof this.floorOrder.advanceOrderItemStatus>) => this.floorOrder.advanceOrderItemStatus(...a);
  public assignOrderItemChef = (...a: Parameters<typeof this.floorOrder.assignOrderItemChef>) => this.floorOrder.assignOrderItemChef(...a);
  public bumpOrderTicket = (...a: Parameters<typeof this.floorOrder.bumpOrderTicket>) => this.floorOrder.bumpOrderTicket(...a);
  public markOrderPickedUpByWaiter = (orderId: string, staffId: string) =>
    this.floorOrder.markOrderPickedUpByWaiter(orderId, staffId);
  public callWaiter = (tableId: string, reason?: string) => this.floorOrder.callWaiter(tableId, reason);
  public markWaiterArrived = (tableId: string, staffId: string) => this.floorOrder.markWaiterArrived(tableId, staffId);
  public confirmWaiterArrival = (tableId: string, confirmed: boolean) => this.floorOrder.confirmWaiterArrival(tableId, confirmed);
  public claimTablesForWaiter = (waiterId: string, tableIds: string[]) => this.floorOrder.claimTablesForWaiter(waiterId, tableIds);
  public updateTable = (...a: Parameters<typeof this.floorOrder.updateTable>) => this.floorOrder.updateTable(...a);
  public addTable = (...a: Parameters<typeof this.floorOrder.addTable>) => this.floorOrder.addTable(...a);
  public addTableZone = (name: string) => this.floorOrder.addTableZone(name);
  public renameTableZone = (oldName: string, newName: string) => this.floorOrder.renameTableZone(oldName, newName);
  public deleteTableZone = (name: string, moveToZone?: string) => this.floorOrder.deleteTableZone(name, moveToZone);
  public assignTablesZone = (...a: Parameters<typeof this.floorOrder.assignTablesZone>) => this.floorOrder.assignTablesZone(...a);
  public setTotalTables = (targetCount: number, defaultZone?: string) => this.floorOrder.setTotalTables(targetCount, defaultZone);
  public transferOrMergeTable = (...a: Parameters<typeof this.floorOrder.transferOrMergeTable>) => this.floorOrder.transferOrMergeTable(...a);
  public createDirectOrder = (...a: Parameters<typeof this.floorOrder.createDirectOrder>) => this.floorOrder.createDirectOrder(...a);
  public updateOrderDelivery = (...a: Parameters<typeof this.floorOrder.updateOrderDelivery>) => this.floorOrder.updateOrderDelivery(...a);
  public upsertRider = (...a: Parameters<typeof this.floorOrder.upsertRider>) => this.floorOrder.upsertRider(...a);
  public sendGuestMessage = (...a: Parameters<typeof this.floorOrder.sendGuestMessage>) => this.floorOrder.sendGuestMessage(...a);
  public markGuestMessagesRead = (tableId: string) => this.floorOrder.markGuestMessagesRead(tableId);
  public unlockGuestWithPin = (tableId: string, pin: string) => this.floorOrder.unlockGuestWithPin(tableId, pin);
  public requestGuestCheckIn = (tableId: string, guestCount?: number) => this.floorOrder.requestGuestCheckIn(tableId, guestCount);
  public decideGuestCheckIn = (tableId: string, approve: boolean) => this.floorOrder.decideGuestCheckIn(tableId, approve);
  public claimApprovedGuestCheckIn = (tableId: string, requestId: string) => this.floorOrder.claimApprovedGuestCheckIn(tableId, requestId);
  public rotateTableAccess = (...a: Parameters<typeof this.floorOrder.rotateTableAccess>) => this.floorOrder.rotateTableAccess(...a);
  public setRequireTableSessionLock = (enabled: boolean) => this.floorOrder.setRequireTableSessionLock(enabled);
  public verifyGuestTableSession = (tableId: string, sessionId: string, accessNonce: string) => this.floorOrder.verifyGuestTableSession(tableId, sessionId, accessNonce);

  // Inventory
  public adjustInventory = (...a: Parameters<typeof this.inventorySvc.adjustInventory>) => this.inventorySvc.adjustInventory(...a);
  public upsertInventoryItem = (...a: Parameters<typeof this.inventorySvc.upsertInventoryItem>) => this.inventorySvc.upsertInventoryItem(...a);
  public recordInventoryTransaction = (...a: Parameters<typeof this.inventorySvc.recordInventoryTransaction>) => this.inventorySvc.recordInventoryTransaction(...a);
  public deleteInventoryItem = (id: string) => this.inventorySvc.deleteInventoryItem(id);

  // Menu, Deals & Reviews
  public upsertMenuItem = (...a: Parameters<typeof this.menuReviews.upsertMenuItem>) => this.menuReviews.upsertMenuItem(...a);
  public upsertDeal = (...a: Parameters<typeof this.menuReviews.upsertDeal>) => this.menuReviews.upsertDeal(...a);
  public deleteDeal = (dealId: string) => this.menuReviews.deleteDeal(dealId);
  public submitWaiterReview = (...a: Parameters<typeof this.menuReviews.submitWaiterReview>) => this.menuReviews.submitWaiterReview(...a);
  public submitChefReview = (...a: Parameters<typeof this.menuReviews.submitChefReview>) => this.menuReviews.submitChefReview(...a);
  public submitUnifiedGuestReview = (...a: Parameters<typeof this.menuReviews.submitUnifiedGuestReview>) => this.menuReviews.submitUnifiedGuestReview(...a);
  public submitReview = (...a: Parameters<typeof this.menuReviews.submitReview>) => this.menuReviews.submitReview(...a);

  // Billing, Reservations, Games, Expenses, Khata, Shift Audit, CRM & Branches
  public payTableBill = (...a: Parameters<typeof this.financeCrm.payTableBill>) => this.financeCrm.payTableBill(...a);
  public payDirectOrder = (...a: Parameters<typeof this.financeCrm.payDirectOrder>) => this.financeCrm.payDirectOrder(...a);
  public sendReceiptEmail = (paymentId: string, email: string) => this.financeCrm.sendReceiptEmail(paymentId, email);
  public redeemTableReward = (tableId: string) => this.financeCrm.redeemTableReward(tableId);
  public createReservation = (...a: Parameters<typeof this.financeCrm.createReservation>) => this.financeCrm.createReservation(...a);
  public updateReservationStatus = (...a: Parameters<typeof this.financeCrm.updateReservationStatus>) => this.financeCrm.updateReservationStatus(...a);
  public makeGameMove = (...a: Parameters<typeof this.financeCrm.makeGameMove>) => this.financeCrm.makeGameMove(...a);
  public resetGame = (...a: Parameters<typeof this.financeCrm.resetGame>) => this.financeCrm.resetGame(...a);
  public addExpense = (...a: Parameters<typeof this.financeCrm.addExpense>) => this.financeCrm.addExpense(...a);
  public deleteExpense = (expenseId: string) => this.financeCrm.deleteExpense(expenseId);
  public upsertSupplier = (...a: Parameters<typeof this.financeCrm.upsertSupplier>) => this.financeCrm.upsertSupplier(...a);
  public recordSupplierTransaction = (...a: Parameters<typeof this.financeCrm.recordSupplierTransaction>) => this.financeCrm.recordSupplierTransaction(...a);
  public closeShiftAudit = (...a: Parameters<typeof this.financeCrm.closeShiftAudit>) => this.financeCrm.closeShiftAudit(...a);
  public upsertCustomer = (...a: Parameters<typeof this.financeCrm.upsertCustomer>) => this.financeCrm.upsertCustomer(...a);
  public updateTaxAndBranchSettings = (...a: Parameters<typeof this.financeCrm.updateTaxAndBranchSettings>) => this.financeCrm.updateTaxAndBranchSettings(...a);
  public upsertBranch = (...a: Parameters<typeof this.financeCrm.upsertBranch>) => this.financeCrm.upsertBranch(...a);
}

export const store = new RestaurantStore();
