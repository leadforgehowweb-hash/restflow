import crypto from 'crypto';
import {
  AttendanceRecord,
  AttendanceStatus,
  AuthorizedDevice,
  DEFAULT_PAYROLL_RULES,
  DevicePairingTicket,
  PayrollRuleSettings,
  Permission,
  PublicRestaurantState,
  RoleId,
  SalaryTransaction,
  StaffGender,
  StaffMember,
} from '../../src/types/restaurant';
import {
  hashPin,
  sanitizePhotoUrl,
  sha256Hex,
  signDeviceCookieToken,
  signStaffToken,
  verifyDeviceCookieToken,
  verifyPinHash,
} from './crypto';
import {
  InternalAuthorizedDevice,
  InternalDevicePairingTicket,
  InternalStaffMember,
  StoreContext,
} from './types';

function resolveStaffIdentifier(
  ctx: StoreContext,
  raw: string
): InternalStaffMember | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  let extracted = trimmed;
  try {
    if (trimmed.includes('waiterId=')) {
      const u = new URL(trimmed.startsWith('http') ? trimmed : `https://x.local/${trimmed}`);
      const p = u.searchParams.get('waiterId');
      if (p) extracted = p.trim();
    }
  } catch {
    // ignore URL parse
  }
  const lower = extracted.toLowerCase();
  return ctx.state.staff.find(
    (s) =>
      s.id.toLowerCase() === lower ||
      (s.employeeCode || '').toLowerCase() === lower
  );
}

function getLocalDateKey(ts = Date.now()): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function generateEmployeeCode(ctx: StoreContext, role: RoleId): string {
  const prefixMap: Record<RoleId, string> = {
    owner: 'OWN',
    manager: 'MGR',
    waiter: 'WTR',
    chef: 'CHF',
    cashier: 'CSH',
  };
  const prefix = `SG-${prefixMap[role] || 'STF'}-`;
  const existing = new Set(ctx.state.staff.map((s) => s.employeeCode || ''));
  let seq = 101;
  while (existing.has(`${prefix}${seq}`) && seq < 9999) {
    seq += 1;
  }
  return `${prefix}${seq}`;
}

export function createAuthStaffService(ctx: StoreContext) {
  const getPublicState = (): PublicRestaurantState => {
    const now = Date.now();
    const activeTickets = (ctx.state.devicePairingTickets || [])
      .filter((t) => t.expiresAt > now)
      .map(({ codeHash: _ch, ...pub }) => pub);
    const devices = (ctx.state.authorizedDevices || []).map(
      ({ deviceSecretHash: _dh, hardwareSignatureHash: _hsh, ...pub }) => ({
        ...pub,
        hardwareBound: Boolean(_hsh),
      })
    );
    return {
      settings: {
        ...ctx.state.settings,
        adminPasscodeConfigured: ctx.isAdminPasscodeConfigured(),
      },
      tables: ctx.state.tables.map(({ guestSessionNonce: _gsn, approvedCheckInRequestId: _acr, ...pubT }) => pubT),
      tableZones: ctx.state.tableZones || [],
      menu: ctx.state.menu,
      deals: ctx.state.deals || [],
      orders: ctx.state.orders,
      payments: ctx.state.payments,
      waiterServiceLogs: ctx.state.waiterServiceLogs || [],
      waiterReviews: ctx.state.waiterReviews || [],
      chefReviews: ctx.state.chefReviews || [],
      restaurantFeedbacks: ctx.state.restaurantFeedbacks || [],
      inventory: ctx.state.inventory,
      inventoryLogs: ctx.state.inventoryLogs.slice(0, 80),
      reservations: ctx.state.reservations,
      staff: ctx.state.staff.map(({ pinHash: _h, pinSalt: _s, ...pub }) => pub),
      attendanceRecords: ctx.state.attendanceRecords || [],
      salaryTransactions: (ctx.state.salaryTransactions || []).slice(0, 120),
      rolePermissions: ctx.state.rolePermissions,
      games: ctx.state.games,
      historicalSales: ctx.state.historicalSales,
      authorizedDevices: devices,
      devicePairingTickets: activeTickets,
      riders: ctx.state.riders || [],
      expenses: ctx.state.expenses || [],
      suppliers: ctx.state.suppliers || [],
      supplierTransactions: ctx.state.supplierTransactions || [],
      shiftClosings: ctx.state.shiftClosings || [],
      customers: ctx.state.customers || [],
      branches: ctx.state.branches || [],
      guestMessages: (ctx.state.guestMessages || []).slice(0, 120),
      serverTime: now,
    };
  };

  const getGuestSafeState = (): PublicRestaurantState => ({
    settings: {
      brandName: ctx.state.settings.brandName,
      restaurantName: ctx.state.settings.restaurantName,
      wifiSsid: ctx.state.settings.wifiSsid,
      wifiPassword: ctx.state.settings.wifiPassword,
      currency: ctx.state.settings.currency,
      requirePinForSwitch: ctx.state.settings.requirePinForSwitch,
      strictDeviceLock: ctx.state.settings.strictDeviceLock ?? true,
      requireTableSessionLock: ctx.state.settings.requireTableSessionLock ?? true,
      adminPasscodeConfigured: ctx.isAdminPasscodeConfigured(),
      kdsTargetMinutes: ctx.state.settings.kdsTargetMinutes,
      payrollRules: { ...DEFAULT_PAYROLL_RULES },
      gstPct: ctx.state.settings.gstPct ?? 5,
      serviceChargePct: ctx.state.settings.serviceChargePct ?? 0,
      activeBranchId: ctx.state.settings.activeBranchId || 'br-main',
    },
    tables: ctx.state.tables.map(
      ({
        tablePin: _tp,
        guestSessionNonce: _gsn,
        approvedCheckInRequestId: _acr,
        guestCheckInRequest,
        ...pubT
      }) => ({
        ...pubT,
        guestCheckInRequest: guestCheckInRequest
          ? {
              guestCount: guestCheckInRequest.guestCount,
              requestedAt: guestCheckInRequest.requestedAt,
              status: guestCheckInRequest.status,
            }
          : null,
      })
    ),
    tableZones: ctx.state.tableZones || [],
    menu: ctx.state.menu,
    deals: ctx.state.deals || [],
    orders: ctx.state.orders,
    payments: ctx.state.payments.map((p) => ({ ...p, emailSentTo: null })),
    waiterServiceLogs: [],
    waiterReviews: ctx.state.waiterReviews || [],
    chefReviews: ctx.state.chefReviews || [],
    restaurantFeedbacks: ctx.state.restaurantFeedbacks || [],
    inventory: [],
    inventoryLogs: [],
    reservations: [],
    staff: ctx.state.staff.map((s) => ctx.stripStaffForDisplay(s)),
    attendanceRecords: [],
    salaryTransactions: [],
    rolePermissions: ctx.state.rolePermissions,
    games: ctx.state.games,
    historicalSales: [],
    authorizedDevices: [],
    devicePairingTickets: [],
    riders: [],
    expenses: [],
    suppliers: [],
    supplierTransactions: [],
    shiftClosings: [],
    customers: [],
    branches: ctx.state.branches || [],
    guestMessages: (ctx.state.guestMessages || []).slice(0, 80),
    serverTime: Date.now(),
  });

  const getScopedStateForStaff = (staffId: string): PublicRestaurantState => {
    if (ctx.isPrimaryOwner(staffId)) {
      return getPublicState();
    }
    const base = getPublicState();
    return {
      ...base,
      staff: ctx.state.staff.map((s) => {
        if (s.id === staffId) {
          const { pinHash: _h, pinSalt: _s, ...ownPub } = s;
          return ownPub;
        }
        return ctx.stripStaffForDisplay(s);
      }),
      attendanceRecords: (ctx.state.attendanceRecords || []).filter((r) => r.staffId === staffId),
      salaryTransactions: (ctx.state.salaryTransactions || []).filter((tx) => tx.staffId === staffId),
      authorizedDevices: [],
      devicePairingTickets: [],
    };
  };

  const hasPermission = (staffId: string, permission: Permission): boolean => {
    const member = ctx.getStaffById(staffId);
    if (!member) return false;
    if (permission === 'rbac:manage' && !ctx.isPrimaryOwner(staffId)) return false;
    const perms = ctx.state.rolePermissions[member.role] || [];
    return perms.includes(permission);
  };

  const verifyOwnerPasscode = (passcode: string): boolean => {
    const envCode = process.env.ADMIN_PASSCODE?.trim();
    if (envCode && envCode.length > 0) {
      const a = crypto.createHash('sha256').update(passcode).digest();
      const b = crypto.createHash('sha256').update(envCode).digest();
      return crypto.timingSafeEqual(a, b);
    }
    const owner = ctx.getStaffById('st-owner');
    if (!owner || !owner.hasPin || !owner.pinHash || !owner.pinSalt) return false;
    return verifyPinHash(passcode, owner.pinHash, owner.pinSalt);
  };

  const claimPrimaryOwnerPasscode = (
    passcode: string
  ): { ok: true; token: string; staff: StaffMember } | { ok: false; error: string } => {
    if (ctx.isAdminPasscodeConfigured()) {
      return { ok: false, error: 'Primary Owner Master Passcode is already claimed.' };
    }
    const clean = passcode.trim();
    if (clean.length < 4 || clean.length > 32) {
      return { ok: false, error: 'Master Passcode must be 4 to 32 characters long.' };
    }
    const owner = ctx.getStaffById('st-owner');
    if (!owner) return { ok: false, error: 'Primary Owner profile not found.' };
    const { hash, salt } = hashPin(clean);
    owner.hasPin = true;
    owner.pinHash = hash;
    owner.pinSalt = salt;
    ctx.state.settings.requirePinForSwitch = true;
    ctx.state.settings.strictDeviceLock = true;
    ctx.schedulePersist();
    const token = signStaffToken(owner.id);
    const { pinHash: _h, pinSalt: _s, ...pub } = owner;
    return { ok: true, token, staff: pub };
  };

  const authenticateStaff = (
    staffId: string,
    pin?: string
  ): { ok: true; token: string; staff: StaffMember } | { ok: false; error: string } => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: 'Staff member not found.' };
    if (member.id === 'st-owner' || member.role === 'owner') {
      if (!ctx.isAdminPasscodeConfigured()) {
        return { ok: false, error: 'Primary Owner passcode is not configured yet.' };
      }
      if (!pin || !verifyOwnerPasscode(pin)) {
        return { ok: false, error: 'Invalid Primary Owner Master Passcode.' };
      }
    } else if (member.hasPin && member.pinHash && member.pinSalt) {
      if (!pin || !verifyPinHash(pin, member.pinHash, member.pinSalt)) {
        return { ok: false, error: 'Invalid staff PIN.' };
      }
    }
    const token = signStaffToken(member.id);
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, token, staff: pub };
  };

  const setStaffPin = (staffId: string, pin: string): boolean => {
    const member = ctx.getStaffById(staffId);
    if (!member) return false;
    if (member.id === 'st-owner' && !pin.trim() && !process.env.ADMIN_PASSCODE?.trim()) {
      return false;
    }
    if (!pin.trim()) {
      member.hasPin = false;
      member.pinHash = null;
      member.pinSalt = null;
    } else {
      const { hash, salt } = hashPin(pin.trim());
      member.hasPin = true;
      member.pinHash = hash;
      member.pinSalt = salt;
    }
    ctx.schedulePersist();
    return true;
  };

  const toggleRequirePin = (requirePin: boolean) => {
    ctx.state.settings.requirePinForSwitch = requirePin;
    ctx.schedulePersist();
  };

  const toggleStrictDeviceLock = (strict: boolean) => {
    ctx.state.settings.strictDeviceLock = strict;
    ctx.schedulePersist();
  };

  const toPublicDevice = (device: InternalAuthorizedDevice): AuthorizedDevice => {
    const { deviceSecretHash: _dh, hardwareSignatureHash: _hsh, ...pub } = device;
    return {
      ...pub,
      hardwareBound: Boolean(_hsh),
    };
  };

  const supersedeExistingStaffDevices = (
    staffId: string,
    newDeviceId: string,
    now: number
  ): string[] => {
    const replacedIds: string[] = [];
    for (const dev of ctx.state.authorizedDevices || []) {
      if (dev.staffId === staffId && dev.id !== newDeviceId && dev.status !== 'revoked') {
        dev.status = 'revoked';
        dev.replacedAt = now;
        dev.replacedByDeviceId = newDeviceId;
        dev.deviceSecretHash = sha256Hex(`REPLACED:${crypto.randomUUID()}`);
        replacedIds.push(dev.id);
      }
    }
    return replacedIds;
  };

  const createDevicePairingTicket = (
    staffId: string,
    deviceName: string,
    replaceExisting = false
  ): { ok: true; ticket: DevicePairingTicket } | { ok: false; error: string } => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: 'Staff member not found.' };
    if (member.role === 'owner') {
      return { ok: false, error: 'Owner logs in directly with Master Passcode, not worker pairing.' };
    }
    const now = Date.now();
    // Keep only unexpired tickets, and supersede any previous unused ticket for this staff member
    ctx.state.devicePairingTickets = (ctx.state.devicePairingTickets || []).filter(
      (t) => t.expiresAt > now && t.staffId !== member.id
    );
    const hasExistingApproved = (ctx.state.authorizedDevices || []).some(
      (d) => d.staffId === member.id && d.status === 'approved'
    );
    const rawCode = `SG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const ticket: InternalDevicePairingTicket = {
      id: `pair-${crypto.randomUUID().slice(0, 8)}`,
      code: rawCode,
      codeHash: sha256Hex(rawCode),
      staffId: member.id,
      staffName: member.name,
      role: member.role,
      deviceName: String(deviceName || `${member.name} Mobile`).trim().slice(0, 60),
      replaceExisting: Boolean(replaceExisting || hasExistingApproved),
      createdAt: now,
      expiresAt: now + 30 * 60 * 1000,
    };
    ctx.state.devicePairingTickets.unshift(ticket);
    ctx.schedulePersist();
    const { codeHash: _ch, ...pubTicket } = ticket;
    return { ok: true, ticket: pubTicket };
  };

  const redeemPairingCode = (
    code: string,
    deviceName?: string,
    userAgentShort?: string,
    hardwareId?: string,
    hardwareLabel?: string
  ):
    | {
        ok: true;
        device: AuthorizedDevice;
        cookieToken: string;
        staff: StaffMember;
        token: string;
        replacedDeviceIds: string[];
      }
    | { ok: false; error: string } => {
    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) return { ok: false, error: 'Pairing code is required.' };
    const cleanHwId = String(hardwareId || '').trim();
    if (ctx.state.settings.strictDeviceLock !== false && cleanHwId.length < 12) {
      return {
        ok: false,
        error: 'Hardware signature unavailable in this browser. Refresh and try again.',
      };
    }
    const now = Date.now();
    ctx.state.devicePairingTickets = (ctx.state.devicePairingTickets || []).filter(
      (t) => t.expiresAt > now
    );
    const codeHash = sha256Hex(normalized);
    const idx = ctx.state.devicePairingTickets.findIndex((t) => t.codeHash === codeHash);
    if (idx === -1) {
      return { ok: false, error: 'Invalid or expired pairing code. Ask Owner for a fresh code.' };
    }
    const ticket = ctx.state.devicePairingTickets[idx];
    ctx.state.devicePairingTickets.splice(idx, 1);
    const member = ctx.getStaffById(ticket.staffId);
    if (!member) return { ok: false, error: 'Assigned staff member no longer exists.' };

    const deviceSecret = crypto.randomBytes(24).toString('hex');
    const deviceId = `dev-${crypto.randomUUID().slice(0, 8)}`;
    const hwHash = cleanHwId ? sha256Hex(cleanHwId) : null;
    const hwLabelClean = hardwareLabel ? String(hardwareLabel).trim().slice(0, 60) : null;
    const device: InternalAuthorizedDevice = {
      id: deviceId,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      role: member.role,
      deviceName: String(deviceName || ticket.deviceName || `${member.name} Mobile`).trim().slice(0, 60),
      userAgentShort: String(userAgentShort || '').slice(0, 80),
      hardwareBound: Boolean(hwHash),
      hardwareLabel: hwLabelClean,
      hardwareSignatureHash: hwHash,
      replacedAt: null,
      replacedByDeviceId: null,
      status: 'approved',
      requestedAt: now,
      approvedAt: now,
      approvedByStaffName: ticket.replaceExisting
        ? 'Owner Mobile Transfer (Data Preserved)'
        : 'Owner Hardware Pairing',
      lastSeenAt: now,
      deviceSecretHash: sha256Hex(deviceSecret),
    };
    if (!Array.isArray(ctx.state.authorizedDevices)) ctx.state.authorizedDevices = [];
    // Single active hardware device per staff member — revoke any prior phones while keeping all worker history intact
    const replacedDeviceIds = supersedeExistingStaffDevices(member.id, deviceId, now);
    ctx.state.authorizedDevices.unshift(device);
    ctx.schedulePersist();
    const cookieToken = signDeviceCookieToken(deviceId, deviceSecret);
    const staffToken = signStaffToken(member.id, deviceId);
    const { pinHash: _h, pinSalt: _s, ...pubStaff } = member;
    return {
      ok: true,
      device: toPublicDevice(device),
      cookieToken,
      staff: pubStaff,
      token: staffToken,
      replacedDeviceIds,
    };
  };

  const requestDeviceApproval = (
    identifierOrStaffId: string,
    deviceName?: string,
    userAgentShort?: string,
    hardwareId?: string,
    hardwareLabel?: string
  ): { ok: true; device: AuthorizedDevice; cookieToken: string } | { ok: false; error: string } => {
    const member = resolveStaffIdentifier(ctx, identifierOrStaffId);
    if (!member) {
      return { ok: false, error: `Staff Card ID or profile "${identifierOrStaffId}" not found.` };
    }
    if (member.role === 'owner') {
      return { ok: false, error: 'Owner must sign in using the Owner Master Passcode.' };
    }
    const cleanHwId = String(hardwareId || '').trim();
    const now = Date.now();
    const deviceSecret = crypto.randomBytes(24).toString('hex');
    const deviceId = `dev-${crypto.randomUUID().slice(0, 8)}`;
    const hwHash = cleanHwId.length >= 12 ? sha256Hex(cleanHwId) : null;
    const device: InternalAuthorizedDevice = {
      id: deviceId,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      role: member.role,
      deviceName: String(deviceName || `${member.name} Phone`).trim().slice(0, 60),
      userAgentShort: String(userAgentShort || '').slice(0, 80),
      hardwareBound: Boolean(hwHash),
      hardwareLabel: hardwareLabel ? String(hardwareLabel).trim().slice(0, 60) : null,
      hardwareSignatureHash: hwHash,
      replacedAt: null,
      replacedByDeviceId: null,
      status: 'pending',
      requestedAt: now,
      approvedAt: null,
      approvedByStaffName: null,
      lastSeenAt: now,
      deviceSecretHash: sha256Hex(deviceSecret),
    };
    if (!Array.isArray(ctx.state.authorizedDevices)) ctx.state.authorizedDevices = [];
    ctx.state.authorizedDevices.unshift(device);
    ctx.schedulePersist();
    const cookieToken = signDeviceCookieToken(deviceId, deviceSecret);
    return { ok: true, device: toPublicDevice(device), cookieToken };
  };

  const approveDevice = (
    deviceId: string,
    actorName = 'Owner'
  ): { ok: true; device: AuthorizedDevice; replacedDeviceIds: string[] } | { ok: false; error: string } => {
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    if (!device) return { ok: false, error: 'Device request not found.' };
    const now = Date.now();
    device.status = 'approved';
    device.approvedAt = now;
    device.approvedByStaffName = actorName;
    device.replacedAt = null;
    device.replacedByDeviceId = null;
    const replacedDeviceIds = supersedeExistingStaffDevices(device.staffId, device.id, now);
    ctx.schedulePersist();
    return { ok: true, device: toPublicDevice(device), replacedDeviceIds };
  };

  const revokeDevice = (
    deviceId: string
  ): { ok: true; device: AuthorizedDevice } | { ok: false; error: string } => {
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    if (!device) return { ok: false, error: 'Device not found.' };
    device.status = 'revoked';
    device.deviceSecretHash = sha256Hex(`REVOKED:${crypto.randomUUID()}`);
    ctx.schedulePersist();
    return { ok: true, device: toPublicDevice(device) };
  };

  const inspectDeviceCookie = (cookieToken?: string, hardwareId?: string) => {
    if (!cookieToken) {
      return {
        status: 'none' as const,
        device: null,
        staffHasPin: false,
        hardwareMismatch: false,
      };
    }
    const parsed = verifyDeviceCookieToken(cookieToken);
    if (!parsed) {
      return {
        status: 'none' as const,
        device: null,
        staffHasPin: false,
        hardwareMismatch: false,
      };
    }
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === parsed.deviceId);
    if (!device || device.deviceSecretHash !== sha256Hex(parsed.secret)) {
      return {
        status: 'none' as const,
        device: null,
        staffHasPin: false,
        hardwareMismatch: false,
      };
    }
    const member = ctx.getStaffById(device.staffId);
    if (!member) {
      return {
        status: 'revoked' as const,
        device: null,
        staffHasPin: false,
        hardwareMismatch: false,
      };
    }
    const cleanHwId = String(hardwareId || '').trim();
    if (device.hardwareSignatureHash && cleanHwId) {
      if (sha256Hex(cleanHwId) !== device.hardwareSignatureHash) {
        return {
          status: 'revoked' as const,
          device: toPublicDevice(device),
          staffHasPin: Boolean(member.hasPin && member.pinHash),
          hardwareMismatch: true,
        };
      }
    }
    return {
      status: device.status,
      device: toPublicDevice(device),
      staffHasPin: Boolean(member.hasPin && member.pinHash),
      hardwareMismatch: false,
    };
  };

  const authenticateByDeviceCookie = (
    cookieToken?: string,
    pin?: string,
    hardwareId?: string,
    hardwareLabel?: string
  ):
    | { ok: true; token: string; staff: StaffMember; device: AuthorizedDevice }
    | {
        ok: false;
        status: 'none' | 'pending' | 'revoked' | 'pin_required' | 'invalid_pin';
        error: string;
        device?: AuthorizedDevice | null;
      } => {
    const inspected = inspectDeviceCookie(cookieToken, hardwareId);
    if (inspected.status === 'none' || !inspected.device) {
      return { ok: false, status: 'none', error: 'This mobile is not registered as a staff device.' };
    }
    if (inspected.hardwareMismatch) {
      return {
        ok: false,
        status: 'revoked',
        error: 'Hardware Lock Mismatch: Yeh mobile is staff account par registered nahi hai.',
        device: inspected.device,
      };
    }
    if (inspected.status === 'pending') {
      return {
        ok: false,
        status: 'pending',
        error: 'Waiting for Primary Owner approval on this mobile.',
        device: inspected.device,
      };
    }
    if (inspected.status === 'revoked') {
      return {
        ok: false,
        status: 'revoked',
        error: inspected.device.replacedAt
          ? 'This old mobile was replaced by a new registered phone.'
          : 'This mobile device access was revoked by the Primary Owner.',
        device: inspected.device,
      };
    }
    const member = ctx.getStaffById(inspected.device.staffId);
    if (!member) return { ok: false, status: 'revoked', error: 'Staff profile no longer exists.' };
    const cleanHwId = String(hardwareId || '').trim();
    const internalDev = (ctx.state.authorizedDevices || []).find((d) => d.id === inspected.device!.id);
    if (internalDev?.hardwareSignatureHash && cleanHwId.length >= 12) {
      if (sha256Hex(cleanHwId) !== internalDev.hardwareSignatureHash) {
        return {
          ok: false,
          status: 'revoked',
          error: 'Hardware Lock Mismatch: Sirf original paired phone hi open ho sakta hai.',
          device: inspected.device,
        };
      }
    }
    if (member.hasPin && member.pinHash && member.pinSalt) {
      if (!pin) {
        return {
          ok: false,
          status: 'pin_required',
          error: 'Enter your personal Staff PIN to unlock this approved mobile.',
          device: inspected.device,
        };
      }
      if (!verifyPinHash(pin, member.pinHash, member.pinSalt)) {
        return {
          ok: false,
          status: 'invalid_pin',
          error: 'Incorrect Staff PIN.',
          device: inspected.device,
        };
      }
    }
    if (internalDev) {
      internalDev.lastSeenAt = Date.now();
      if (!internalDev.hardwareSignatureHash && cleanHwId.length >= 12) {
        internalDev.hardwareSignatureHash = sha256Hex(cleanHwId);
        internalDev.hardwareBound = true;
      }
      if (hardwareLabel && !internalDev.hardwareLabel) {
        internalDev.hardwareLabel = String(hardwareLabel).trim().slice(0, 60);
      }
      ctx.schedulePersist();
    }
    const token = signStaffToken(member.id, inspected.device.id);
    const { pinHash: _h, pinSalt: _s, ...pubStaff } = member;
    return {
      ok: true,
      token,
      staff: pubStaff,
      device: internalDev ? toPublicDevice(internalDev) : inspected.device,
    };
  };

  const verifyBoundDeviceHardware = (
    deviceId: string | null | undefined,
    staffId: string,
    hardwareId?: string
  ): { ok: true; device: AuthorizedDevice } | { ok: false; error: string } => {
    if (!deviceId) {
      return {
        ok: false,
        error: 'Hardware Lock Active: Sirf aap ke paired mobile phone se hi Hazri/Chutti lag sakti hai.',
      };
    }
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    if (!device || device.status !== 'approved') {
      return {
        ok: false,
        error: 'Yeh mobile phone block ya tabdeel kar diya gaya hai. Owner se naya QR lein.',
      };
    }
    if (device.staffId !== staffId) {
      return {
        ok: false,
        error: 'Security Alert: Yeh mobile kisi doosre staff member ke naam registered hai.',
      };
    }
    const cleanHwId = String(hardwareId || '').trim();
    if (device.hardwareSignatureHash) {
      if (!cleanHwId || sha256Hex(cleanHwId) !== device.hardwareSignatureHash) {
        return {
          ok: false,
          error: 'Hardware Lock Mismatch: Doosre mobile ya browser se Hazri nahi lag sakti.',
        };
      }
    }
    device.lastSeenAt = Date.now();
    return { ok: true, device: toPublicDevice(device) };
  };

  const isDeviceRevoked = (deviceId?: string | null): boolean => {
    if (!deviceId) return false;
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    return !device || device.status !== 'approved';
  };

  const awardWaiterBonus = (
    staffId: string,
    amount: number,
    note = 'Performance Bonus / Reward',
    actorName = 'Admin'
  ): { ok: true; staff: StaffMember } | { ok: false; error: string } => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: 'Staff member not found.' };
    const safeAmount = Math.max(50, Math.min(200000, Math.round(Number(amount) || 500)));
    member.rewardsGiven = (member.rewardsGiven || 0) + 1;
    member.bonusTotal = (member.bonusTotal || 0) + safeAmount;
    member.tipsEarned = (member.tipsEarned || 0) + safeAmount;
    if (!Array.isArray(ctx.state.salaryTransactions)) ctx.state.salaryTransactions = [];
    ctx.state.salaryTransactions.unshift({
      id: `sal-tx-${crypto.randomUUID().slice(0, 6)}`,
      staffId: member.id,
      staffName: member.name,
      type: 'reward',
      amount: safeAmount,
      note: String(note || 'Performance Bonus / Reward').slice(0, 140),
      actorName,
      createdAt: Date.now(),
    });
    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, staff: pub };
  };

  const updatePayrollRules = (patch: Partial<PayrollRuleSettings>): PayrollRuleSettings => {
    const cur = ctx.state.settings.payrollRules || { ...DEFAULT_PAYROLL_RULES };
    const clampPct = (v: unknown, def: number, min = 0, max = 100) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : def;
    };
    const updated: PayrollRuleSettings = {
      attendanceWeightPct: clampPct(patch.attendanceWeightPct, cur.attendanceWeightPct),
      punctualityWeightPct: clampPct(patch.punctualityWeightPct, cur.punctualityWeightPct),
      serviceWeightPct: clampPct(patch.serviceWeightPct, cur.serviceWeightPct),
      speedWeightPct: clampPct(patch.speedWeightPct, cur.speedWeightPct),
      ratingWeightPct: clampPct(patch.ratingWeightPct, cur.ratingWeightPct),
      bestWorkerMinPct: clampPct(patch.bestWorkerMinPct, cur.bestWorkerMinPct, 50, 100),
      goodWorkerMinPct: clampPct(patch.goodWorkerMinPct, cur.goodWorkerMinPct, 30, 99),
      bestRewardBonusPct: clampPct(patch.bestRewardBonusPct, cur.bestRewardBonusPct, 0, 100),
      lowPerfPenaltyTriggerPct: clampPct(patch.lowPerfPenaltyTriggerPct, cur.lowPerfPenaltyTriggerPct, 20, 95),
      lowPerfDeductionPct: clampPct(patch.lowPerfDeductionPct, cur.lowPerfDeductionPct, 0, 50),
      freeLeaveAllowanceDays: clampPct(patch.freeLeaveAllowanceDays, cur.freeLeaveAllowanceDays, 0, 15),
      perExtraLeaveCutPct: clampPct(patch.perExtraLeaveCutPct, cur.perExtraLeaveCutPct, 0, 25),
      perLateCutPct: clampPct(patch.perLateCutPct, cur.perLateCutPct, 0, 15),
      maxTotalDeductionPct: clampPct(patch.maxTotalDeductionPct, cur.maxTotalDeductionPct, 5, 80),
    };
    ctx.state.settings.payrollRules = updated;
    ctx.schedulePersist();
    return updated;
  };

  const recordSalaryTransaction = (
    staffId: string,
    input: {
      type: SalaryTransaction['type'];
      amount: number;
      note?: string;
      actorName?: string;
    }
  ): { ok: true; staff: StaffMember; transaction: SalaryTransaction } | { ok: false; error: string } => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: 'Staff member not found.' };
    const safeAmount = Math.max(0, Math.min(2000000, Math.round(Number(input.amount) || 0)));
    if (safeAmount <= 0 && input.type !== 'salary_update') {
      return { ok: false, error: 'Amount must be greater than 0.' };
    }
    if (input.type === 'advance') member.advanceTaken = (member.advanceTaken || 0) + safeAmount;
    else if (input.type === 'advance_repay') member.advanceTaken = Math.max(0, (member.advanceTaken || 0) - safeAmount);
    else if (input.type === 'deduction') member.extraDeduction = (member.extraDeduction || 0) + safeAmount;
    else if (input.type === 'reward') {
      member.rewardsGiven = (member.rewardsGiven || 0) + 1;
      member.bonusTotal = (member.bonusTotal || 0) + safeAmount;
    } else if (input.type === 'salary_update') {
      member.baseSalary = Math.max(5000, safeAmount);
    }

    if (!Array.isArray(ctx.state.salaryTransactions)) ctx.state.salaryTransactions = [];
    const tx: SalaryTransaction = {
      id: `sal-tx-${crypto.randomUUID().slice(0, 6)}`,
      staffId: member.id,
      staffName: member.name,
      type: input.type,
      amount: safeAmount,
      note: String(input.note || '').trim().slice(0, 140) || input.type.replace('_', ' '),
      actorName: String(input.actorName || 'Admin').slice(0, 60),
      createdAt: Date.now(),
    };
    ctx.state.salaryTransactions.unshift(tx);
    if (ctx.state.salaryTransactions.length > 200) {
      ctx.state.salaryTransactions = ctx.state.salaryTransactions.slice(0, 200);
    }
    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, staff: pub, transaction: tx };
  };

  const createStaffMember = (input: {
    name: string;
    role: RoleId;
    email: string;
    pin?: string;
    employeeCode?: string;
    fatherName?: string;
    gender?: StaffGender;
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
    baseSalary?: number;
    advanceTaken?: number;
    extraDeduction?: number;
  }): StaffMember => {
    const id = `st-${crypto.randomUUID().slice(0, 6)}`;
    let hasPin = false;
    let pinHash: string | null = null;
    let pinSalt: string | null = null;
    if (input.pin && input.pin.trim()) {
      const hashed = hashPin(input.pin.trim());
      hasPin = true;
      pinHash = hashed.hash;
      pinSalt = hashed.salt;
    }
    const cleanCode = input.employeeCode?.trim().toUpperCase().slice(0, 24);
    const codeExists = cleanCode && ctx.state.staff.some((s) => s.employeeCode === cleanCode);
    const assignedCode = cleanCode && !codeExists ? cleanCode : generateEmployeeCode(ctx, input.role);
    const cleanPhoto = sanitizePhotoUrl(input.photoUrl);
    const defaultSalaryMap: Record<RoleId, number> = {
      owner: 150000,
      manager: 75000,
      chef: 65000,
      cashier: 45000,
      waiter: 35000,
    };

    const member: InternalStaffMember = {
      id,
      employeeCode: assignedCode,
      name: input.name.trim(),
      fatherName: String(input.fatherName || '').trim().slice(0, 80),
      gender: input.gender === 'female' ? 'female' : 'male',
      role: input.role,
      email: input.email.trim(),
      phone: String(input.phone || '').trim().slice(0, 32),
      address: String(input.address || '').trim().slice(0, 220),
      emergencyContactName: String(input.emergencyContactName || '').trim().slice(0, 80),
      emergencyPhone: String(input.emergencyPhone || '').trim().slice(0, 32),
      cnic: String(input.cnic || '').trim().slice(0, 24),
      bloodGroup: String(input.bloodGroup || '').trim().slice(0, 8),
      joiningDate: String(input.joiningDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
      photoUrl: cleanPhoto ?? null,
      dutyInTime: String(input.dutyInTime || '09:00').slice(0, 10),
      dutyOutTime: String(input.dutyOutTime || '18:00').slice(0, 10),
      weeklyOffDay: String(input.weeklyOffDay || 'Sunday').slice(0, 20),
      assignedDutyZone: String(input.assignedDutyZone || 'Main Hall').slice(0, 60),
      assignedTableFrom:
        typeof input.assignedTableFrom === 'number' && input.assignedTableFrom > 0
          ? input.assignedTableFrom
          : null,
      assignedTableTo:
        typeof input.assignedTableTo === 'number' && input.assignedTableTo > 0
          ? input.assignedTableTo
          : null,
      assignedDutyNote: String(input.assignedDutyNote || '').trim().slice(0, 140),
      hasPin,
      pinHash,
      pinSalt,
      shiftStatus: input.role === 'waiter' ? 'off_duty' : 'on_duty',
      ordersHandled: 0,
      avgResponseSec: 18,
      tipsEarned: 0,
      reviewsCount: 0,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary:
        typeof input.baseSalary === 'number' && input.baseSalary > 0
          ? Math.round(input.baseSalary)
          : defaultSalaryMap[input.role] || 35000,
      advanceTaken:
        typeof input.advanceTaken === 'number' && input.advanceTaken >= 0
          ? Math.round(input.advanceTaken)
          : 0,
      extraDeduction:
        typeof input.extraDeduction === 'number' && input.extraDeduction >= 0
          ? Math.round(input.extraDeduction)
          : 0,
    };
    ctx.state.staff.push(member);
    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return pub;
  };

  const updateStaffMember = (
    staffId: string,
    patch: {
      role?: RoleId;
      shiftStatus?: 'on_duty' | 'off_duty';
      name?: string;
      email?: string;
      employeeCode?: string;
      fatherName?: string;
      gender?: StaffGender;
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
      baseSalary?: number;
      advanceTaken?: number;
      extraDeduction?: number;
    }
  ): boolean => {
    const member = ctx.getStaffById(staffId);
    if (!member) return false;
    if (patch.role) member.role = patch.role;
    if (patch.shiftStatus) member.shiftStatus = patch.shiftStatus;
    if (typeof patch.name === 'string' && patch.name.trim()) member.name = patch.name.trim().slice(0, 80);
    if (typeof patch.email === 'string' && patch.email.trim()) member.email = patch.email.trim().slice(0, 120);
    if (typeof patch.employeeCode === 'string' && patch.employeeCode.trim()) {
      const code = patch.employeeCode.trim().toUpperCase().slice(0, 24);
      const conflict = ctx.state.staff.some((s) => s.id !== staffId && s.employeeCode === code);
      if (!conflict) member.employeeCode = code;
    }
    if (patch.fatherName !== undefined) member.fatherName = String(patch.fatherName).trim().slice(0, 80);
    if (patch.gender === 'male' || patch.gender === 'female') member.gender = patch.gender;
    if (patch.phone !== undefined) member.phone = String(patch.phone).trim().slice(0, 32);
    if (patch.address !== undefined) member.address = String(patch.address).trim().slice(0, 220);
    if (patch.emergencyContactName !== undefined) {
      member.emergencyContactName = String(patch.emergencyContactName).trim().slice(0, 80);
    }
    if (patch.emergencyPhone !== undefined) {
      member.emergencyPhone = String(patch.emergencyPhone).trim().slice(0, 32);
    }
    if (patch.cnic !== undefined) member.cnic = String(patch.cnic).trim().slice(0, 24);
    if (patch.bloodGroup !== undefined) member.bloodGroup = String(patch.bloodGroup).trim().slice(0, 8);
    if (patch.joiningDate !== undefined) member.joiningDate = String(patch.joiningDate).trim().slice(0, 20);
    if (patch.photoUrl !== undefined) {
      const cleanPhoto = sanitizePhotoUrl(patch.photoUrl);
      if (cleanPhoto !== undefined) member.photoUrl = cleanPhoto;
    }
    if (typeof patch.dutyInTime === 'string' && patch.dutyInTime.trim()) member.dutyInTime = patch.dutyInTime.trim().slice(0, 10);
    if (typeof patch.dutyOutTime === 'string' && patch.dutyOutTime.trim()) member.dutyOutTime = patch.dutyOutTime.trim().slice(0, 10);
    if (patch.weeklyOffDay !== undefined) member.weeklyOffDay = String(patch.weeklyOffDay).trim().slice(0, 20);
    if (patch.assignedDutyZone !== undefined) member.assignedDutyZone = String(patch.assignedDutyZone).trim().slice(0, 60);
    if (patch.assignedTableFrom !== undefined) {
      member.assignedTableFrom = patch.assignedTableFrom && Number(patch.assignedTableFrom) > 0 ? Number(patch.assignedTableFrom) : null;
    }
    if (patch.assignedTableTo !== undefined) {
      member.assignedTableTo = patch.assignedTableTo && Number(patch.assignedTableTo) > 0 ? Number(patch.assignedTableTo) : null;
    }
    if (patch.assignedDutyNote !== undefined) member.assignedDutyNote = String(patch.assignedDutyNote).trim().slice(0, 140);
    if (typeof patch.baseSalary === 'number' && Number.isFinite(patch.baseSalary) && patch.baseSalary >= 0) member.baseSalary = Math.round(patch.baseSalary);
    if (typeof patch.advanceTaken === 'number' && Number.isFinite(patch.advanceTaken) && patch.advanceTaken >= 0) member.advanceTaken = Math.round(patch.advanceTaken);
    if (typeof patch.extraDeduction === 'number' && Number.isFinite(patch.extraDeduction) && patch.extraDeduction >= 0) member.extraDeduction = Math.round(patch.extraDeduction);
    ctx.schedulePersist();
    return true;
  };

  const clockInOutByCodeOrId = (
    identifier: string,
    mode: 'toggle' | 'in' | 'out' = 'toggle',
    method: 'qr_scan' | 'manual' = 'qr_scan'
  ):
    | { ok: true; action: 'in' | 'out'; staff: StaffMember; record: AttendanceRecord; assignedTablesCount: number }
    | { ok: false; error: string } => {
    const member = resolveStaffIdentifier(ctx, identifier);
    if (!member) return { ok: false, error: `Staff ID or Card "${identifier}" not found.` };

    const now = Date.now();
    const todayKey = getLocalDateKey(now);
    const openRecord = ctx.state.attendanceRecords.find(
      (r) => r.staffId === member.id && r.date === todayKey && r.checkInAt !== null && r.checkOutAt === null
    );
    const shouldClockOut = mode === 'out' || (mode === 'toggle' && Boolean(openRecord));

    if (shouldClockOut) {
      if (!openRecord) return { ok: false, error: `${member.name} is not currently checked in today.` };
      openRecord.checkOutAt = now;
      openRecord.workedMinutes = Math.max(1, Math.round((now - (openRecord.checkInAt || now)) / 60000));
      openRecord.method = method;
      member.shiftStatus = 'off_duty';
      ctx.schedulePersist();
      const { pinHash: _h, pinSalt: _s, ...pub } = member;
      return { ok: true, action: 'out', staff: pub, record: openRecord, assignedTablesCount: 0 };
    }

    if (openRecord) {
      member.shiftStatus = 'on_duty';
      const { pinHash: _h, pinSalt: _s, ...pub } = member;
      return { ok: true, action: 'in', staff: pub, record: openRecord, assignedTablesCount: 0 };
    }

    const schedIn = member.dutyInTime || '09:00';
    const [inH, inM] = schedIn.split(':').map((n) => Number(n) || 0);
    const schedToday = new Date(now);
    schedToday.setHours(inH, inM, 0, 0);
    const isLate = now - schedToday.getTime() > 20 * 60 * 1000;

    ctx.state.attendanceRecords = ctx.state.attendanceRecords.filter(
      (r) => !(r.staffId === member.id && r.date === todayKey && r.status === 'leave')
    );

    const record: AttendanceRecord = {
      id: `att-${member.id}-${now.toString(36)}`,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      date: todayKey,
      status: isLate ? 'late' : 'present',
      checkInAt: now,
      checkOutAt: null,
      workedMinutes: 0,
      scheduledIn: schedIn,
      scheduledOut: member.dutyOutTime || '18:00',
      dutyNote: member.assignedDutyNote || '',
      method,
    };

    ctx.state.attendanceRecords.unshift(record);
    member.shiftStatus = 'on_duty';

    let assignedTablesCount = 0;
    if (member.assignedTableFrom && member.assignedTableTo) {
      const from = Math.min(member.assignedTableFrom, member.assignedTableTo);
      const to = Math.max(member.assignedTableFrom, member.assignedTableTo);
      for (const t of ctx.state.tables) {
        if (t.number >= from && t.number <= to) {
          t.assignedWaiterId = member.id;
          assignedTablesCount += 1;
        }
      }
    } else if (member.assignedDutyZone && member.role === 'waiter') {
      for (const t of ctx.state.tables) {
        if (t.zone.toLowerCase() === member.assignedDutyZone.toLowerCase()) {
          t.assignedWaiterId = member.id;
          assignedTablesCount += 1;
        }
      }
    }

    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, action: 'in', staff: pub, record, assignedTablesCount };
  };

  const markStaffLeave = (
    staffId: string,
    date?: string,
    reason?: string
  ): { ok: true; record: AttendanceRecord } | { ok: false; error: string } => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: 'Staff member not found.' };
    const targetDate = (date || getLocalDateKey()).slice(0, 10);
    const todayKey = getLocalDateKey();
    ctx.state.attendanceRecords = ctx.state.attendanceRecords.filter(
      (r) => !(r.staffId === member.id && r.date === targetDate)
    );
    const record: AttendanceRecord = {
      id: `att-leave-${member.id}-${Date.now().toString(36)}`,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      date: targetDate,
      status: 'leave' as AttendanceStatus,
      checkInAt: null,
      checkOutAt: null,
      workedMinutes: 0,
      scheduledIn: member.dutyInTime || '09:00',
      scheduledOut: member.dutyOutTime || '18:00',
      leaveReason: String(reason || 'Casual / Scheduled Leave').trim().slice(0, 120),
      method: 'manual',
    };
    ctx.state.attendanceRecords.unshift(record);
    if (targetDate === todayKey) member.shiftStatus = 'off_duty';
    ctx.schedulePersist();
    return { ok: true, record };
  };

  const updateRolePermission = (role: RoleId, permission: Permission, enabled: boolean): boolean => {
    if (role === 'owner' && permission === 'rbac:manage' && !enabled) return false;
    if (role !== 'owner' && permission === 'rbac:manage' && enabled) return false;
    const current = new Set(ctx.state.rolePermissions[role] || []);
    if (enabled) current.add(permission);
    else current.delete(permission);
    ctx.state.rolePermissions[role] = Array.from(current);
    ctx.schedulePersist();
    return true;
  };

  return {
    getPublicState,
    getGuestSafeState,
    getScopedStateForStaff,
    hasPermission,
    verifyOwnerPasscode,
    claimPrimaryOwnerPasscode,
    authenticateStaff,
    setStaffPin,
    toggleRequirePin,
    toggleStrictDeviceLock,
    createDevicePairingTicket,
    redeemPairingCode,
    requestDeviceApproval,
    approveDevice,
    revokeDevice,
    inspectDeviceCookie,
    authenticateByDeviceCookie,
    verifyBoundDeviceHardware,
    isDeviceRevoked,
    awardWaiterBonus,
    updatePayrollRules,
    recordSalaryTransaction,
    createStaffMember,
    updateStaffMember,
    clockInOutByCodeOrId,
    markStaffLeave,
    updateRolePermission,
  };
}
