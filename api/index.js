// server/app.ts
import express from "express";

// server/store/authStaffService.ts
import crypto2 from "crypto";

// src/types/restaurant.ts
var DEFAULT_PAYROLL_RULES = {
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
  maxTotalDeductionPct: 40
};

// server/store/crypto.ts
import crypto from "crypto";
var IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION);
var DEFAULT_SERVER_SECRET = sha256Hex(
  `howweb-labs-secret:${process.env.VERCEL_PROJECT_ID || process.env.VERCEL_PROJECT_PRODUCTION_URL || "howweb-labs-restaurant-os-default-secret"}`
);
var SESSION_SECRET = process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16 ? process.env.SESSION_SECRET : IS_VERCEL ? DEFAULT_SERVER_SECRET : crypto.randomBytes(32).toString("hex");
function sha256Hex(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}
function hashPin(pin, existingSalt) {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, 64).toString("hex");
  return { hash: derived, salt };
}
function verifyPinHash(pin, hash, salt) {
  const derived = crypto.scryptSync(pin, salt, 64);
  const stored = Buffer.from(hash, "hex");
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}
function signStaffToken(staffId, deviceId) {
  const issuedAt = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ staffId, deviceId: deviceId || null, issuedAt })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifyStaffToken(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.staffId === "string") {
      return {
        staffId: parsed.staffId,
        deviceId: typeof parsed.deviceId === "string" ? parsed.deviceId : null,
        issuedAt: Number(parsed.issuedAt || 0)
      };
    }
    return null;
  } catch {
    return null;
  }
}
function signDeviceCookieToken(deviceId, secret) {
  const payload = Buffer.from(JSON.stringify({ deviceId, secret })).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifyDeviceCookieToken(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.deviceId === "string" && typeof parsed.secret === "string") {
      return { deviceId: parsed.deviceId, secret: parsed.secret };
    }
    return null;
  } catch {
    return null;
  }
}
function generateTablePin() {
  return String(crypto.randomInt(1e3, 1e4));
}
function signGuestToken(tableId, sessionId, accessNonce) {
  const issuedAt = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ tableId, sessionId, accessNonce, issuedAt })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifyGuestToken(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.tableId === "string" && typeof parsed.sessionId === "string" && typeof parsed.accessNonce === "string") {
      return {
        tableId: parsed.tableId,
        sessionId: parsed.sessionId,
        accessNonce: parsed.accessNonce,
        issuedAt: Number(parsed.issuedAt || 0)
      };
    }
    return null;
  } catch {
    return null;
  }
}
function sanitizePhotoUrl(raw) {
  if (raw === void 0) return void 0;
  if (raw === null || raw === "") return null;
  if (typeof raw !== "string") return void 0;
  const trimmed = raw.trim();
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) && trimmed.length <= 18e5) {
    return trimmed;
  }
  if (trimmed.startsWith("/src/") || trimmed.startsWith("/assets/")) {
    return trimmed;
  }
  return void 0;
}

// server/store/authStaffService.ts
function resolveStaffIdentifier(ctx, raw) {
  const trimmed = raw.trim();
  if (!trimmed) return void 0;
  let extracted = trimmed;
  try {
    if (trimmed.includes("waiterId=")) {
      const u = new URL(trimmed.startsWith("http") ? trimmed : `https://x.local/${trimmed}`);
      const p = u.searchParams.get("waiterId");
      if (p) extracted = p.trim();
    }
  } catch {
  }
  const lower = extracted.toLowerCase();
  return ctx.state.staff.find(
    (s) => s.id.toLowerCase() === lower || (s.employeeCode || "").toLowerCase() === lower
  );
}
function getLocalDateKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}
function generateEmployeeCode(ctx, role) {
  const prefixMap = {
    owner: "OWN",
    manager: "MGR",
    waiter: "WTR",
    chef: "CHF",
    cashier: "CSH"
  };
  const prefix = `SG-${prefixMap[role] || "STF"}-`;
  const existing = new Set(ctx.state.staff.map((s) => s.employeeCode || ""));
  let seq = 101;
  while (existing.has(`${prefix}${seq}`) && seq < 9999) {
    seq += 1;
  }
  return `${prefix}${seq}`;
}
function createAuthStaffService(ctx) {
  const getPublicState = () => {
    const now = Date.now();
    const activeTickets = (ctx.state.devicePairingTickets || []).filter((t) => t.expiresAt > now).map(({ codeHash: _ch, ...pub }) => pub);
    const devices = (ctx.state.authorizedDevices || []).map(
      ({ deviceSecretHash: _dh, hardwareSignatureHash: _hsh, ...pub }) => ({
        ...pub,
        hardwareBound: Boolean(_hsh)
      })
    );
    return {
      settings: {
        ...ctx.state.settings,
        adminPasscodeConfigured: ctx.isAdminPasscodeConfigured()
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
      serverTime: now
    };
  };
  const getGuestSafeState = () => ({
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
      activeBranchId: ctx.state.settings.activeBranchId || "br-main"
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
        guestCheckInRequest: guestCheckInRequest ? {
          guestCount: guestCheckInRequest.guestCount,
          requestedAt: guestCheckInRequest.requestedAt,
          status: guestCheckInRequest.status
        } : null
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
    serverTime: Date.now()
  });
  const getScopedStateForStaff = (staffId) => {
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
      devicePairingTickets: []
    };
  };
  const hasPermission = (staffId, permission) => {
    const member = ctx.getStaffById(staffId);
    if (!member) return false;
    if (permission === "rbac:manage" && !ctx.isPrimaryOwner(staffId)) return false;
    const perms = ctx.state.rolePermissions[member.role] || [];
    return perms.includes(permission);
  };
  const verifyOwnerPasscode = (passcode) => {
    const envCode = process.env.ADMIN_PASSCODE?.trim();
    if (envCode && envCode.length > 0) {
      const a = crypto2.createHash("sha256").update(passcode).digest();
      const b = crypto2.createHash("sha256").update(envCode).digest();
      return crypto2.timingSafeEqual(a, b);
    }
    const owner = ctx.getStaffById("st-owner");
    if (!owner || !owner.hasPin || !owner.pinHash || !owner.pinSalt) return false;
    return verifyPinHash(passcode, owner.pinHash, owner.pinSalt);
  };
  const claimPrimaryOwnerPasscode = (passcode) => {
    if (ctx.isAdminPasscodeConfigured()) {
      return { ok: false, error: "Primary Owner Master Passcode is already claimed." };
    }
    const clean = passcode.trim();
    if (clean.length < 4 || clean.length > 32) {
      return { ok: false, error: "Master Passcode must be 4 to 32 characters long." };
    }
    const owner = ctx.getStaffById("st-owner");
    if (!owner) return { ok: false, error: "Primary Owner profile not found." };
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
  const authenticateStaff = (staffId, pin) => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: "Staff member not found." };
    if (member.id === "st-owner" || member.role === "owner") {
      if (!ctx.isAdminPasscodeConfigured()) {
        return { ok: false, error: "Primary Owner passcode is not configured yet." };
      }
      if (!pin || !verifyOwnerPasscode(pin)) {
        return { ok: false, error: "Invalid Primary Owner Master Passcode." };
      }
    } else if (member.hasPin && member.pinHash && member.pinSalt) {
      if (!pin || !verifyPinHash(pin, member.pinHash, member.pinSalt)) {
        return { ok: false, error: "Invalid staff PIN." };
      }
    }
    const token = signStaffToken(member.id);
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, token, staff: pub };
  };
  const setStaffPin = (staffId, pin) => {
    const member = ctx.getStaffById(staffId);
    if (!member) return false;
    if (member.id === "st-owner" && !pin.trim() && !process.env.ADMIN_PASSCODE?.trim()) {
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
  const toggleRequirePin = (requirePin) => {
    ctx.state.settings.requirePinForSwitch = requirePin;
    ctx.schedulePersist();
  };
  const toggleStrictDeviceLock = (strict) => {
    ctx.state.settings.strictDeviceLock = strict;
    ctx.schedulePersist();
  };
  const toPublicDevice = (device) => {
    const { deviceSecretHash: _dh, hardwareSignatureHash: _hsh, ...pub } = device;
    return {
      ...pub,
      hardwareBound: Boolean(_hsh)
    };
  };
  const supersedeExistingStaffDevices = (staffId, newDeviceId, now) => {
    const replacedIds = [];
    for (const dev of ctx.state.authorizedDevices || []) {
      if (dev.staffId === staffId && dev.id !== newDeviceId && dev.status !== "revoked") {
        dev.status = "revoked";
        dev.replacedAt = now;
        dev.replacedByDeviceId = newDeviceId;
        dev.deviceSecretHash = sha256Hex(`REPLACED:${crypto2.randomUUID()}`);
        replacedIds.push(dev.id);
      }
    }
    return replacedIds;
  };
  const createDevicePairingTicket = (staffId, deviceName, replaceExisting = false) => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: "Staff member not found." };
    if (member.role === "owner") {
      return { ok: false, error: "Owner logs in directly with Master Passcode, not worker pairing." };
    }
    const now = Date.now();
    ctx.state.devicePairingTickets = (ctx.state.devicePairingTickets || []).filter(
      (t) => t.expiresAt > now && t.staffId !== member.id
    );
    const hasExistingApproved = (ctx.state.authorizedDevices || []).some(
      (d) => d.staffId === member.id && d.status === "approved"
    );
    const rawCode = `SG-${crypto2.randomBytes(3).toString("hex").toUpperCase()}`;
    const ticket = {
      id: `pair-${crypto2.randomUUID().slice(0, 8)}`,
      code: rawCode,
      codeHash: sha256Hex(rawCode),
      staffId: member.id,
      staffName: member.name,
      role: member.role,
      deviceName: String(deviceName || `${member.name} Mobile`).trim().slice(0, 60),
      replaceExisting: Boolean(replaceExisting || hasExistingApproved),
      createdAt: now,
      expiresAt: now + 30 * 60 * 1e3
    };
    ctx.state.devicePairingTickets.unshift(ticket);
    ctx.schedulePersist();
    const { codeHash: _ch, ...pubTicket } = ticket;
    return { ok: true, ticket: pubTicket };
  };
  const redeemPairingCode = (code, deviceName, userAgentShort, hardwareId, hardwareLabel) => {
    const normalized = String(code || "").trim().toUpperCase();
    if (!normalized) return { ok: false, error: "Pairing code is required." };
    const cleanHwId = String(hardwareId || "").trim();
    if (ctx.state.settings.strictDeviceLock !== false && cleanHwId.length < 12) {
      return {
        ok: false,
        error: "Hardware signature unavailable in this browser. Refresh and try again."
      };
    }
    const now = Date.now();
    ctx.state.devicePairingTickets = (ctx.state.devicePairingTickets || []).filter(
      (t) => t.expiresAt > now
    );
    const codeHash = sha256Hex(normalized);
    const idx = ctx.state.devicePairingTickets.findIndex((t) => t.codeHash === codeHash);
    if (idx === -1) {
      return { ok: false, error: "Invalid or expired pairing code. Ask Owner for a fresh code." };
    }
    const ticket = ctx.state.devicePairingTickets[idx];
    ctx.state.devicePairingTickets.splice(idx, 1);
    const member = ctx.getStaffById(ticket.staffId);
    if (!member) return { ok: false, error: "Assigned staff member no longer exists." };
    const deviceSecret = crypto2.randomBytes(24).toString("hex");
    const deviceId = `dev-${crypto2.randomUUID().slice(0, 8)}`;
    const hwHash = cleanHwId ? sha256Hex(cleanHwId) : null;
    const hwLabelClean = hardwareLabel ? String(hardwareLabel).trim().slice(0, 60) : null;
    const device = {
      id: deviceId,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      role: member.role,
      deviceName: String(deviceName || ticket.deviceName || `${member.name} Mobile`).trim().slice(0, 60),
      userAgentShort: String(userAgentShort || "").slice(0, 80),
      hardwareBound: Boolean(hwHash),
      hardwareLabel: hwLabelClean,
      hardwareSignatureHash: hwHash,
      replacedAt: null,
      replacedByDeviceId: null,
      status: "approved",
      requestedAt: now,
      approvedAt: now,
      approvedByStaffName: ticket.replaceExisting ? "Owner Mobile Transfer (Data Preserved)" : "Owner Hardware Pairing",
      lastSeenAt: now,
      deviceSecretHash: sha256Hex(deviceSecret)
    };
    if (!Array.isArray(ctx.state.authorizedDevices)) ctx.state.authorizedDevices = [];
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
      replacedDeviceIds
    };
  };
  const requestDeviceApproval = (identifierOrStaffId, deviceName, userAgentShort, hardwareId, hardwareLabel) => {
    const member = resolveStaffIdentifier(ctx, identifierOrStaffId);
    if (!member) {
      return { ok: false, error: `Staff Card ID or profile "${identifierOrStaffId}" not found.` };
    }
    if (member.role === "owner") {
      return { ok: false, error: "Owner must sign in using the Owner Master Passcode." };
    }
    const cleanHwId = String(hardwareId || "").trim();
    const now = Date.now();
    const deviceSecret = crypto2.randomBytes(24).toString("hex");
    const deviceId = `dev-${crypto2.randomUUID().slice(0, 8)}`;
    const hwHash = cleanHwId.length >= 12 ? sha256Hex(cleanHwId) : null;
    const device = {
      id: deviceId,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      role: member.role,
      deviceName: String(deviceName || `${member.name} Phone`).trim().slice(0, 60),
      userAgentShort: String(userAgentShort || "").slice(0, 80),
      hardwareBound: Boolean(hwHash),
      hardwareLabel: hardwareLabel ? String(hardwareLabel).trim().slice(0, 60) : null,
      hardwareSignatureHash: hwHash,
      replacedAt: null,
      replacedByDeviceId: null,
      status: "pending",
      requestedAt: now,
      approvedAt: null,
      approvedByStaffName: null,
      lastSeenAt: now,
      deviceSecretHash: sha256Hex(deviceSecret)
    };
    if (!Array.isArray(ctx.state.authorizedDevices)) ctx.state.authorizedDevices = [];
    ctx.state.authorizedDevices.unshift(device);
    ctx.schedulePersist();
    const cookieToken = signDeviceCookieToken(deviceId, deviceSecret);
    return { ok: true, device: toPublicDevice(device), cookieToken };
  };
  const approveDevice = (deviceId, actorName = "Owner") => {
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    if (!device) return { ok: false, error: "Device request not found." };
    const now = Date.now();
    device.status = "approved";
    device.approvedAt = now;
    device.approvedByStaffName = actorName;
    device.replacedAt = null;
    device.replacedByDeviceId = null;
    const replacedDeviceIds = supersedeExistingStaffDevices(device.staffId, device.id, now);
    ctx.schedulePersist();
    return { ok: true, device: toPublicDevice(device), replacedDeviceIds };
  };
  const revokeDevice = (deviceId) => {
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    if (!device) return { ok: false, error: "Device not found." };
    device.status = "revoked";
    device.deviceSecretHash = sha256Hex(`REVOKED:${crypto2.randomUUID()}`);
    ctx.schedulePersist();
    return { ok: true, device: toPublicDevice(device) };
  };
  const inspectDeviceCookie = (cookieToken, hardwareId) => {
    if (!cookieToken) {
      return {
        status: "none",
        device: null,
        staffHasPin: false,
        hardwareMismatch: false
      };
    }
    const parsed = verifyDeviceCookieToken(cookieToken);
    if (!parsed) {
      return {
        status: "none",
        device: null,
        staffHasPin: false,
        hardwareMismatch: false
      };
    }
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === parsed.deviceId);
    if (!device || device.deviceSecretHash !== sha256Hex(parsed.secret)) {
      return {
        status: "none",
        device: null,
        staffHasPin: false,
        hardwareMismatch: false
      };
    }
    const member = ctx.getStaffById(device.staffId);
    if (!member) {
      return {
        status: "revoked",
        device: null,
        staffHasPin: false,
        hardwareMismatch: false
      };
    }
    const cleanHwId = String(hardwareId || "").trim();
    if (device.hardwareSignatureHash && cleanHwId) {
      if (sha256Hex(cleanHwId) !== device.hardwareSignatureHash) {
        return {
          status: "revoked",
          device: toPublicDevice(device),
          staffHasPin: Boolean(member.hasPin && member.pinHash),
          hardwareMismatch: true
        };
      }
    }
    return {
      status: device.status,
      device: toPublicDevice(device),
      staffHasPin: Boolean(member.hasPin && member.pinHash),
      hardwareMismatch: false
    };
  };
  const authenticateByDeviceCookie = (cookieToken, pin, hardwareId, hardwareLabel) => {
    const inspected = inspectDeviceCookie(cookieToken, hardwareId);
    if (inspected.status === "none" || !inspected.device) {
      return { ok: false, status: "none", error: "This mobile is not registered as a staff device." };
    }
    if (inspected.hardwareMismatch) {
      return {
        ok: false,
        status: "revoked",
        error: "Hardware Lock Mismatch: Yeh mobile is staff account par registered nahi hai.",
        device: inspected.device
      };
    }
    if (inspected.status === "pending") {
      return {
        ok: false,
        status: "pending",
        error: "Waiting for Primary Owner approval on this mobile.",
        device: inspected.device
      };
    }
    if (inspected.status === "revoked") {
      return {
        ok: false,
        status: "revoked",
        error: inspected.device.replacedAt ? "This old mobile was replaced by a new registered phone." : "This mobile device access was revoked by the Primary Owner.",
        device: inspected.device
      };
    }
    const member = ctx.getStaffById(inspected.device.staffId);
    if (!member) return { ok: false, status: "revoked", error: "Staff profile no longer exists." };
    const cleanHwId = String(hardwareId || "").trim();
    const internalDev = (ctx.state.authorizedDevices || []).find((d) => d.id === inspected.device.id);
    if (internalDev?.hardwareSignatureHash && cleanHwId.length >= 12) {
      if (sha256Hex(cleanHwId) !== internalDev.hardwareSignatureHash) {
        return {
          ok: false,
          status: "revoked",
          error: "Hardware Lock Mismatch: Sirf original paired phone hi open ho sakta hai.",
          device: inspected.device
        };
      }
    }
    if (member.hasPin && member.pinHash && member.pinSalt) {
      if (!pin) {
        return {
          ok: false,
          status: "pin_required",
          error: "Enter your personal Staff PIN to unlock this approved mobile.",
          device: inspected.device
        };
      }
      if (!verifyPinHash(pin, member.pinHash, member.pinSalt)) {
        return {
          ok: false,
          status: "invalid_pin",
          error: "Incorrect Staff PIN.",
          device: inspected.device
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
      device: internalDev ? toPublicDevice(internalDev) : inspected.device
    };
  };
  const verifyBoundDeviceHardware = (deviceId, staffId, hardwareId) => {
    if (!deviceId) {
      return {
        ok: false,
        error: "Hardware Lock Active: Sirf aap ke paired mobile phone se hi Hazri/Chutti lag sakti hai."
      };
    }
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    if (!device || device.status !== "approved") {
      return {
        ok: false,
        error: "Yeh mobile phone block ya tabdeel kar diya gaya hai. Owner se naya QR lein."
      };
    }
    if (device.staffId !== staffId) {
      return {
        ok: false,
        error: "Security Alert: Yeh mobile kisi doosre staff member ke naam registered hai."
      };
    }
    const cleanHwId = String(hardwareId || "").trim();
    if (device.hardwareSignatureHash) {
      if (!cleanHwId || sha256Hex(cleanHwId) !== device.hardwareSignatureHash) {
        return {
          ok: false,
          error: "Hardware Lock Mismatch: Doosre mobile ya browser se Hazri nahi lag sakti."
        };
      }
    }
    device.lastSeenAt = Date.now();
    return { ok: true, device: toPublicDevice(device) };
  };
  const isDeviceRevoked = (deviceId) => {
    if (!deviceId) return false;
    const device = (ctx.state.authorizedDevices || []).find((d) => d.id === deviceId);
    return !device || device.status !== "approved";
  };
  const awardWaiterBonus = (staffId, amount, note = "Performance Bonus / Reward", actorName = "Admin") => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: "Staff member not found." };
    const safeAmount = Math.max(50, Math.min(2e5, Math.round(Number(amount) || 500)));
    member.rewardsGiven = (member.rewardsGiven || 0) + 1;
    member.bonusTotal = (member.bonusTotal || 0) + safeAmount;
    member.tipsEarned = (member.tipsEarned || 0) + safeAmount;
    if (!Array.isArray(ctx.state.salaryTransactions)) ctx.state.salaryTransactions = [];
    ctx.state.salaryTransactions.unshift({
      id: `sal-tx-${crypto2.randomUUID().slice(0, 6)}`,
      staffId: member.id,
      staffName: member.name,
      type: "reward",
      amount: safeAmount,
      note: String(note || "Performance Bonus / Reward").slice(0, 140),
      actorName,
      createdAt: Date.now()
    });
    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, staff: pub };
  };
  const updatePayrollRules = (patch) => {
    const cur = ctx.state.settings.payrollRules || { ...DEFAULT_PAYROLL_RULES };
    const clampPct = (v, def, min = 0, max = 100) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : def;
    };
    const updated = {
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
      maxTotalDeductionPct: clampPct(patch.maxTotalDeductionPct, cur.maxTotalDeductionPct, 5, 80)
    };
    ctx.state.settings.payrollRules = updated;
    ctx.schedulePersist();
    return updated;
  };
  const recordSalaryTransaction = (staffId, input) => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: "Staff member not found." };
    const safeAmount = Math.max(0, Math.min(2e6, Math.round(Number(input.amount) || 0)));
    if (safeAmount <= 0 && input.type !== "salary_update") {
      return { ok: false, error: "Amount must be greater than 0." };
    }
    if (input.type === "advance") member.advanceTaken = (member.advanceTaken || 0) + safeAmount;
    else if (input.type === "advance_repay") member.advanceTaken = Math.max(0, (member.advanceTaken || 0) - safeAmount);
    else if (input.type === "deduction") member.extraDeduction = (member.extraDeduction || 0) + safeAmount;
    else if (input.type === "reward") {
      member.rewardsGiven = (member.rewardsGiven || 0) + 1;
      member.bonusTotal = (member.bonusTotal || 0) + safeAmount;
    } else if (input.type === "salary_update") {
      member.baseSalary = Math.max(5e3, safeAmount);
    }
    if (!Array.isArray(ctx.state.salaryTransactions)) ctx.state.salaryTransactions = [];
    const tx = {
      id: `sal-tx-${crypto2.randomUUID().slice(0, 6)}`,
      staffId: member.id,
      staffName: member.name,
      type: input.type,
      amount: safeAmount,
      note: String(input.note || "").trim().slice(0, 140) || input.type.replace("_", " "),
      actorName: String(input.actorName || "Admin").slice(0, 60),
      createdAt: Date.now()
    };
    ctx.state.salaryTransactions.unshift(tx);
    if (ctx.state.salaryTransactions.length > 200) {
      ctx.state.salaryTransactions = ctx.state.salaryTransactions.slice(0, 200);
    }
    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, staff: pub, transaction: tx };
  };
  const createStaffMember = (input) => {
    const id = `st-${crypto2.randomUUID().slice(0, 6)}`;
    let hasPin = false;
    let pinHash = null;
    let pinSalt = null;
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
    const defaultSalaryMap = {
      owner: 15e4,
      manager: 75e3,
      chef: 65e3,
      cashier: 45e3,
      waiter: 35e3
    };
    const member = {
      id,
      employeeCode: assignedCode,
      name: input.name.trim(),
      fatherName: String(input.fatherName || "").trim().slice(0, 80),
      gender: input.gender === "female" ? "female" : "male",
      role: input.role,
      email: input.email.trim(),
      phone: String(input.phone || "").trim().slice(0, 32),
      address: String(input.address || "").trim().slice(0, 220),
      emergencyContactName: String(input.emergencyContactName || "").trim().slice(0, 80),
      emergencyPhone: String(input.emergencyPhone || "").trim().slice(0, 32),
      cnic: String(input.cnic || "").trim().slice(0, 24),
      bloodGroup: String(input.bloodGroup || "").trim().slice(0, 8),
      joiningDate: String(input.joiningDate || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)).slice(0, 20),
      photoUrl: cleanPhoto ?? null,
      dutyInTime: String(input.dutyInTime || "09:00").slice(0, 10),
      dutyOutTime: String(input.dutyOutTime || "18:00").slice(0, 10),
      weeklyOffDay: String(input.weeklyOffDay || "Sunday").slice(0, 20),
      assignedDutyZone: String(input.assignedDutyZone || "Main Hall").slice(0, 60),
      assignedTableFrom: typeof input.assignedTableFrom === "number" && input.assignedTableFrom > 0 ? input.assignedTableFrom : null,
      assignedTableTo: typeof input.assignedTableTo === "number" && input.assignedTableTo > 0 ? input.assignedTableTo : null,
      assignedDutyNote: String(input.assignedDutyNote || "").trim().slice(0, 140),
      hasPin,
      pinHash,
      pinSalt,
      shiftStatus: input.role === "waiter" ? "off_duty" : "on_duty",
      ordersHandled: 0,
      avgResponseSec: 18,
      tipsEarned: 0,
      reviewsCount: 0,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: typeof input.baseSalary === "number" && input.baseSalary > 0 ? Math.round(input.baseSalary) : defaultSalaryMap[input.role] || 35e3,
      advanceTaken: typeof input.advanceTaken === "number" && input.advanceTaken >= 0 ? Math.round(input.advanceTaken) : 0,
      extraDeduction: typeof input.extraDeduction === "number" && input.extraDeduction >= 0 ? Math.round(input.extraDeduction) : 0
    };
    ctx.state.staff.push(member);
    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return pub;
  };
  const updateStaffMember = (staffId, patch) => {
    const member = ctx.getStaffById(staffId);
    if (!member) return false;
    if (patch.role) member.role = patch.role;
    if (patch.shiftStatus) member.shiftStatus = patch.shiftStatus;
    if (typeof patch.name === "string" && patch.name.trim()) member.name = patch.name.trim().slice(0, 80);
    if (typeof patch.email === "string" && patch.email.trim()) member.email = patch.email.trim().slice(0, 120);
    if (typeof patch.employeeCode === "string" && patch.employeeCode.trim()) {
      const code = patch.employeeCode.trim().toUpperCase().slice(0, 24);
      const conflict = ctx.state.staff.some((s) => s.id !== staffId && s.employeeCode === code);
      if (!conflict) member.employeeCode = code;
    }
    if (patch.fatherName !== void 0) member.fatherName = String(patch.fatherName).trim().slice(0, 80);
    if (patch.gender === "male" || patch.gender === "female") member.gender = patch.gender;
    if (patch.phone !== void 0) member.phone = String(patch.phone).trim().slice(0, 32);
    if (patch.address !== void 0) member.address = String(patch.address).trim().slice(0, 220);
    if (patch.emergencyContactName !== void 0) {
      member.emergencyContactName = String(patch.emergencyContactName).trim().slice(0, 80);
    }
    if (patch.emergencyPhone !== void 0) {
      member.emergencyPhone = String(patch.emergencyPhone).trim().slice(0, 32);
    }
    if (patch.cnic !== void 0) member.cnic = String(patch.cnic).trim().slice(0, 24);
    if (patch.bloodGroup !== void 0) member.bloodGroup = String(patch.bloodGroup).trim().slice(0, 8);
    if (patch.joiningDate !== void 0) member.joiningDate = String(patch.joiningDate).trim().slice(0, 20);
    if (patch.photoUrl !== void 0) {
      const cleanPhoto = sanitizePhotoUrl(patch.photoUrl);
      if (cleanPhoto !== void 0) member.photoUrl = cleanPhoto;
    }
    if (typeof patch.dutyInTime === "string" && patch.dutyInTime.trim()) member.dutyInTime = patch.dutyInTime.trim().slice(0, 10);
    if (typeof patch.dutyOutTime === "string" && patch.dutyOutTime.trim()) member.dutyOutTime = patch.dutyOutTime.trim().slice(0, 10);
    if (patch.weeklyOffDay !== void 0) member.weeklyOffDay = String(patch.weeklyOffDay).trim().slice(0, 20);
    if (patch.assignedDutyZone !== void 0) member.assignedDutyZone = String(patch.assignedDutyZone).trim().slice(0, 60);
    if (patch.assignedTableFrom !== void 0) {
      member.assignedTableFrom = patch.assignedTableFrom && Number(patch.assignedTableFrom) > 0 ? Number(patch.assignedTableFrom) : null;
    }
    if (patch.assignedTableTo !== void 0) {
      member.assignedTableTo = patch.assignedTableTo && Number(patch.assignedTableTo) > 0 ? Number(patch.assignedTableTo) : null;
    }
    if (patch.assignedDutyNote !== void 0) member.assignedDutyNote = String(patch.assignedDutyNote).trim().slice(0, 140);
    if (typeof patch.baseSalary === "number" && Number.isFinite(patch.baseSalary) && patch.baseSalary >= 0) member.baseSalary = Math.round(patch.baseSalary);
    if (typeof patch.advanceTaken === "number" && Number.isFinite(patch.advanceTaken) && patch.advanceTaken >= 0) member.advanceTaken = Math.round(patch.advanceTaken);
    if (typeof patch.extraDeduction === "number" && Number.isFinite(patch.extraDeduction) && patch.extraDeduction >= 0) member.extraDeduction = Math.round(patch.extraDeduction);
    ctx.schedulePersist();
    return true;
  };
  const clockInOutByCodeOrId = (identifier, mode = "toggle", method = "qr_scan") => {
    const member = resolveStaffIdentifier(ctx, identifier);
    if (!member) return { ok: false, error: `Staff ID or Card "${identifier}" not found.` };
    const now = Date.now();
    const todayKey = getLocalDateKey(now);
    const openRecord = ctx.state.attendanceRecords.find(
      (r) => r.staffId === member.id && r.date === todayKey && r.checkInAt !== null && r.checkOutAt === null
    );
    const shouldClockOut = mode === "out" || mode === "toggle" && Boolean(openRecord);
    if (shouldClockOut) {
      if (!openRecord) return { ok: false, error: `${member.name} is not currently checked in today.` };
      openRecord.checkOutAt = now;
      openRecord.workedMinutes = Math.max(1, Math.round((now - (openRecord.checkInAt || now)) / 6e4));
      openRecord.method = method;
      member.shiftStatus = "off_duty";
      ctx.schedulePersist();
      const { pinHash: _h2, pinSalt: _s2, ...pub2 } = member;
      return { ok: true, action: "out", staff: pub2, record: openRecord, assignedTablesCount: 0 };
    }
    if (openRecord) {
      member.shiftStatus = "on_duty";
      const { pinHash: _h2, pinSalt: _s2, ...pub2 } = member;
      return { ok: true, action: "in", staff: pub2, record: openRecord, assignedTablesCount: 0 };
    }
    const schedIn = member.dutyInTime || "09:00";
    const [inH, inM] = schedIn.split(":").map((n) => Number(n) || 0);
    const schedToday = new Date(now);
    schedToday.setHours(inH, inM, 0, 0);
    const isLate = now - schedToday.getTime() > 20 * 60 * 1e3;
    ctx.state.attendanceRecords = ctx.state.attendanceRecords.filter(
      (r) => !(r.staffId === member.id && r.date === todayKey && r.status === "leave")
    );
    const record = {
      id: `att-${member.id}-${now.toString(36)}`,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      date: todayKey,
      status: isLate ? "late" : "present",
      checkInAt: now,
      checkOutAt: null,
      workedMinutes: 0,
      scheduledIn: schedIn,
      scheduledOut: member.dutyOutTime || "18:00",
      dutyNote: member.assignedDutyNote || "",
      method
    };
    ctx.state.attendanceRecords.unshift(record);
    member.shiftStatus = "on_duty";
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
    } else if (member.assignedDutyZone && member.role === "waiter") {
      for (const t of ctx.state.tables) {
        if (t.zone.toLowerCase() === member.assignedDutyZone.toLowerCase()) {
          t.assignedWaiterId = member.id;
          assignedTablesCount += 1;
        }
      }
    }
    ctx.schedulePersist();
    const { pinHash: _h, pinSalt: _s, ...pub } = member;
    return { ok: true, action: "in", staff: pub, record, assignedTablesCount };
  };
  const markStaffLeave = (staffId, date, reason) => {
    const member = ctx.getStaffById(staffId);
    if (!member) return { ok: false, error: "Staff member not found." };
    const targetDate = (date || getLocalDateKey()).slice(0, 10);
    const todayKey = getLocalDateKey();
    ctx.state.attendanceRecords = ctx.state.attendanceRecords.filter(
      (r) => !(r.staffId === member.id && r.date === targetDate)
    );
    const record = {
      id: `att-leave-${member.id}-${Date.now().toString(36)}`,
      staffId: member.id,
      staffName: member.name,
      employeeCode: member.employeeCode || member.id.toUpperCase(),
      date: targetDate,
      status: "leave",
      checkInAt: null,
      checkOutAt: null,
      workedMinutes: 0,
      scheduledIn: member.dutyInTime || "09:00",
      scheduledOut: member.dutyOutTime || "18:00",
      leaveReason: String(reason || "Casual / Scheduled Leave").trim().slice(0, 120),
      method: "manual"
    };
    ctx.state.attendanceRecords.unshift(record);
    if (targetDate === todayKey) member.shiftStatus = "off_duty";
    ctx.schedulePersist();
    return { ok: true, record };
  };
  const updateRolePermission = (role, permission, enabled) => {
    if (role === "owner" && permission === "rbac:manage" && !enabled) return false;
    if (role !== "owner" && permission === "rbac:manage" && enabled) return false;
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
    updateRolePermission
  };
}

// server/store/financeCrmService.ts
import crypto3 from "crypto";
function checkTicTacToeWinner(board) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  if (board.every((cell) => cell !== null)) return "draw";
  return null;
}
function chooseBotMove(board) {
  const empty = board.map((v, i) => v === null ? i : -1).filter((i) => i !== -1);
  if (empty.length === 0) return -1;
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = "O";
    if (checkTicTacToeWinner(copy) === "O") return idx;
  }
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = "X";
    if (checkTicTacToeWinner(copy) === "X") return idx;
  }
  if (board[4] === null) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}
function createFinanceCrmService(ctx) {
  const applyCustomerPurchaseAndLoyalty = (input) => {
    const cleanPhone = String(input.customerPhone || "").trim();
    if (!cleanPhone) return { loyaltyDiscount: 0 };
    if (!Array.isArray(ctx.state.customers)) ctx.state.customers = [];
    const norm = cleanPhone.replace(/[^0-9]/g, "");
    let cust = ctx.state.customers.find(
      (c) => c.phone.replace(/[^0-9]/g, "") === norm && norm.length >= 6
    );
    if (!cust) {
      cust = {
        id: `cust-${crypto3.randomUUID().slice(0, 6)}`,
        name: String(input.customerName || "Guest Customer").trim() || "Guest Customer",
        phone: cleanPhone,
        address: input.deliveryAddress?.trim() || void 0,
        visitCount: 0,
        totalSpent: 0,
        loyaltyPoints: 0,
        createdAt: Date.now()
      };
      ctx.state.customers.unshift(cust);
    } else {
      if (input.customerName?.trim()) cust.name = input.customerName.trim();
      if (input.deliveryAddress?.trim()) cust.address = input.deliveryAddress.trim();
    }
    const reqRedeem = Math.max(0, Math.floor(Number(input.redeemPoints || 0)));
    const maxAllowed = Math.min(cust.loyaltyPoints, Math.floor(input.netBeforeTax * 0.5));
    const loyaltyDiscount = Math.min(reqRedeem, maxAllowed);
    if (loyaltyDiscount > 0) cust.loyaltyPoints = Math.max(0, cust.loyaltyPoints - loyaltyDiscount);
    const earnedPoints = Math.max(
      5,
      Math.floor(Math.max(0, input.netBeforeTax - loyaltyDiscount) / 100) * 5
    );
    cust.loyaltyPoints += earnedPoints;
    cust.visitCount += 1;
    cust.totalSpent += Math.max(0, input.netBeforeTax - loyaltyDiscount);
    cust.lastVisitAt = Date.now();
    return { loyaltyDiscount, customer: cust };
  };
  const payTableBill = (input) => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: "Table not found." };
    const activeOrders = ctx.state.orders.filter(
      (o) => o.tableId === table.id && o.sessionId === table.currentSessionId && o.status !== "rejected"
    );
    if (activeOrders.length === 0) {
      return { ok: false, error: "No active orders on this table to settle." };
    }
    const items = [];
    let subtotal = 0;
    let discountTotal = 0;
    for (const order of activeOrders) {
      subtotal += order.subtotal;
      discountTotal += order.discountTotal;
      for (const item of order.items) {
        items.push({ name: item.name, size: item.size, qty: item.qty, lineTotal: item.lineTotal });
      }
      order.status = "served";
      order.completedAt = order.completedAt || Date.now();
      order.paidAt = Date.now();
    }
    const netBeforeExtra = Math.max(0, subtotal - discountTotal);
    const extraDisc = input.customDiscountPct ? Math.round(netBeforeExtra * Math.min(50, Math.max(0, input.customDiscountPct)) / 100) : 0;
    const netSubtotal = Math.max(0, netBeforeExtra - extraDisc);
    const { loyaltyDiscount, customer } = applyCustomerPurchaseAndLoyalty({
      customerPhone: input.customerPhone,
      customerName: input.customerName || table.guestGroupLabel,
      netBeforeTax: netSubtotal,
      redeemPoints: input.redeemPoints
    });
    const taxableBase = Math.max(0, netSubtotal - loyaltyDiscount);
    const gstPct = Math.max(0, Math.min(25, Number(ctx.state.settings.gstPct ?? 0)));
    const serviceChargePct = Math.max(0, Math.min(25, Number(ctx.state.settings.serviceChargePct ?? 0)));
    const gstAmount = Math.round(taxableBase * gstPct / 100);
    const serviceChargeAmount = Math.round(taxableBase * serviceChargePct / 100);
    const tipAmount = typeof input.customTip === "number" && input.customTip >= 0 ? Math.round(input.customTip) : Math.round(taxableBase * Math.max(0, input.tipPct) / 100);
    const total = taxableBase + gstAmount + serviceChargeAmount + tipAmount;
    const activeBranch = ctx.getActiveBranch();
    const receiptNo = `#${ctx.state.nextReceiptSeq}`;
    for (const o of activeOrders) o.receiptNumber = receiptNo;
    const payment = {
      id: `pay-${ctx.state.nextReceiptSeq}`,
      receiptNumber: receiptNo,
      tableId: table.id,
      tableLabel: table.label,
      sessionId: table.currentSessionId,
      items,
      subtotal: netSubtotal,
      discountTotal: discountTotal + extraDisc,
      gstPct,
      gstAmount,
      serviceChargePct,
      serviceChargeAmount,
      loyaltyDiscount,
      tipAmount,
      total,
      splitWays: Math.max(1, Math.min(8, Math.floor(input.splitWays || 1))),
      method: input.method,
      paidAt: Date.now(),
      waiterId: table.assignedWaiterId,
      emailSentTo: null,
      orderType: "dine_in",
      customerName: customer?.name || input.customerName || table.guestGroupLabel,
      customerPhone: customer?.phone || input.customerPhone,
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      review: null
    };
    ctx.state.nextReceiptSeq += 1;
    ctx.state.payments.unshift(payment);
    if (table.assignedWaiterId && tipAmount > 0) {
      const waiter = ctx.getStaffById(table.assignedWaiterId);
      if (waiter) waiter.tipsEarned += tipAmount;
    }
    table.rewards.points += Math.max(50, Math.round(netSubtotal / 20));
    table.status = "free";
    table.seatedAt = null;
    table.vacatedAt = Date.now();
    table.guestCount = 0;
    table.guestGroupLabel = "Available";
    table.waiterCall = { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null };
    table.currentSessionId = `sess-${table.id.toLowerCase()}-${Date.now().toString(36)}`;
    table.tablePin = generateTablePin();
    table.guestSessionNonce = crypto3.randomBytes(6).toString("hex");
    table.guestAccessEpoch = (table.guestAccessEpoch || 1) + 1;
    table.guestAccessLocked = false;
    table.guestCheckInRequest = null;
    table.approvedCheckInRequestId = null;
    ctx.schedulePersist();
    return { ok: true, payment };
  };
  const payDirectOrder = (input) => {
    const order = ctx.state.orders.find((o) => o.id === input.orderId);
    if (!order) return { ok: false, error: "Order not found." };
    if (order.paidAt) return { ok: false, error: "This order is already settled." };
    const netBeforeExtra = Math.max(0, order.subtotal - order.discountTotal);
    const extraDisc = input.customDiscountPct ? Math.round(netBeforeExtra * Math.min(50, Math.max(0, input.customDiscountPct)) / 100) : 0;
    const netSubtotal = Math.max(0, netBeforeExtra - extraDisc);
    const { loyaltyDiscount } = applyCustomerPurchaseAndLoyalty({
      customerPhone: order.customerPhone,
      customerName: order.customerName,
      deliveryAddress: order.deliveryAddress,
      netBeforeTax: netSubtotal,
      redeemPoints: input.redeemPoints
    });
    const taxableBase = Math.max(0, netSubtotal - loyaltyDiscount);
    const gstPct = Math.max(0, Math.min(25, Number(ctx.state.settings.gstPct ?? 0)));
    const serviceChargePct = Math.max(0, Math.min(25, Number(ctx.state.settings.serviceChargePct ?? 0)));
    const gstAmount = Math.round(taxableBase * gstPct / 100);
    const serviceChargeAmount = Math.round(taxableBase * serviceChargePct / 100);
    const deliveryFee = order.orderType === "delivery" ? Math.max(0, Number(order.deliveryFee || 0)) : 0;
    const tipAmount = typeof input.customTip === "number" && input.customTip >= 0 ? Math.round(input.customTip) : Math.round(taxableBase * Math.max(0, input.tipPct || 0) / 100);
    const total = taxableBase + gstAmount + serviceChargeAmount + deliveryFee + tipAmount;
    const receiptNo = `#${ctx.state.nextReceiptSeq}`;
    ctx.state.nextReceiptSeq += 1;
    const now = Date.now();
    const branch = ctx.getActiveBranch();
    order.paidAt = now;
    order.receiptNumber = receiptNo;
    if (order.orderType === "takeaway" && order.status !== "served") {
      order.status = "served";
      order.completedAt = order.completedAt || now;
      for (const it of order.items) it.status = "served";
    }
    const payment = {
      id: `pay-${crypto3.randomUUID().slice(0, 6)}`,
      receiptNumber: receiptNo,
      tableId: order.tableId,
      tableLabel: order.tableLabel,
      sessionId: order.sessionId,
      items: order.items.map((it) => ({
        name: it.name,
        size: it.size,
        qty: it.qty,
        lineTotal: it.lineTotal
      })),
      subtotal: netSubtotal,
      discountTotal: order.discountTotal + extraDisc,
      gstPct,
      gstAmount,
      serviceChargePct,
      serviceChargeAmount,
      deliveryFee,
      loyaltyDiscount,
      tipAmount,
      total,
      splitWays: 1,
      method: input.method,
      paidAt: now,
      waiterId: order.acceptedByStaffId,
      emailSentTo: null,
      orderType: order.orderType || "takeaway",
      tokenNumber: order.tokenNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      deliveryAddress: order.deliveryAddress,
      riderName: order.riderName || void 0,
      branchId: order.branchId || branch.id,
      branchName: order.branchName || branch.name,
      review: null
    };
    ctx.state.payments.unshift(payment);
    ctx.schedulePersist();
    return { ok: true, payment, order };
  };
  const sendReceiptEmail = (paymentId, email) => {
    const payment = ctx.state.payments.find((p) => p.id === paymentId);
    if (!payment || !email.includes("@")) return false;
    payment.emailSentTo = email.trim();
    ctx.schedulePersist();
    return true;
  };
  const redeemTableReward = (tableId) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table || table.rewards.points < table.rewards.nextRewardAt) return false;
    table.rewards.points -= table.rewards.nextRewardAt;
    table.rewards.redeemedCount += 1;
    ctx.schedulePersist();
    return true;
  };
  const createReservation = (input) => {
    const res = {
      id: `res-${crypto3.randomUUID().slice(0, 6)}`,
      guestName: input.guestName.trim(),
      phone: input.phone.trim(),
      partySize: Math.max(1, Math.min(20, input.partySize || 2)),
      timeSlot: input.timeSlot.trim() || "Walk-in",
      tableId: input.tableId || null,
      status: input.status || (input.tableId ? "confirmed" : "waitlist"),
      notes: input.notes?.trim() || "",
      createdAt: Date.now()
    };
    ctx.state.reservations.unshift(res);
    ctx.schedulePersist();
    return res;
  };
  const updateReservationStatus = (resId, status, tableId) => {
    const res = ctx.state.reservations.find((r) => r.id === resId);
    if (!res) return false;
    res.status = status;
    if (tableId !== void 0) res.tableId = tableId;
    if (status === "seated" && res.tableId) {
      const table = ctx.state.tables.find((t) => t.id === res.tableId);
      if (table) {
        table.status = "occupied";
        table.seatedAt = Date.now();
        table.guestCount = res.partySize;
        table.guestGroupLabel = res.guestName;
      }
    }
    ctx.schedulePersist();
    return true;
  };
  const makeGameMove = (roomId, index, playerSymbol, mode, tableA, tableB) => {
    let game = ctx.state.games[roomId];
    if (!game) {
      game = {
        id: roomId,
        roomLabel: mode === "vs_bot" ? `${tableA || "Table 07"} vs House Bot` : `${tableA || "T7"} vs ${tableB || "T3"}`,
        tableA: tableA || "T7",
        tableB: mode === "vs_bot" ? "BOT" : tableB || "T3",
        board: Array(9).fill(null),
        turn: "X",
        winner: null,
        mode: mode || "pvp_tables",
        updatedAt: Date.now()
      };
      ctx.state.games[roomId] = game;
    }
    if (game.winner || index < 0 || index > 8 || game.board[index] !== null) return game;
    if (game.turn !== playerSymbol && game.mode === "pvp_tables") return game;
    game.board[index] = game.turn;
    game.winner = checkTicTacToeWinner(game.board);
    if (!game.winner) {
      game.turn = game.turn === "X" ? "O" : "X";
      if (game.mode === "vs_bot" && game.turn === "O") {
        const botIdx = chooseBotMove(game.board);
        if (botIdx !== -1) {
          game.board[botIdx] = "O";
          game.winner = checkTicTacToeWinner(game.board);
          if (!game.winner) game.turn = "X";
        }
      }
    }
    game.updatedAt = Date.now();
    ctx.schedulePersist();
    return game;
  };
  const resetGame = (roomId, mode, tableA, tableB) => {
    const game = {
      id: roomId,
      roomLabel: mode === "vs_bot" ? `${tableA} vs House Bot` : `${tableA} vs ${tableB}`,
      tableA,
      tableB: mode === "vs_bot" ? "BOT" : tableB,
      board: Array(9).fill(null),
      turn: "X",
      winner: null,
      mode,
      updatedAt: Date.now()
    };
    ctx.state.games[roomId] = game;
    ctx.schedulePersist();
    return game;
  };
  const addExpense = (input) => {
    if (!Array.isArray(ctx.state.expenses)) ctx.state.expenses = [];
    const title = String(input.title || "").trim();
    const amount = Math.round(Number(input.amount || 0));
    if (!title || !Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Valid expense title and amount > 0 are required." };
    }
    const branch = ctx.getActiveBranch();
    const expense = {
      id: `exp-${crypto3.randomUUID().slice(0, 6)}`,
      title: title.slice(0, 120),
      category: input.category || "Misc Petty Cash",
      amount,
      source: input.source === "Bank / JazzCash" ? "Bank / JazzCash" : "Cash Drawer",
      note: input.note?.trim() ? input.note.trim().slice(0, 200) : void 0,
      actorName: input.actorName || "Staff",
      branchId: branch.id,
      branchName: branch.name,
      createdAt: Date.now()
    };
    ctx.state.expenses.unshift(expense);
    ctx.schedulePersist();
    return { ok: true, expense };
  };
  const deleteExpense = (expenseId) => {
    if (!Array.isArray(ctx.state.expenses)) return false;
    const before = ctx.state.expenses.length;
    ctx.state.expenses = ctx.state.expenses.filter((e) => e.id !== expenseId);
    if (ctx.state.expenses.length === before) return false;
    ctx.schedulePersist();
    return true;
  };
  const upsertSupplier = (input) => {
    if (!Array.isArray(ctx.state.suppliers)) ctx.state.suppliers = [];
    const name = String(input.name || "").trim();
    if (!name) return { ok: false, error: "Supplier name is required." };
    const now = Date.now();
    if (input.id) {
      const existing = ctx.state.suppliers.find((s) => s.id === input.id);
      if (!existing) return { ok: false, error: "Supplier not found." };
      existing.name = name;
      existing.phone = input.phone?.trim() || existing.phone;
      existing.category = input.category?.trim() || existing.category;
      existing.notes = input.notes?.trim() || existing.notes;
      existing.updatedAt = now;
      ctx.schedulePersist();
      return { ok: true, supplier: existing };
    }
    const opening = Math.max(0, Math.round(Number(input.openingBalance || 0)));
    const created = {
      id: `sup-${crypto3.randomUUID().slice(0, 6)}`,
      name,
      phone: input.phone?.trim() || void 0,
      category: input.category?.trim() || "General Supplies",
      openingBalance: opening,
      totalCredit: 0,
      totalPaid: 0,
      balance: opening,
      notes: input.notes?.trim() || void 0,
      createdAt: now,
      updatedAt: now
    };
    ctx.state.suppliers.unshift(created);
    ctx.schedulePersist();
    return { ok: true, supplier: created };
  };
  const recordSupplierTransaction = (input) => {
    if (!Array.isArray(ctx.state.suppliers)) ctx.state.suppliers = [];
    if (!Array.isArray(ctx.state.supplierTransactions)) ctx.state.supplierTransactions = [];
    const supplier = ctx.state.suppliers.find((s) => s.id === input.supplierId);
    if (!supplier) return { ok: false, error: "Supplier account not found." };
    const amount = Math.round(Number(input.amount || 0));
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Transaction amount must be greater than 0." };
    }
    if (input.type === "credit_purchase") supplier.totalCredit += amount;
    else supplier.totalPaid += amount;
    supplier.balance = supplier.openingBalance + supplier.totalCredit - supplier.totalPaid;
    supplier.updatedAt = Date.now();
    const tx = {
      id: `stx-${crypto3.randomUUID().slice(0, 6)}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      type: input.type,
      amount,
      method: input.method?.trim() || void 0,
      invoiceRef: input.invoiceRef?.trim() || void 0,
      note: input.note?.trim() || void 0,
      actorName: input.actorName || "Admin",
      createdAt: Date.now()
    };
    ctx.state.supplierTransactions.unshift(tx);
    ctx.schedulePersist();
    return { ok: true, supplier, transaction: tx };
  };
  const closeShiftAudit = (input) => {
    if (!Array.isArray(ctx.state.shiftClosings)) ctx.state.shiftClosings = [];
    const actualCountedCash = Math.round(Number(input.actualCountedCash));
    if (!Number.isFinite(actualCountedCash) || actualCountedCash < 0) {
      return { ok: false, error: "Actual counted cash must be 0 or higher." };
    }
    const openedAt = ctx.state.settings.shiftOpenedAt || Date.now() - 12 * 60 * 60 * 1e3;
    const closedAt = Date.now();
    const openingCash = typeof input.openingCash === "number" && Number.isFinite(input.openingCash) && input.openingCash >= 0 ? Math.round(input.openingCash) : Math.round(ctx.state.settings.shiftOpeningCash ?? 1e4);
    const periodPayments = ctx.state.payments.filter((p) => p.paidAt >= openedAt);
    let cashSales = 0;
    let cardSales = 0;
    let jazzCashSales = 0;
    let bankSales = 0;
    for (const p of periodPayments) {
      if (p.method === "Cash") cashSales += p.total;
      else if (p.method === "Card") cardSales += p.total;
      else if (p.method === "JazzCash") jazzCashSales += p.total;
      else if (p.method === "Bank Transfer") bankSales += p.total;
    }
    const totalSales = cashSales + cardSales + jazzCashSales + bankSales;
    const cashExpensesPaid = (ctx.state.expenses || []).filter((e) => e.createdAt >= openedAt && e.source === "Cash Drawer").reduce((s, e) => s + e.amount, 0);
    const expectedCashInDrawer = openingCash + cashSales - cashExpensesPaid;
    const variance = actualCountedCash - expectedCashInDrawer;
    const branch = ctx.getActiveBranch();
    const report = {
      id: `shf-${crypto3.randomUUID().slice(0, 6)}`,
      branchId: branch.id,
      branchName: branch.name,
      openedByStaffName: "Shift Cashier",
      closedByStaffName: input.closedByStaffName || "Owner",
      openedAt,
      closedAt,
      openingCash,
      cashSales,
      cardSales,
      jazzCashSales,
      bankSales,
      totalSales,
      cashExpensesPaid,
      expectedCashInDrawer,
      actualCountedCash,
      variance,
      orderCount: periodPayments.length,
      notes: input.notes?.trim() || void 0
    };
    ctx.state.shiftClosings.unshift(report);
    ctx.state.settings.shiftOpenedAt = closedAt;
    ctx.state.settings.shiftOpeningCash = actualCountedCash;
    ctx.schedulePersist();
    return { ok: true, report };
  };
  const upsertCustomer = (input) => {
    if (!Array.isArray(ctx.state.customers)) ctx.state.customers = [];
    const name = String(input.name || "").trim();
    const phone = String(input.phone || "").trim();
    if (!name || !phone) {
      return { ok: false, error: "Customer name and phone number are required." };
    }
    if (input.id) {
      const existing = ctx.state.customers.find((c) => c.id === input.id);
      if (!existing) return { ok: false, error: "Customer not found." };
      existing.name = name;
      existing.phone = phone;
      if (input.address !== void 0) existing.address = input.address.trim() || void 0;
      if (input.notes !== void 0) existing.notes = input.notes.trim() || void 0;
      if (typeof input.loyaltyPointsDelta === "number" && !Number.isNaN(input.loyaltyPointsDelta)) {
        existing.loyaltyPoints = Math.max(0, existing.loyaltyPoints + Math.round(input.loyaltyPointsDelta));
      }
      ctx.schedulePersist();
      return { ok: true, customer: existing };
    }
    const created = {
      id: `cust-${crypto3.randomUUID().slice(0, 6)}`,
      name,
      phone,
      address: input.address?.trim() || void 0,
      visitCount: 0,
      totalSpent: 0,
      loyaltyPoints: Math.max(0, Math.round(Number(input.loyaltyPointsDelta || 0))),
      notes: input.notes?.trim() || void 0,
      createdAt: Date.now()
    };
    ctx.state.customers.unshift(created);
    ctx.schedulePersist();
    return { ok: true, customer: created };
  };
  const updateTaxAndBranchSettings = (input) => {
    if (typeof input.gstPct === "number" && Number.isFinite(input.gstPct)) {
      ctx.state.settings.gstPct = Math.max(0, Math.min(25, Number(input.gstPct.toFixed(2))));
    }
    if (typeof input.serviceChargePct === "number" && Number.isFinite(input.serviceChargePct)) {
      ctx.state.settings.serviceChargePct = Math.max(0, Math.min(25, Number(input.serviceChargePct.toFixed(2))));
    }
    if (typeof input.activeBranchId === "string" && input.activeBranchId.trim()) {
      const found = (ctx.state.branches || []).find((b) => b.id === input.activeBranchId);
      if (found) ctx.state.settings.activeBranchId = found.id;
    }
    if (typeof input.shiftOpeningCash === "number" && Number.isFinite(input.shiftOpeningCash) && input.shiftOpeningCash >= 0) {
      ctx.state.settings.shiftOpeningCash = Math.round(input.shiftOpeningCash);
    }
    ctx.schedulePersist();
    return ctx.state.settings;
  };
  const upsertBranch = (input) => {
    if (!Array.isArray(ctx.state.branches)) ctx.state.branches = [];
    const name = String(input.name || "").trim();
    if (!name) return { ok: false, error: "Branch name is required." };
    if (input.id) {
      const existing = ctx.state.branches.find((b) => b.id === input.id);
      if (!existing) return { ok: false, error: "Branch not found." };
      existing.name = name;
      existing.city = String(input.city || existing.city).trim();
      existing.address = String(input.address || existing.address).trim();
      existing.phone = String(input.phone || existing.phone).trim();
      if (input.activate) ctx.state.settings.activeBranchId = existing.id;
      ctx.schedulePersist();
      return { ok: true, branch: existing };
    }
    const branch = {
      id: `br-${crypto3.randomUUID().slice(0, 6)}`,
      name,
      city: String(input.city || "Lahore").trim(),
      address: String(input.address || "").trim(),
      phone: String(input.phone || "").trim(),
      active: true
    };
    ctx.state.branches.push(branch);
    if (input.activate) ctx.state.settings.activeBranchId = branch.id;
    ctx.schedulePersist();
    return { ok: true, branch };
  };
  return {
    payTableBill,
    payDirectOrder,
    sendReceiptEmail,
    redeemTableReward,
    createReservation,
    updateReservationStatus,
    makeGameMove,
    resetGame,
    addExpense,
    deleteExpense,
    upsertSupplier,
    recordSupplierTransaction,
    closeShiftAudit,
    upsertCustomer,
    updateTaxAndBranchSettings,
    upsertBranch
  };
}

// server/store/floorOrderService.ts
import crypto4 from "crypto";
function buildOrderItemsFromCart(ctx, cartItems, maxBundleQty) {
  const orderItems = [];
  let subtotal = 0;
  let discountTotal = 0;
  for (const reqItem of cartItems) {
    const bundleQty = Math.max(1, Math.min(maxBundleQty, Math.floor(Number(reqItem.qty) || 1)));
    if (reqItem.dealId) {
      const deal = ctx.state.deals.find((d) => d.id === reqItem.dealId);
      if (!deal || !deal.active) {
        return { ok: false, error: "Selected deal is no longer available." };
      }
      const resolvedDishes = deal.items.map((bi) => {
        const dish2 = ctx.state.menu.find((m) => m.id === bi.menuItemId);
        return dish2 ? { dish: dish2, bi } : null;
      }).filter(
        (x) => Boolean(x)
      );
      if (resolvedDishes.length === 0) {
        return { ok: false, error: `${deal.title} has no valid menu dishes.` };
      }
      const totalDealGross = Math.max(deal.dealPrice, deal.originalPrice) * bundleQty;
      const totalDealNet = deal.dealPrice * bundleQty;
      const totalDealDisc = Math.max(0, totalDealGross - totalDealNet);
      subtotal += totalDealGross;
      discountTotal += totalDealDisc;
      const dealDiscountPct = totalDealGross > 0 ? Math.round(totalDealDisc / totalDealGross * 100) : 0;
      const rawDishTotals = resolvedDishes.map(({ dish: dish2, bi }) => {
        const sz = bi.size && ["S", "M", "L"].includes(bi.size) ? bi.size : "M";
        return (dish2.sizes[sz] ?? dish2.price) * bi.qty * bundleQty;
      });
      const rawSum = rawDishTotals.reduce((a, b) => a + b, 0) || 1;
      let allocated = 0;
      resolvedDishes.forEach(({ dish: dish2, bi }, idx) => {
        const sz = bi.size && ["S", "M", "L"].includes(bi.size) ? bi.size : "M";
        const itemQty = Math.max(1, bi.qty * bundleQty);
        const unitPrice2 = dish2.sizes[sz] ?? dish2.price;
        const lineTotal2 = idx === resolvedDishes.length - 1 ? Math.max(0, totalDealNet - allocated) : Math.round(rawDishTotals[idx] / rawSum * totalDealNet);
        allocated += lineTotal2;
        const dishPrepMode2 = dish2.prepMode === "pre_made" ? "pre_made" : "cook_to_order";
        orderItems.push({
          id: `oi-${crypto4.randomUUID().slice(0, 8)}`,
          menuItemId: dish2.id,
          name: `${dish2.name} (${deal.title})`,
          size: sz,
          spiceLevel: dish2.spiceLevel,
          qty: itemQty,
          unitPrice: unitPrice2,
          discountPct: dealDiscountPct,
          lineTotal: lineTotal2,
          station: dish2.station,
          prepMode: dishPrepMode2,
          status: dishPrepMode2 === "pre_made" ? "ready" : "queued",
          notes: `Deal: ${deal.title}`,
          ...dishPrepMode2 === "pre_made" ? {
            preparedByStaffId: dish2.chefId ?? null,
            preparedByStaffName: dish2.chefName ?? null,
            preparedAt: Date.now()
          } : {}
        });
      });
      continue;
    }
    const dish = ctx.state.menu.find((m) => m.id === reqItem.menuItemId);
    if (!dish) return { ok: false, error: "Menu item no longer exists." };
    if (!dish.available) return { ok: false, error: `${dish.name} is currently sold out.` };
    const size = reqItem.size && ["S", "M", "L"].includes(reqItem.size) ? reqItem.size : "M";
    const unitPrice = dish.sizes[size] ?? dish.price;
    const discountPct = dish.deal?.discountPct ?? 0;
    const gross = unitPrice * bundleQty;
    const disc = Math.round(gross * discountPct / 100);
    const lineTotal = gross - disc;
    subtotal += gross;
    discountTotal += disc;
    const dishPrepMode = dish.prepMode === "pre_made" ? "pre_made" : "cook_to_order";
    orderItems.push({
      id: `oi-${crypto4.randomUUID().slice(0, 8)}`,
      menuItemId: dish.id,
      name: dish.name,
      size,
      spiceLevel: dish.spiceLevel,
      qty: bundleQty,
      unitPrice,
      discountPct,
      lineTotal,
      station: dish.station,
      prepMode: dishPrepMode,
      status: dishPrepMode === "pre_made" ? "ready" : "queued",
      notes: reqItem.notes ? String(reqItem.notes).slice(0, 120) : void 0,
      ...dishPrepMode === "pre_made" ? {
        preparedByStaffId: dish.chefId ?? null,
        preparedByStaffName: dish.chefName ?? null,
        preparedAt: Date.now()
      } : {}
    });
  }
  return { ok: true, orderItems, subtotal, discountTotal };
}
function deductOrderRecipeInventory(ctx, order, actorLabel, now) {
  for (const item of order.items) {
    const dish = ctx.state.menu.find((m) => m.id === item.menuItemId);
    if (!dish) continue;
    for (const ingReq of dish.recipe) {
      const inv = ctx.state.inventory.find((i) => i.id === ingReq.ingredientId);
      if (!inv) continue;
      const prevQty = inv.quantity;
      const deduction = Number((ingReq.qty * item.qty).toFixed(2));
      inv.quantity = Math.max(0, Number((inv.quantity - deduction).toFixed(2)));
      inv.totalOutQty = Number(((inv.totalOutQty || 0) + deduction).toFixed(2));
      inv.totalOutAmount = Math.round((inv.totalOutAmount || 0) + deduction * inv.unitCost);
      inv.lastUpdatedAt = now;
      ctx.state.inventoryLogs.unshift({
        id: `ilog-${crypto4.randomUUID().slice(0, 8)}`,
        ingredientId: inv.id,
        ingredientName: inv.name,
        unit: inv.unit,
        direction: "out",
        delta: -deduction,
        previousQuantity: prevQty,
        newQuantity: inv.quantity,
        unitCost: inv.unitCost,
        totalValue: Math.round(deduction * inv.unitCost),
        reason: "Order Deduction",
        actorName: actorLabel,
        createdAt: now
      });
      ctx.syncMenuAvailabilityForIngredient(inv.id, inv.quantity);
    }
  }
}
function createFloorOrderService(ctx) {
  const syncOrderWaiter = (order, fallbackStaffId) => {
    if (order.orderType === "takeaway" || order.orderType === "delivery") return;
    const table = ctx.state.tables.find((t) => t.id === order.tableId);
    const assignedId = table?.assignedWaiterId || order.waiterId || fallbackStaffId || null;
    const assignedStaff = assignedId ? ctx.getStaffById(assignedId) : void 0;
    if (assignedStaff) {
      order.waiterId = assignedStaff.id;
      order.waiterName = assignedStaff.name;
      order.waiterEmployeeCode = assignedStaff.employeeCode || null;
    } else if (!assignedId) {
      order.waiterId = null;
      order.waiterName = null;
      order.waiterEmployeeCode = null;
    }
  };
  const setKdsTargetMinutes = (minutes) => {
    const clamped = Math.max(2, Math.min(120, Math.round(Number(minutes) || 15)));
    ctx.state.settings.kdsTargetMinutes = clamped;
    ctx.schedulePersist();
    return clamped;
  };
  const placeGuestOrder = (tableId, cartItems, options) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: "Table not found." };
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return { ok: false, error: "Order must contain at least one item." };
    }
    const lockEnabled = ctx.state.settings.requireTableSessionLock !== false;
    if (!options?.isStaffPreview && lockEnabled) {
      if (table.status === "free") {
        return {
          ok: false,
          error: "Table session is closed. Ask your waiter to activate your table first."
        };
      }
      if (table.guestAccessLocked) {
        return {
          ok: false,
          error: "QR ordering is locked on this table by staff."
        };
      }
    }
    const built = buildOrderItemsFromCart(ctx, cartItems, 20);
    if (!built.ok) return built;
    if (table.status === "free") {
      table.status = "waiting_order";
      table.seatedAt = Date.now();
      table.vacatedAt = null;
      table.guestCount = Math.max(1, table.guestCount || 2);
      table.guestGroupLabel = table.guestGroupLabel === "Available" ? "Walk-in Guests" : table.guestGroupLabel;
    } else if (table.status === "occupied") {
      table.status = "waiting_order";
    }
    const assignedWaiter = table.assignedWaiterId ? ctx.getStaffById(table.assignedWaiterId) : void 0;
    const order = {
      id: `ord-${ctx.state.nextOrderSeq}`,
      orderNumber: `#${ctx.state.nextOrderSeq}`,
      orderType: "dine_in",
      source: "guest_mobile",
      tableId: table.id,
      tableLabel: table.label,
      sessionId: table.currentSessionId,
      items: built.orderItems,
      status: "pending_staff",
      createdAt: Date.now(),
      acceptedAt: null,
      readyAt: null,
      pickedUpAt: null,
      completedAt: null,
      acceptedByStaffId: null,
      waiterId: assignedWaiter?.id ?? null,
      waiterName: assignedWaiter?.name ?? null,
      waiterEmployeeCode: assignedWaiter?.employeeCode ?? null,
      subtotal: built.subtotal,
      discountTotal: built.discountTotal,
      total: built.subtotal - built.discountTotal
    };
    ctx.state.nextOrderSeq += 1;
    ctx.state.orders.unshift(order);
    table.rewards.points += 25;
    ctx.schedulePersist();
    return { ok: true, order };
  };
  const acceptOrder = (orderId, staffId) => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: "Order not found." };
    if (order.status !== "pending_staff") return { ok: false, error: "Order has already been processed." };
    const now = Date.now();
    for (const item of order.items) {
      const dishMeta = ctx.state.menu.find((m) => m.id === item.menuItemId);
      const isPreMade = item.prepMode === "pre_made" || dishMeta?.prepMode === "pre_made";
      item.prepMode = isPreMade ? "pre_made" : "cook_to_order";
      if (isPreMade && item.status !== "served") {
        const wasNotReady = item.status !== "ready";
        item.status = "ready";
        item.preparedAt = item.preparedAt || now;
        const assignedChef = dishMeta?.chefId ? ctx.getStaffById(dishMeta.chefId) : void 0;
        if (assignedChef) {
          item.preparedByStaffId = item.preparedByStaffId || assignedChef.id;
          item.preparedByStaffName = item.preparedByStaffName || assignedChef.name;
          if (wasNotReady) assignedChef.ordersHandled = (assignedChef.ordersHandled || 0) + item.qty;
        }
      }
    }
    const allAlreadyReady = order.items.length > 0 && order.items.every((i) => i.status === "ready" || i.status === "served");
    order.status = allAlreadyReady ? "ready" : "in_kitchen";
    order.acceptedAt = now;
    order.readyAt = allAlreadyReady ? now : null;
    order.acceptedByStaffId = staffId;
    const staffMember = ctx.getStaffById(staffId);
    if (staffMember) staffMember.ordersHandled += 1;
    const table = ctx.state.tables.find((t) => t.id === order.tableId);
    if (table) {
      if (!table.waiterCall.active) table.status = "occupied";
      if (!table.assignedWaiterId) table.assignedWaiterId = staffId;
    }
    syncOrderWaiter(order, staffId);
    deductOrderRecipeInventory(ctx, order, `${staffMember?.name ?? "Staff"} (Order ${order.orderNumber})`, now);
    ctx.schedulePersist();
    return { ok: true, order };
  };
  const rejectOrder = (orderId) => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order || order.status !== "pending_staff") return false;
    order.status = "rejected";
    const table = ctx.state.tables.find((t) => t.id === order.tableId);
    if (table && table.status === "waiting_order") table.status = "occupied";
    ctx.schedulePersist();
    return true;
  };
  const advanceOrderItemStatus = (orderId, itemId, nextStatus, actorStaffId) => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const item = order.items.find((i) => i.id === itemId);
    if (!item) return false;
    const prevStatus = item.status;
    item.status = nextStatus;
    const menuMeta = ctx.state.menu.find((m) => m.id === item.menuItemId);
    const actor = actorStaffId ? ctx.getStaffById(actorStaffId) : void 0;
    const existingChef = item.preparedByStaffId ? ctx.getStaffById(item.preparedByStaffId) : void 0;
    const resolvedChef = (actor && actor.role === "chef" ? actor : void 0) || (existingChef && existingChef.role === "chef" ? existingChef : void 0) || (menuMeta?.chefId ? ctx.getStaffById(menuMeta.chefId) : void 0) || actor;
    if (resolvedChef && (nextStatus === "preparing" || nextStatus === "ready" || nextStatus === "served")) {
      if (!item.preparedByStaffId || resolvedChef.role === "chef") {
        item.preparedByStaffId = resolvedChef.id;
        item.preparedByStaffName = resolvedChef.name;
      }
      if (nextStatus === "ready" || nextStatus === "served") {
        item.preparedAt = item.preparedAt || Date.now();
        if (prevStatus !== "ready" && prevStatus !== "served") {
          resolvedChef.ordersHandled = (resolvedChef.ordersHandled || 0) + item.qty;
        }
      }
    }
    const now = Date.now();
    const allServed = order.items.every((i) => i.status === "served");
    const allReadyOrServed = order.items.every((i) => i.status === "ready" || i.status === "served");
    syncOrderWaiter(order);
    if (allServed) {
      order.status = "served";
      order.readyAt = order.readyAt || now;
      order.pickedUpAt = order.pickedUpAt || now;
      order.completedAt = order.completedAt || now;
    } else if (allReadyOrServed) {
      order.status = "ready";
      order.readyAt = order.readyAt || now;
    } else {
      order.status = "in_kitchen";
      order.readyAt = null;
    }
    ctx.schedulePersist();
    return true;
  };
  const assignOrderItemChef = (orderId, itemId, chefId) => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const item = order.items.find((i) => i.id === itemId);
    if (!item) return false;
    const chef = ctx.getStaffById(chefId);
    if (!chef || chef.role !== "chef") return false;
    item.preparedByStaffId = chef.id;
    item.preparedByStaffName = chef.name;
    ctx.schedulePersist();
    return true;
  };
  const bumpOrderTicket = (orderId, station, actorStaffId, filterChefId) => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    const targetItems = order.items.filter((i) => {
      if (station && i.station !== station) return false;
      if (filterChefId) {
        const menuMeta = ctx.state.menu.find((m) => m.id === i.menuItemId);
        const ownerChefId = i.preparedByStaffId || menuMeta?.chefId || null;
        if (ownerChefId !== filterChefId) return false;
      }
      return true;
    });
    if (targetItems.length === 0) return false;
    const hasQueued = targetItems.some((i) => i.status === "queued");
    const hasPreparing = targetItems.some((i) => i.status === "preparing");
    const nextStatus = hasQueued ? "preparing" : hasPreparing ? "ready" : "served";
    const actor = actorStaffId ? ctx.getStaffById(actorStaffId) : void 0;
    for (const item of targetItems) {
      const shouldAdvance = nextStatus === "preparing" && item.status === "queued" || nextStatus === "ready" && (item.status === "queued" || item.status === "preparing") || nextStatus === "served";
      if (shouldAdvance) {
        const prevStatus = item.status;
        item.status = nextStatus;
        const menuMeta = ctx.state.menu.find((m) => m.id === item.menuItemId);
        const existingChef = item.preparedByStaffId ? ctx.getStaffById(item.preparedByStaffId) : void 0;
        const chefOwner = (actor && actor.role === "chef" ? actor : void 0) || (existingChef && existingChef.role === "chef" ? existingChef : void 0) || (menuMeta?.chefId ? ctx.getStaffById(menuMeta.chefId) : void 0) || actor;
        if (chefOwner) {
          if (!item.preparedByStaffId || chefOwner.role === "chef") {
            item.preparedByStaffId = chefOwner.id;
            item.preparedByStaffName = chefOwner.name;
          }
          if (nextStatus === "ready" || nextStatus === "served") {
            item.preparedAt = item.preparedAt || Date.now();
            if (prevStatus !== "ready" && prevStatus !== "served") {
              chefOwner.ordersHandled = (chefOwner.ordersHandled || 0) + item.qty;
            }
          }
        }
      }
    }
    const now = Date.now();
    const allServed = order.items.every((i) => i.status === "served");
    const allReady = order.items.every((i) => i.status === "ready" || i.status === "served");
    syncOrderWaiter(order);
    if (allServed) {
      order.status = "served";
      order.readyAt = order.readyAt || now;
      order.pickedUpAt = order.pickedUpAt || now;
      order.completedAt = order.completedAt || now;
    } else if (allReady) {
      order.status = "ready";
      order.readyAt = order.readyAt || now;
    }
    ctx.schedulePersist();
    return true;
  };
  const markOrderPickedUpByWaiter = (orderId, staffId) => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, status: 404, error: "Order not found." };
    if (order.status === "rejected" || order.status === "served") {
      return { ok: false, status: 400, error: "Order is already completed or closed." };
    }
    const readyItems = order.items.filter((i) => i.status === "ready");
    const fallbackUnserved = order.status === "ready" ? order.items.filter((i) => i.status !== "served") : [];
    const toServe = readyItems.length > 0 ? readyItems : fallbackUnserved;
    if (toServe.length === 0) {
      return {
        ok: false,
        status: 400,
        error: "No ready dishes waiting for pickup on this order yet."
      };
    }
    const now = Date.now();
    const actingStaff = ctx.getStaffById(staffId);
    const table = ctx.state.tables.find((t) => t.id === order.tableId);
    for (const item of toServe) {
      item.status = "served";
      item.preparedAt = item.preparedAt || now;
    }
    if (table && !table.assignedWaiterId && actingStaff?.role === "waiter") {
      table.assignedWaiterId = actingStaff.id;
    }
    syncOrderWaiter(order, staffId);
    const waiterId = actingStaff?.id || order.waiterId || staffId;
    const waiterName = actingStaff?.name || order.waiterName || "Waiter";
    const employeeCode = actingStaff?.employeeCode || order.waiterEmployeeCode || waiterId.toUpperCase();
    order.servedByWaiterId = waiterId;
    order.servedByWaiterName = waiterName;
    order.servedByEmployeeCode = employeeCode;
    order.pickedUpAt = now;
    const fullyServed = order.items.every((i) => i.status === "served");
    if (fullyServed) {
      order.status = "served";
      order.readyAt = order.readyAt || now;
      order.completedAt = order.completedAt || now;
    }
    if (table && table.status === "waiting_order") {
      const stillPending = ctx.state.orders.some(
        (o) => o.tableId === table.id && o.sessionId === table.currentSessionId && o.status === "pending_staff"
      );
      if (!stillPending) table.status = "occupied";
    }
    ctx.schedulePersist();
    return {
      ok: true,
      order,
      servedCount: toServe.length,
      fullyServed,
      waiterId,
      waiterName,
      employeeCode,
      tableLabel: order.tableLabel || order.tableId
    };
  };
  const callWaiter = (tableId, reason) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    table.status = "needs_help";
    table.waiterCall = {
      active: true,
      reason: reason?.trim() || "Guest assistance requested",
      requestedAt: Date.now(),
      arrived: false,
      arrivedAt: null,
      arrivedByStaffId: null,
      arrivedByStaffName: null,
      arrivedByEmployeeCode: null,
      arrivedByPhotoUrl: null,
      guestConfirmed: null,
      guestConfirmedAt: null
    };
    ctx.schedulePersist();
    return true;
  };
  const markWaiterArrived = (tableId, staffId) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, status: 404, error: "Table not found." };
    if (!table.waiterCall.active && table.waiterCall.arrived && table.waiterCall.guestConfirmed === null) {
      return {
        ok: false,
        status: 409,
        error: `Already accepted by ${table.waiterCall.arrivedByStaffName || "another waiter"} (${table.waiterCall.arrivedByEmployeeCode || "Staff"}).`
      };
    }
    const now = Date.now();
    const requestedAt = table.waiterCall.requestedAt || now;
    const actingStaff = ctx.getStaffById(staffId) || ctx.getStaffById(table.assignedWaiterId || "");
    const waiterId = actingStaff?.id || staffId;
    const waiterName = actingStaff?.name || "Waiter";
    const employeeCode = actingStaff?.employeeCode || waiterId.toUpperCase();
    const photoUrl = actingStaff?.photoUrl || null;
    const responseSec = Math.max(1, Math.round((now - requestedAt) / 1e3));
    if (actingStaff) {
      actingStaff.avgResponseSec = actingStaff.avgResponseSec > 0 ? Math.round((actingStaff.avgResponseSec * 3 + responseSec) / 4) : responseSec;
    }
    if (actingStaff?.role === "waiter") table.assignedWaiterId = actingStaff.id;
    ctx.state.waiterServiceLogs.unshift({
      id: `wlog-${crypto4.randomUUID().slice(0, 8)}`,
      waiterId,
      waiterName,
      tableId: table.id,
      tableLabel: table.label,
      reason: table.waiterCall.reason || "Guest assistance",
      requestedAt,
      arrivedAt: now,
      responseSec,
      guestConfirmed: "pending"
    });
    if (ctx.state.waiterServiceLogs.length > 500) {
      ctx.state.waiterServiceLogs = ctx.state.waiterServiceLogs.slice(0, 500);
    }
    table.waiterCall = {
      active: false,
      reason: table.waiterCall.reason,
      requestedAt: table.waiterCall.requestedAt,
      arrived: true,
      arrivedAt: now,
      arrivedByStaffId: waiterId,
      arrivedByStaffName: waiterName,
      arrivedByEmployeeCode: employeeCode,
      arrivedByPhotoUrl: photoUrl,
      guestConfirmed: null,
      guestConfirmedAt: null
    };
    const hasPendingOrder = ctx.state.orders.some(
      (o) => o.tableId === tableId && o.sessionId === table.currentSessionId && o.status === "pending_staff"
    );
    table.status = hasPendingOrder ? "waiting_order" : table.seatedAt ? "occupied" : "free";
    ctx.schedulePersist();
    return { ok: true, waiterId, waiterName, employeeCode, tableLabel: table.label };
  };
  const confirmWaiterArrival = (tableId, confirmed) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: "Table not found." };
    const now = Date.now();
    const latestPendingLog = ctx.state.waiterServiceLogs.find(
      (l) => l.tableId === tableId && l.guestConfirmed === "pending"
    );
    if (latestPendingLog) latestPendingLog.guestConfirmed = confirmed ? "yes" : "no";
    if (confirmed) {
      table.waiterCall = {
        ...table.waiterCall,
        active: false,
        arrived: true,
        guestConfirmed: "yes",
        guestConfirmedAt: now
      };
      table.rewards.points += 10;
    } else {
      const baseReason = (table.waiterCall.reason || "Guest assistance").replace(
        /\s*\(Guest tapped No.*?\)$/i,
        ""
      );
      table.status = "needs_help";
      table.waiterCall = {
        ...table.waiterCall,
        active: true,
        reason: `${baseReason} (Guest tapped No - still waiting)`,
        requestedAt: table.waiterCall.requestedAt || now,
        arrived: false,
        arrivedAt: null,
        arrivedByStaffId: null,
        arrivedByStaffName: null,
        arrivedByEmployeeCode: null,
        arrivedByPhotoUrl: null,
        guestConfirmed: "no",
        guestConfirmedAt: now
      };
    }
    ctx.schedulePersist();
    return { ok: true, confirmed };
  };
  const claimTablesForWaiter = (waiterId, tableIds) => {
    const staff = ctx.getStaffById(waiterId);
    if (!staff) return { ok: false, error: "Waiter account not found." };
    const set = new Set(tableIds);
    let count = 0;
    for (const t of ctx.state.tables) {
      if (set.has(t.id)) {
        t.assignedWaiterId = staff.id;
        count += 1;
      }
    }
    if (count === 0) return { ok: false, error: "No matching tables found to scan/claim." };
    for (const ord of ctx.state.orders) {
      if (set.has(ord.tableId) && ord.orderType !== "takeaway" && ord.orderType !== "delivery" && (ord.status === "pending_staff" || ord.status === "in_kitchen" || ord.status === "ready")) {
        ord.waiterId = staff.id;
        ord.waiterName = staff.name;
        ord.waiterEmployeeCode = staff.employeeCode || null;
      }
    }
    ctx.schedulePersist();
    return { ok: true, count };
  };
  const updateTable = (tableId, patch) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    if (patch.assignedWaiterId !== void 0) {
      table.assignedWaiterId = patch.assignedWaiterId;
      const wStaff = patch.assignedWaiterId ? ctx.getStaffById(patch.assignedWaiterId) : void 0;
      for (const ord of ctx.state.orders) {
        if (ord.tableId === table.id && ord.orderType !== "takeaway" && ord.orderType !== "delivery" && (ord.status === "pending_staff" || ord.status === "in_kitchen" || ord.status === "ready")) {
          ord.waiterId = wStaff?.id ?? null;
          ord.waiterName = wStaff?.name ?? null;
          ord.waiterEmployeeCode = wStaff?.employeeCode ?? null;
        }
      }
    }
    if (patch.guestCount !== void 0) table.guestCount = Math.max(0, patch.guestCount);
    if (patch.guestGroupLabel !== void 0) table.guestGroupLabel = patch.guestGroupLabel;
    if (typeof patch.guestAccessLocked === "boolean") {
      table.guestAccessLocked = patch.guestAccessLocked;
    }
    if (typeof patch.zone === "string" && patch.zone.trim()) {
      const cleanZone = patch.zone.trim();
      table.zone = cleanZone;
      if (!ctx.state.tableZones.includes(cleanZone)) ctx.state.tableZones.push(cleanZone);
    }
    if (typeof patch.seats === "number" && !Number.isNaN(patch.seats)) {
      table.seats = Math.max(1, Math.min(24, Math.round(patch.seats)));
    }
    if (typeof patch.label === "string" && patch.label.trim()) table.label = patch.label.trim();
    if (patch.status === "free") {
      const wasOccupied = table.status !== "free";
      table.status = "free";
      table.seatedAt = null;
      table.vacatedAt = wasOccupied ? Date.now() : table.vacatedAt || Date.now();
      table.guestCount = 0;
      table.guestGroupLabel = "Available";
      table.waiterCall = { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null };
      table.currentSessionId = `sess-${table.id.toLowerCase()}-${Date.now().toString(36)}`;
      table.tablePin = generateTablePin();
      table.guestSessionNonce = crypto4.randomBytes(6).toString("hex");
      table.guestAccessEpoch = (table.guestAccessEpoch || 1) + 1;
      table.guestAccessLocked = false;
      table.guestCheckInRequest = null;
      table.approvedCheckInRequestId = null;
    } else if (patch.status === "occupied") {
      const wasFree = table.status === "free";
      table.status = "occupied";
      table.seatedAt = table.seatedAt || Date.now();
      table.vacatedAt = null;
      if (table.guestCount === 0) table.guestCount = 2;
      if (table.guestGroupLabel === "Available") table.guestGroupLabel = "Walk-in Guests";
      if (wasFree) {
        table.tablePin = generateTablePin();
        table.guestSessionNonce = crypto4.randomBytes(6).toString("hex");
        table.guestAccessEpoch = (table.guestAccessEpoch || 1) + 1;
        table.guestAccessLocked = false;
        table.guestCheckInRequest = null;
        table.approvedCheckInRequestId = null;
      }
    }
    ctx.schedulePersist();
    return true;
  };
  const addTable = (input) => {
    const nextNum = ctx.state.tables.reduce((max, t) => Math.max(max, t.number), 0) + 1;
    const cleanZone = input.zone?.trim() || ctx.state.tableZones[0] || "Main Hall";
    if (!ctx.state.tableZones.includes(cleanZone)) ctx.state.tableZones.push(cleanZone);
    const id = `T${nextNum}`;
    const newTable = {
      id,
      number: nextNum,
      label: `Table ${String(nextNum).padStart(2, "0")}`,
      seats: Math.max(2, Math.min(24, input.seats || 4)),
      zone: cleanZone,
      status: "free",
      assignedWaiterId: null,
      guestCount: 0,
      guestGroupLabel: "Available",
      seatedAt: null,
      vacatedAt: Date.now(),
      qrActive: true,
      currentSessionId: `sess-${id.toLowerCase()}-${Date.now().toString(36)}`,
      tablePin: generateTablePin(),
      guestSessionNonce: crypto4.randomBytes(6).toString("hex"),
      guestAccessEpoch: 1,
      guestAccessLocked: false,
      guestCheckInRequest: null,
      approvedCheckInRequestId: null,
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 0, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    };
    ctx.state.tables.push(newTable);
    ctx.schedulePersist();
    return newTable;
  };
  const addTableZone = (name) => {
    const clean = name.trim();
    if (!clean) return { ok: false, error: "Section name cannot be empty." };
    if (ctx.state.tableZones.some((z) => z.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, error: `Section "${clean}" already exists.` };
    }
    ctx.state.tableZones.push(clean);
    ctx.schedulePersist();
    return { ok: true, zones: ctx.state.tableZones };
  };
  const renameTableZone = (oldName, newName) => {
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();
    if (!cleanOld || !cleanNew) {
      return { ok: false, error: "Both existing and new section names are required." };
    }
    const idx = ctx.state.tableZones.findIndex((z) => z === cleanOld);
    if (idx === -1) return { ok: false, error: "Section not found." };
    if (cleanOld.toLowerCase() !== cleanNew.toLowerCase() && ctx.state.tableZones.some((z) => z.toLowerCase() === cleanNew.toLowerCase())) {
      return { ok: false, error: `Section "${cleanNew}" already exists.` };
    }
    ctx.state.tableZones[idx] = cleanNew;
    for (const t of ctx.state.tables) {
      if (t.zone === cleanOld) t.zone = cleanNew;
    }
    ctx.schedulePersist();
    return { ok: true, zones: ctx.state.tableZones };
  };
  const deleteTableZone = (name, moveToZone) => {
    const clean = name.trim();
    if (ctx.state.tableZones.length <= 1) {
      return { ok: false, error: "At least one table section must remain." };
    }
    const remaining = ctx.state.tableZones.filter((z) => z !== clean);
    if (remaining.length === ctx.state.tableZones.length) {
      return { ok: false, error: "Section not found." };
    }
    const fallback = moveToZone && remaining.includes(moveToZone) ? moveToZone : remaining[0];
    ctx.state.tableZones = remaining;
    for (const t of ctx.state.tables) {
      if (t.zone === clean) t.zone = fallback;
    }
    ctx.schedulePersist();
    return { ok: true, zones: ctx.state.tableZones };
  };
  const assignTablesZone = (input) => {
    const cleanZone = input.zone?.trim();
    if (!cleanZone) return { ok: false, error: "Target section name is required." };
    if (!ctx.state.tableZones.includes(cleanZone)) ctx.state.tableZones.push(cleanZone);
    let updatedCount = 0;
    if (Array.isArray(input.tableIds) && input.tableIds.length > 0) {
      const idSet = new Set(input.tableIds);
      for (const t of ctx.state.tables) {
        if (idSet.has(t.id)) {
          t.zone = cleanZone;
          updatedCount += 1;
        }
      }
    } else if (typeof input.fromNumber === "number" && typeof input.toNumber === "number") {
      const start = Math.min(input.fromNumber, input.toNumber);
      const end = Math.max(input.fromNumber, input.toNumber);
      for (const t of ctx.state.tables) {
        if (t.number >= start && t.number <= end) {
          t.zone = cleanZone;
          updatedCount += 1;
        }
      }
    } else {
      return { ok: false, error: "Provide a table range or table selection." };
    }
    if (updatedCount === 0) return { ok: false, error: "No matching tables found in that range." };
    ctx.schedulePersist();
    return { ok: true, updatedCount };
  };
  const setTotalTables = (targetCount, defaultZone) => {
    const target = Math.floor(Number(targetCount));
    if (Number.isNaN(target) || target < 1 || target > 500) {
      return { ok: false, error: "Total tables must be between 1 and 500." };
    }
    const zoneFallback = defaultZone?.trim() || ctx.state.tableZones[0] || "Main Hall";
    if (!ctx.state.tableZones.includes(zoneFallback)) ctx.state.tableZones.push(zoneFallback);
    const currentCount = ctx.state.tables.length;
    if (target > currentCount) {
      const existingNums = new Set(ctx.state.tables.map((t) => t.number));
      let added = 0;
      let num = 1;
      while (ctx.state.tables.length < target && num <= 1e3) {
        if (!existingNums.has(num)) {
          const id = `T${num}`;
          ctx.state.tables.push({
            id,
            number: num,
            label: `Table ${String(num).padStart(2, "0")}`,
            seats: num % 5 === 0 ? 6 : num % 2 === 0 ? 4 : 2,
            zone: zoneFallback,
            status: "free",
            assignedWaiterId: null,
            guestCount: 0,
            guestGroupLabel: "Available",
            seatedAt: null,
            vacatedAt: Date.now(),
            qrActive: true,
            currentSessionId: `sess-t${num}-1`,
            tablePin: generateTablePin(),
            guestSessionNonce: crypto4.randomBytes(6).toString("hex"),
            guestAccessEpoch: 1,
            guestAccessLocked: false,
            guestCheckInRequest: null,
            approvedCheckInRequestId: null,
            waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
            rewards: { points: 0, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
          });
          existingNums.add(num);
          added += 1;
        }
        num += 1;
      }
      if (added > 0) ctx.state.tables.sort((a, b) => a.number - b.number);
    } else if (target < currentCount) {
      const sortedDesc = [...ctx.state.tables].sort((a, b) => b.number - a.number);
      const toRemove = /* @__PURE__ */ new Set();
      let remaining = currentCount;
      for (const t of sortedDesc) {
        if (remaining <= target) break;
        const hasOrders = ctx.state.orders.some(
          (o) => o.tableId === t.id && o.sessionId === t.currentSessionId && o.status !== "rejected"
        );
        if (t.status === "free" && !hasOrders) {
          toRemove.add(t.id);
          remaining -= 1;
        }
      }
      if (toRemove.size > 0) ctx.state.tables = ctx.state.tables.filter((t) => !toRemove.has(t.id));
    }
    ctx.schedulePersist();
    return { ok: true, total: ctx.state.tables.length };
  };
  const transferOrMergeTable = (input) => {
    if (input.fromTableId === input.toTableId) {
      return { ok: false, error: "Source and target table cannot be the same." };
    }
    const fromTable = ctx.state.tables.find((t) => t.id === input.fromTableId);
    const toTable = ctx.state.tables.find((t) => t.id === input.toTableId);
    if (!fromTable || !toTable) return { ok: false, error: "Source or target table not found." };
    if (fromTable.status === "free") return { ok: false, error: `${fromTable.label} is already free.` };
    if (input.mode === "move" && toTable.status !== "free") {
      return { ok: false, error: `${toTable.label} is occupied. Use "Merge" to combine bills.` };
    }
    const activeOrders = ctx.state.orders.filter(
      (o) => o.tableId === fromTable.id && o.sessionId === fromTable.currentSessionId && o.status !== "rejected"
    );
    if (toTable.status === "free") {
      toTable.status = fromTable.status === "waiting_order" ? "waiting_order" : "occupied";
      toTable.seatedAt = fromTable.seatedAt || Date.now();
      toTable.vacatedAt = null;
      toTable.guestCount = Math.max(1, fromTable.guestCount || 2);
      toTable.guestGroupLabel = fromTable.guestGroupLabel || "Transferred Party";
      toTable.assignedWaiterId = toTable.assignedWaiterId || fromTable.assignedWaiterId;
    } else {
      toTable.guestCount = (toTable.guestCount || 0) + (fromTable.guestCount || 0);
      if (fromTable.guestGroupLabel && !toTable.guestGroupLabel.includes(fromTable.guestGroupLabel)) {
        toTable.guestGroupLabel = `${toTable.guestGroupLabel} + ${fromTable.guestGroupLabel}`.slice(0, 60);
      }
      if (fromTable.status === "waiting_order") toTable.status = "waiting_order";
    }
    for (const ord of activeOrders) {
      ord.tableId = toTable.id;
      ord.tableLabel = toTable.label;
      ord.sessionId = toTable.currentSessionId;
    }
    fromTable.status = "free";
    fromTable.seatedAt = null;
    fromTable.vacatedAt = Date.now();
    fromTable.guestCount = 0;
    fromTable.guestGroupLabel = "Available";
    fromTable.waiterCall = { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null };
    fromTable.currentSessionId = `sess-${fromTable.id.toLowerCase()}-${Date.now().toString(36)}`;
    fromTable.tablePin = generateTablePin();
    fromTable.guestSessionNonce = crypto4.randomBytes(6).toString("hex");
    fromTable.guestAccessEpoch = (fromTable.guestAccessEpoch || 1) + 1;
    fromTable.guestAccessLocked = false;
    fromTable.guestCheckInRequest = null;
    fromTable.approvedCheckInRequestId = null;
    ctx.schedulePersist();
    return { ok: true, movedOrders: activeOrders.length };
  };
  const createDirectOrder = (input) => {
    if (!Array.isArray(input.items) || input.items.length === 0) {
      return { ok: false, error: "Add at least one menu dish or deal." };
    }
    const orderType = input.orderType === "delivery" ? "delivery" : "takeaway";
    const cleanName = String(input.customerName || "").trim() || (orderType === "delivery" ? "Delivery Customer" : "Walk-in Parcel");
    const cleanPhone = String(input.customerPhone || "").trim();
    const cleanAddress = orderType === "delivery" ? String(input.deliveryAddress || "").trim() : void 0;
    if (orderType === "delivery" && !cleanAddress) {
      return { ok: false, error: "Delivery address is required for Home Delivery." };
    }
    const built = buildOrderItemsFromCart(ctx, input.items, 30);
    if (!built.ok) return built;
    if (built.orderItems.length === 0) return { ok: false, error: "No valid dishes in order." };
    const tokenSeq = ctx.state.nextTokenSeq || 203;
    ctx.state.nextTokenSeq = tokenSeq + 1;
    const tokenNumber = orderType === "delivery" ? `DL-${tokenSeq}` : `TK-${tokenSeq}`;
    const orderNumber = `#${ctx.state.nextOrderSeq}`;
    ctx.state.nextOrderSeq += 1;
    const rider = input.riderId ? (ctx.state.riders || []).find((r) => r.id === input.riderId) : void 0;
    if (rider && orderType === "delivery") rider.status = "on_delivery";
    const now = Date.now();
    const allPreMade = built.orderItems.every((i) => i.status === "ready");
    const branch = ctx.getActiveBranch();
    const deliveryFee = orderType === "delivery" ? Math.max(0, Math.round(Number(input.deliveryFee ?? 100))) : 0;
    const order = {
      id: `ord-${tokenSeq}-${crypto4.randomUUID().slice(0, 4)}`,
      orderNumber,
      orderType,
      source: "pos",
      tokenNumber,
      tableId: orderType === "delivery" ? "DELIVERY" : "TAKEAWAY",
      tableLabel: `${orderType === "delivery" ? "Delivery" : "Takeaway"} #${tokenNumber} \xB7 ${cleanName}`,
      sessionId: `${orderType}-${tokenSeq}`,
      items: built.orderItems,
      status: allPreMade ? "ready" : "in_kitchen",
      createdAt: now,
      acceptedAt: now,
      readyAt: allPreMade ? now : null,
      pickedUpAt: null,
      completedAt: allPreMade ? now : null,
      acceptedByStaffId: input.staffId,
      subtotal: built.subtotal,
      discountTotal: built.discountTotal,
      total: Math.max(0, built.subtotal - built.discountTotal),
      customerName: cleanName,
      customerPhone: cleanPhone || void 0,
      deliveryAddress: cleanAddress,
      deliveryFee,
      deliveryStatus: orderType === "delivery" ? "pending" : void 0,
      riderId: rider?.id || null,
      riderName: rider?.name || null,
      branchId: branch.id,
      branchName: branch.name,
      paidAt: null,
      receiptNumber: null
    };
    const staffMember = ctx.getStaffById(input.staffId);
    if (staffMember) staffMember.ordersHandled += 1;
    deductOrderRecipeInventory(ctx, order, `${staffMember?.name ?? "POS"} (${tokenNumber})`, now);
    if (cleanPhone) {
      if (!Array.isArray(ctx.state.customers)) ctx.state.customers = [];
      const norm = cleanPhone.replace(/[^0-9]/g, "");
      const existingCust = ctx.state.customers.find(
        (c) => c.phone.replace(/[^0-9]/g, "") === norm && norm.length >= 6
      );
      if (!existingCust) {
        ctx.state.customers.unshift({
          id: `cust-${crypto4.randomUUID().slice(0, 6)}`,
          name: cleanName,
          phone: cleanPhone,
          address: cleanAddress,
          visitCount: 0,
          totalSpent: 0,
          loyaltyPoints: 0,
          createdAt: now
        });
      } else if (cleanAddress && !existingCust.address) {
        existingCust.address = cleanAddress;
      }
    }
    ctx.state.orders.unshift(order);
    ctx.schedulePersist();
    return { ok: true, order };
  };
  const updateOrderDelivery = (orderId, patch) => {
    const order = ctx.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: "Order not found." };
    if (patch.riderId !== void 0) {
      if (order.riderId && order.riderId !== patch.riderId) {
        const oldRider = (ctx.state.riders || []).find((r) => r.id === order.riderId);
        if (oldRider && oldRider.status === "on_delivery") oldRider.status = "available";
      }
      if (!patch.riderId) {
        order.riderId = null;
        order.riderName = null;
      } else {
        const newRider = (ctx.state.riders || []).find((r) => r.id === patch.riderId);
        if (!newRider) return { ok: false, error: "Rider not found." };
        order.riderId = newRider.id;
        order.riderName = newRider.name;
        if (order.deliveryStatus !== "delivered") newRider.status = "on_delivery";
      }
    }
    if (patch.deliveryStatus) {
      const prev = order.deliveryStatus;
      order.deliveryStatus = patch.deliveryStatus;
      const assigned = order.riderId ? (ctx.state.riders || []).find((r) => r.id === order.riderId) : void 0;
      if (patch.deliveryStatus === "out_for_delivery" && assigned) {
        assigned.status = "on_delivery";
      } else if (patch.deliveryStatus === "delivered") {
        if (order.status !== "served") {
          order.status = "served";
          order.completedAt = order.completedAt || Date.now();
          for (const it of order.items) it.status = "served";
        }
        if (assigned) {
          assigned.status = "available";
          if (prev !== "delivered") assigned.deliveriesCompleted += 1;
        }
      }
    }
    if (typeof patch.deliveryFee === "number" && Number.isFinite(patch.deliveryFee) && patch.deliveryFee >= 0) {
      order.deliveryFee = Math.round(patch.deliveryFee);
    }
    ctx.schedulePersist();
    return { ok: true, order };
  };
  const upsertRider = (input) => {
    if (!Array.isArray(ctx.state.riders)) ctx.state.riders = [];
    const name = String(input.name || "").trim();
    if (!name) return { ok: false, error: "Rider name is required." };
    if (input.id) {
      const existing = ctx.state.riders.find((r) => r.id === input.id);
      if (!existing) return { ok: false, error: "Rider not found." };
      existing.name = name;
      existing.phone = String(input.phone || existing.phone).trim();
      existing.vehicleNumber = String(input.vehicleNumber || existing.vehicleNumber).trim().toUpperCase();
      if (input.status) existing.status = input.status;
      ctx.schedulePersist();
      return { ok: true, rider: existing };
    }
    const created = {
      id: `rid-${crypto4.randomUUID().slice(0, 6)}`,
      name,
      phone: String(input.phone || "").trim() || "+92 300 0000000",
      vehicleNumber: String(input.vehicleNumber || "").trim().toUpperCase() || "LHR-NEW",
      status: input.status || "available",
      deliveriesCompleted: 0
    };
    ctx.state.riders.unshift(created);
    ctx.schedulePersist();
    return { ok: true, rider: created };
  };
  const sendGuestMessage = (input) => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: "Table not found." };
    const cleanText = String(input.message || "").trim().slice(0, 280);
    if (!cleanText) return { ok: false, error: "Message cannot be empty." };
    const staff = ctx.getStaffById(input.staffId);
    if (!staff) return { ok: false, error: "Staff member not found." };
    const linkedOrder = input.orderId ? ctx.state.orders.find((o) => o.id === input.orderId && o.tableId === table.id) : void 0;
    if (!Array.isArray(ctx.state.guestMessages)) ctx.state.guestMessages = [];
    const msg = {
      id: `gmsg-${crypto4.randomUUID().slice(0, 8)}`,
      tableId: table.id,
      tableLabel: table.label,
      sessionId: table.currentSessionId,
      orderId: linkedOrder?.id || null,
      orderNumber: linkedOrder?.orderNumber || null,
      senderStaffId: staff.id,
      senderName: staff.name,
      senderRole: staff.role,
      message: cleanText,
      createdAt: Date.now(),
      readByGuest: false,
      readAt: null
    };
    ctx.state.guestMessages.unshift(msg);
    if (ctx.state.guestMessages.length > 250) {
      ctx.state.guestMessages = ctx.state.guestMessages.slice(0, 250);
    }
    ctx.schedulePersist();
    return { ok: true, guestMessage: msg };
  };
  const markGuestMessagesRead = (tableId) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    if (!Array.isArray(ctx.state.guestMessages)) return true;
    const now = Date.now();
    let changed = false;
    for (const m of ctx.state.guestMessages) {
      if (m.tableId === table.id && m.sessionId === table.currentSessionId && !m.readByGuest) {
        m.readByGuest = true;
        m.readAt = now;
        changed = true;
      }
    }
    if (changed) ctx.schedulePersist();
    return true;
  };
  const unlockGuestWithPin = (tableId, pin) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: "Table not found." };
    if (table.guestAccessLocked) {
      return {
        ok: false,
        error: "QR access on this table is locked by staff. Ask your waiter to unlock it."
      };
    }
    const cleanPin = String(pin || "").trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      return { ok: false, error: "Enter the 4-digit Table Code shown by your waiter." };
    }
    if (cleanPin !== String(table.tablePin || "")) {
      return {
        ok: false,
        error: "Incorrect 4-digit Table Code. Check with your waiter at the restaurant."
      };
    }
    if (table.status === "free") {
      table.status = "occupied";
      table.seatedAt = Date.now();
      table.vacatedAt = null;
      table.guestCount = Math.max(1, table.guestCount || 2);
      table.guestGroupLabel = table.guestGroupLabel === "Available" ? "Walk-in Guests" : table.guestGroupLabel;
    }
    table.guestSessionNonce = table.guestSessionNonce || crypto4.randomBytes(6).toString("hex");
    table.guestCheckInRequest = null;
    table.approvedCheckInRequestId = null;
    ctx.schedulePersist();
    return {
      ok: true,
      table,
      sessionId: table.currentSessionId,
      accessNonce: table.guestSessionNonce
    };
  };
  const requestGuestCheckIn = (tableId, guestCount) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: "Table not found." };
    if (table.guestAccessLocked) {
      return { ok: false, error: "QR ordering on this table is currently locked by staff." };
    }
    const requestId = crypto4.randomBytes(12).toString("hex");
    const cleanGuests = typeof guestCount === "number" && Number.isFinite(guestCount) && guestCount > 0 ? Math.min(20, Math.round(guestCount)) : void 0;
    table.guestCheckInRequest = {
      requestId,
      guestCount: cleanGuests,
      requestedAt: Date.now(),
      status: "pending"
    };
    table.approvedCheckInRequestId = null;
    ctx.schedulePersist();
    return { ok: true, requestId };
  };
  const decideGuestCheckIn = (tableId, approve) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: "Table not found." };
    if (approve) {
      if (table.status === "free") {
        table.status = "occupied";
        table.seatedAt = Date.now();
        table.vacatedAt = null;
        table.guestCount = table.guestCheckInRequest?.guestCount || Math.max(1, table.guestCount || 2);
        table.guestGroupLabel = table.guestGroupLabel === "Available" ? "Walk-in Guests" : table.guestGroupLabel;
      }
      table.guestAccessLocked = false;
      table.guestSessionNonce = table.guestSessionNonce || crypto4.randomBytes(6).toString("hex");
      if (table.guestCheckInRequest?.requestId) {
        table.approvedCheckInRequestId = table.guestCheckInRequest.requestId;
        table.guestCheckInRequest = {
          ...table.guestCheckInRequest,
          status: "approved"
        };
      } else {
        table.guestCheckInRequest = null;
        table.approvedCheckInRequestId = null;
      }
    } else {
      table.approvedCheckInRequestId = null;
      table.guestCheckInRequest = {
        requestedAt: table.guestCheckInRequest?.requestedAt || Date.now(),
        guestCount: table.guestCheckInRequest?.guestCount,
        status: "declined"
      };
    }
    ctx.schedulePersist();
    return { ok: true, approved: approve };
  };
  const claimApprovedGuestCheckIn = (tableId, requestId) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: "Table not found." };
    if (table.status === "free" || table.guestAccessLocked) {
      return { ok: false, error: "Table session is not active." };
    }
    if (!requestId || !table.approvedCheckInRequestId || table.approvedCheckInRequestId !== requestId) {
      return { ok: false, error: "Activation request was not approved or was already claimed." };
    }
    table.guestSessionNonce = table.guestSessionNonce || crypto4.randomBytes(6).toString("hex");
    table.approvedCheckInRequestId = null;
    table.guestCheckInRequest = null;
    ctx.schedulePersist();
    return {
      ok: true,
      table,
      sessionId: table.currentSessionId,
      accessNonce: table.guestSessionNonce
    };
  };
  const rotateTableAccess = (tableId, options) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: "Table not found." };
    if (options?.unlock) {
      table.guestAccessLocked = false;
      if (table.status === "free") {
        table.status = "occupied";
        table.seatedAt = Date.now();
        table.vacatedAt = null;
        table.guestCount = Math.max(1, table.guestCount || 2);
        table.guestGroupLabel = "Walk-in Guests";
      }
    } else {
      table.tablePin = generateTablePin();
      table.guestSessionNonce = crypto4.randomBytes(6).toString("hex");
      table.guestAccessEpoch = (table.guestAccessEpoch || 1) + 1;
      table.guestAccessLocked = Boolean(options?.lockOnly);
      table.guestCheckInRequest = null;
      table.approvedCheckInRequestId = null;
    }
    ctx.schedulePersist();
    return {
      ok: true,
      tablePin: table.tablePin || "0000",
      locked: Boolean(table.guestAccessLocked)
    };
  };
  const setRequireTableSessionLock = (enabled) => {
    ctx.state.settings.requireTableSessionLock = Boolean(enabled);
    ctx.schedulePersist();
    return Boolean(ctx.state.settings.requireTableSessionLock);
  };
  const verifyGuestTableSession = (tableId, sessionId, accessNonce) => {
    const table = ctx.state.tables.find((t) => t.id === tableId);
    if (!table) return false;
    if (table.status === "free" || table.guestAccessLocked) return false;
    return table.currentSessionId === sessionId && Boolean(table.guestSessionNonce) && table.guestSessionNonce === accessNonce;
  };
  return {
    setKdsTargetMinutes,
    placeGuestOrder,
    acceptOrder,
    rejectOrder,
    advanceOrderItemStatus,
    assignOrderItemChef,
    bumpOrderTicket,
    markOrderPickedUpByWaiter,
    callWaiter,
    markWaiterArrived,
    confirmWaiterArrival,
    claimTablesForWaiter,
    updateTable,
    addTable,
    addTableZone,
    renameTableZone,
    deleteTableZone,
    assignTablesZone,
    setTotalTables,
    transferOrMergeTable,
    createDirectOrder,
    updateOrderDelivery,
    upsertRider,
    sendGuestMessage,
    markGuestMessagesRead,
    unlockGuestWithPin,
    requestGuestCheckIn,
    decideGuestCheckIn,
    claimApprovedGuestCheckIn,
    rotateTableAccess,
    setRequireTableSessionLock,
    verifyGuestTableSession
  };
}

// server/store/inventoryService.ts
import crypto5 from "crypto";
function syncMenuAvailabilityForIngredientHelper(ctx, ingredientId, nextQty) {
  if (nextQty > 0) {
    for (const dish of ctx.state.menu) {
      const usesIt = dish.recipe.some((r) => r.ingredientId === ingredientId);
      if (usesIt) {
        const allOk = dish.recipe.every((r) => {
          const ing = ctx.state.inventory.find((x) => x.id === r.ingredientId);
          return ing ? ing.quantity > 0 : true;
        });
        if (allOk) dish.available = true;
      }
    }
  } else {
    for (const dish of ctx.state.menu) {
      if (dish.recipe.some((r) => r.ingredientId === ingredientId)) {
        dish.available = false;
      }
    }
  }
}
function createInventoryService(ctx) {
  const adjustInventory = (ingredientId, delta, reason, actorName) => {
    const item = ctx.state.inventory.find((i) => i.id === ingredientId);
    if (!item) return false;
    const prevQty = item.quantity;
    const nextQty = Math.max(0, Number((item.quantity + delta).toFixed(2)));
    const actualDelta = Number((nextQty - prevQty).toFixed(2));
    item.quantity = nextQty;
    item.lastUpdatedAt = Date.now();
    if (actualDelta >= 0) {
      if (reason === "Restock" || reason === "Stock IN (Purchase)") {
        item.lastRestockedAt = Date.now();
      }
      item.totalInQty = Number(((item.totalInQty || 0) + actualDelta).toFixed(2));
      item.totalInAmount = Math.round((item.totalInAmount || 0) + actualDelta * item.unitCost);
    } else {
      const outQty = Math.abs(actualDelta);
      item.totalOutQty = Number(((item.totalOutQty || 0) + outQty).toFixed(2));
      item.totalOutAmount = Math.round((item.totalOutAmount || 0) + outQty * item.unitCost);
    }
    ctx.state.inventoryLogs.unshift({
      id: `ilog-${crypto5.randomUUID().slice(0, 8)}`,
      ingredientId: item.id,
      ingredientName: item.name,
      unit: item.unit,
      direction: actualDelta >= 0 ? "in" : "out",
      delta: actualDelta,
      previousQuantity: prevQty,
      newQuantity: nextQty,
      unitCost: item.unitCost,
      totalValue: Math.round(Math.abs(actualDelta) * item.unitCost),
      reason,
      actorName,
      createdAt: Date.now()
    });
    ctx.syncMenuAvailabilityForIngredient(ingredientId, nextQty);
    ctx.schedulePersist();
    return true;
  };
  const upsertInventoryItem = (input, actorName) => {
    const cleanName = String(input.name || "").trim();
    const cleanUnit = String(input.unit || "").trim().slice(0, 24);
    const cleanCategory = String(input.category || "Dry Goods").trim() || "Dry Goods";
    if (!cleanName) return { ok: false, error: "Item name is required." };
    if (!cleanUnit) {
      return { ok: false, error: "Unit is required (e.g. kg, L, pcs, dozen, bundle)." };
    }
    const parLevel = Math.max(0, Number(Number(input.parLevel || 0).toFixed(2)));
    const unitCost = Math.max(0, Number(Number(input.unitCost || 0).toFixed(2)));
    const quantity = Math.max(0, Number(Number(input.quantity ?? 0).toFixed(2)));
    const now = Date.now();
    if (input.id) {
      const existing = ctx.state.inventory.find((i) => i.id === input.id);
      if (!existing) return { ok: false, error: "Inventory item not found." };
      const prevQty = existing.quantity;
      existing.name = cleanName;
      existing.urduName = input.urduName?.trim() || existing.urduName || void 0;
      existing.sku = input.sku?.trim() || existing.sku;
      existing.category = cleanCategory;
      existing.unit = cleanUnit;
      existing.parLevel = parLevel;
      existing.unitCost = unitCost;
      existing.supplier = input.supplier?.trim() || existing.supplier || "General Market";
      existing.notes = input.notes?.trim() || void 0;
      existing.lastUpdatedAt = now;
      if (typeof input.quantity === "number" && !Number.isNaN(input.quantity) && quantity !== prevQty) {
        const diff = Number((quantity - prevQty).toFixed(2));
        existing.quantity = quantity;
        if (diff > 0) {
          existing.totalInQty = Number(((existing.totalInQty || 0) + diff).toFixed(2));
          existing.totalInAmount = Math.round((existing.totalInAmount || 0) + diff * unitCost);
          existing.lastRestockedAt = now;
        } else {
          const absDiff = Math.abs(diff);
          existing.totalOutQty = Number(((existing.totalOutQty || 0) + absDiff).toFixed(2));
          existing.totalOutAmount = Math.round((existing.totalOutAmount || 0) + absDiff * unitCost);
        }
        ctx.state.inventoryLogs.unshift({
          id: `ilog-${crypto5.randomUUID().slice(0, 8)}`,
          ingredientId: existing.id,
          ingredientName: existing.name,
          unit: existing.unit,
          direction: diff >= 0 ? "in" : "out",
          delta: diff,
          previousQuantity: prevQty,
          newQuantity: quantity,
          unitCost,
          totalValue: Math.round(Math.abs(diff) * unitCost),
          reason: "Audit Adjustment",
          note: "Item settings / balance updated",
          actorName,
          createdAt: now
        });
        ctx.syncMenuAvailabilityForIngredient(existing.id, quantity);
      }
      ctx.schedulePersist();
      return { ok: true, item: existing };
    }
    const prefix = cleanCategory.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "STR";
    const seq = 100 + ctx.state.inventory.length + Math.floor(Math.random() * 90);
    const created = {
      id: `ing-${crypto5.randomUUID().slice(0, 8)}`,
      name: cleanName,
      urduName: input.urduName?.trim() || void 0,
      sku: input.sku?.trim() || `${prefix}-${seq}`,
      category: cleanCategory,
      quantity,
      unit: cleanUnit,
      parLevel,
      unitCost,
      supplier: input.supplier?.trim() || "Local Market",
      notes: input.notes?.trim() || void 0,
      totalInQty: quantity,
      totalOutQty: 0,
      totalInAmount: Math.round(quantity * unitCost),
      totalOutAmount: 0,
      lastRestockedAt: now,
      lastUpdatedAt: now
    };
    ctx.state.inventory.unshift(created);
    if (quantity > 0) {
      ctx.state.inventoryLogs.unshift({
        id: `ilog-${crypto5.randomUUID().slice(0, 8)}`,
        ingredientId: created.id,
        ingredientName: created.name,
        unit: created.unit,
        direction: "in",
        delta: quantity,
        previousQuantity: 0,
        newQuantity: quantity,
        unitCost,
        totalValue: Math.round(quantity * unitCost),
        reason: "Stock IN (Purchase)",
        supplierOrParty: created.supplier,
        note: "Opening stock added",
        actorName,
        createdAt: now
      });
    }
    ctx.schedulePersist();
    return { ok: true, item: created };
  };
  const recordInventoryTransaction = (input, actorName) => {
    const item = ctx.state.inventory.find((i) => i.id === input.ingredientId);
    if (!item) return { ok: false, error: "Inventory item not found." };
    const qty = Number(Number(input.qty || 0).toFixed(2));
    if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: "Quantity must be greater than 0." };
    if (input.direction === "out" && qty > item.quantity) {
      return {
        ok: false,
        error: `Cannot Stock OUT ${qty} ${item.unit} \u2014 only ${item.quantity} ${item.unit} available in stock.`
      };
    }
    const effectiveRate = typeof input.unitCost === "number" && !Number.isNaN(input.unitCost) && input.unitCost >= 0 ? Number(input.unitCost.toFixed(2)) : item.unitCost;
    const prevQty = item.quantity;
    const delta = input.direction === "in" ? qty : -qty;
    const nextQty = Math.max(0, Number((prevQty + delta).toFixed(2)));
    const amount = Math.round(qty * effectiveRate);
    const now = Date.now();
    item.quantity = nextQty;
    item.lastUpdatedAt = now;
    if (input.direction === "in") {
      if (effectiveRate > 0) item.unitCost = effectiveRate;
      if (input.supplierOrParty?.trim()) item.supplier = input.supplierOrParty.trim();
      item.lastRestockedAt = now;
      item.totalInQty = Number(((item.totalInQty || 0) + qty).toFixed(2));
      item.totalInAmount = Math.round((item.totalInAmount || 0) + amount);
    } else {
      item.totalOutQty = Number(((item.totalOutQty || 0) + qty).toFixed(2));
      item.totalOutAmount = Math.round((item.totalOutAmount || 0) + amount);
    }
    const safeReason = input.reason || (input.direction === "in" ? "Stock IN (Purchase)" : "Stock OUT (Kitchen Use)");
    ctx.state.inventoryLogs.unshift({
      id: `ilog-${crypto5.randomUUID().slice(0, 8)}`,
      ingredientId: item.id,
      ingredientName: item.name,
      unit: item.unit,
      direction: input.direction,
      delta,
      previousQuantity: prevQty,
      newQuantity: nextQty,
      unitCost: effectiveRate,
      totalValue: amount,
      reason: safeReason,
      supplierOrParty: input.supplierOrParty?.trim() || void 0,
      note: input.note?.trim() || void 0,
      actorName,
      createdAt: now
    });
    ctx.syncMenuAvailabilityForIngredient(item.id, nextQty);
    ctx.schedulePersist();
    return { ok: true, item, alertTriggered: nextQty <= item.parLevel };
  };
  const deleteInventoryItem = (ingredientId) => {
    const idx = ctx.state.inventory.findIndex((i) => i.id === ingredientId);
    if (idx === -1) return false;
    ctx.state.inventory.splice(idx, 1);
    for (const dish of ctx.state.menu) {
      if (Array.isArray(dish.recipe)) {
        dish.recipe = dish.recipe.filter((r) => r.ingredientId !== ingredientId);
      }
    }
    ctx.schedulePersist();
    return true;
  };
  return {
    adjustInventory,
    upsertInventoryItem,
    recordInventoryTransaction,
    deleteInventoryItem
  };
}

// server/store/menuAndReviewsService.ts
import crypto6 from "crypto";
function createMenuAndReviewsService(ctx) {
  const upsertMenuItem = (input) => {
    const resolvedChef = input.chefId ? ctx.getStaffById(input.chefId) : void 0;
    const chefId = input.chefId ?? resolvedChef?.id ?? null;
    const chefName = resolvedChef?.name ?? input.chefName ?? null;
    const sanitizedPrepMode = input.prepMode === "pre_made" ? "pre_made" : input.prepMode === "cook_to_order" ? "cook_to_order" : void 0;
    if (input.id) {
      const existing = ctx.state.menu.find((m) => m.id === input.id);
      if (existing) {
        Object.assign(existing, input, {
          chefId,
          chefName,
          prepMode: sanitizedPrepMode ?? existing.prepMode ?? "cook_to_order"
        });
        ctx.schedulePersist();
        return existing;
      }
    }
    const price = Number(input.price || 180);
    const created = {
      id: `menu-${crypto6.randomUUID().slice(0, 6)}`,
      name: input.name?.trim() || "Chef Special",
      category: input.category || "Starters",
      price,
      description: input.description?.trim() || "Prepared fresh to order.",
      spiceLevel: input.spiceLevel ?? 1,
      allergens: input.allergens || [],
      sizes: input.sizes || {
        S: Math.round(price * 0.8),
        M: price,
        L: Math.round(price * 1.3)
      },
      deal: input.deal ?? null,
      station: input.station || "Main",
      chefId,
      chefName,
      available: input.available ?? true,
      prepMinutes: input.prepMinutes ?? (sanitizedPrepMode === "pre_made" ? 3 : 12),
      prepMode: sanitizedPrepMode || "cook_to_order",
      recipe: input.recipe || []
    };
    ctx.state.menu.unshift(created);
    ctx.schedulePersist();
    return created;
  };
  const upsertDeal = (input) => {
    const items = Array.isArray(input.items) ? input.items.filter((i) => i.menuItemId && i.qty > 0) : [];
    const computedOriginal = items.reduce((sum, bi) => {
      const dish = ctx.state.menu.find((m) => m.id === bi.menuItemId);
      if (!dish) return sum;
      const sz = bi.size && ["S", "M", "L"].includes(bi.size) ? bi.size : "M";
      return sum + (dish.sizes[sz] ?? dish.price) * bi.qty;
    }, 0);
    const originalPrice = Number(input.originalPrice || computedOriginal || 500);
    const dealPrice = Math.max(1, Number(input.dealPrice || Math.round(originalPrice * 0.8)));
    const pctOff = originalPrice > dealPrice ? Math.round((originalPrice - dealPrice) / originalPrice * 100) : 0;
    if (input.id) {
      const existing = ctx.state.deals.find((d) => d.id === input.id);
      if (existing) {
        Object.assign(existing, {
          ...input,
          items: items.length > 0 ? items : existing.items,
          originalPrice,
          dealPrice,
          badge: input.badge?.trim() || (pctOff > 0 ? `Save ${pctOff}%` : existing.badge)
        });
        ctx.schedulePersist();
        return existing;
      }
    }
    const firstDishImage = items.length > 0 ? ctx.state.menu.find((m) => m.id === items[0].menuItemId)?.imageUrl : void 0;
    const autoDescription = items.map((bi) => {
      const dish = ctx.state.menu.find((m) => m.id === bi.menuItemId);
      return dish ? `${bi.qty}x ${dish.name}` : "";
    }).filter(Boolean).join(" + ");
    const created = {
      id: `deal-${crypto6.randomUUID().slice(0, 6)}`,
      title: input.title?.trim() || "Special Combo Deal",
      urduTitle: input.urduTitle?.trim() || void 0,
      description: input.description?.trim() || autoDescription || "Special restaurant combo meal.",
      urduDescription: input.urduDescription?.trim() || void 0,
      badge: input.badge?.trim() || (pctOff > 0 ? `Save ${pctOff}%` : "Special Deal"),
      items,
      originalPrice,
      dealPrice,
      imageUrl: input.imageUrl?.trim() || firstDishImage,
      active: input.active ?? true,
      featured: input.featured ?? true
    };
    ctx.state.deals.unshift(created);
    ctx.schedulePersist();
    return created;
  };
  const deleteDeal = (dealId) => {
    const before = ctx.state.deals.length;
    ctx.state.deals = ctx.state.deals.filter((d) => d.id !== dealId);
    if (ctx.state.deals.length === before) return false;
    ctx.schedulePersist();
    return true;
  };
  const submitWaiterReview = (input) => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: "Table not found." };
    const waiter = ctx.getStaffById(input.waiterId) || ctx.state.staff.find((s) => s.role === "waiter") || ctx.state.staff[0];
    if (!waiter) return { ok: false, error: "Waiter not found." };
    const review = {
      id: `wrev-${crypto6.randomUUID().slice(0, 8)}`,
      waiterId: waiter.id,
      waiterName: waiter.name,
      tableId: table.id,
      tableLabel: table.label,
      rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
      comment: String(input.comment || "").trim().slice(0, 280),
      suggestion: String(input.suggestion || "").trim().slice(0, 280) || void 0,
      createdAt: Date.now()
    };
    ctx.state.waiterReviews.unshift(review);
    if (ctx.state.waiterReviews.length > 500) {
      ctx.state.waiterReviews = ctx.state.waiterReviews.slice(0, 500);
    }
    waiter.reviewsCount = (waiter.reviewsCount || 0) + 1;
    table.rewards.points += 15;
    ctx.schedulePersist();
    return { ok: true, review };
  };
  const submitChefReview = (input) => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: "Table not found." };
    const chef = ctx.getStaffById(input.chefId) || ctx.state.staff.find((s) => s.role === "chef") || ctx.state.staff[0];
    if (!chef) return { ok: false, error: "Chef not found." };
    const dish = input.dishId ? ctx.state.menu.find((m) => m.id === input.dishId) : void 0;
    const review = {
      id: `crev-${crypto6.randomUUID().slice(0, 8)}`,
      chefId: chef.id,
      chefName: chef.name,
      dishId: dish?.id || null,
      dishName: dish?.name || null,
      tableId: table.id,
      tableLabel: table.label,
      rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
      comment: String(input.comment || "").trim().slice(0, 280),
      suggestion: String(input.suggestion || "").trim().slice(0, 280) || void 0,
      createdAt: Date.now()
    };
    if (!Array.isArray(ctx.state.chefReviews)) ctx.state.chefReviews = [];
    ctx.state.chefReviews.unshift(review);
    if (ctx.state.chefReviews.length > 500) {
      ctx.state.chefReviews = ctx.state.chefReviews.slice(0, 500);
    }
    chef.reviewsCount = (chef.reviewsCount || 0) + 1;
    table.rewards.points += 15;
    ctx.schedulePersist();
    return { ok: true, review };
  };
  const submitUnifiedGuestReview = (input) => {
    const table = ctx.state.tables.find((t) => t.id === input.tableId);
    if (!table) return { ok: false, error: "Table not found." };
    let submittedCount = 0;
    if (input.restaurant && input.restaurant.rating > 0) {
      if (!Array.isArray(ctx.state.restaurantFeedbacks)) ctx.state.restaurantFeedbacks = [];
      ctx.state.restaurantFeedbacks.unshift({
        id: `rfb-${crypto6.randomUUID().slice(0, 8)}`,
        tableId: table.id,
        tableLabel: table.label,
        rating: Math.max(1, Math.min(5, Math.round(Number(input.restaurant.rating) || 5))),
        comment: String(input.restaurant.comment || "").trim().slice(0, 320),
        suggestion: String(input.restaurant.suggestion || "").trim().slice(0, 320) || void 0,
        createdAt: Date.now()
      });
      if (ctx.state.restaurantFeedbacks.length > 500) {
        ctx.state.restaurantFeedbacks = ctx.state.restaurantFeedbacks.slice(0, 500);
      }
      submittedCount += 1;
    }
    if (input.chef && input.chef.chefId) {
      const res = submitChefReview({
        tableId: table.id,
        chefId: input.chef.chefId,
        dishId: input.chef.dishId,
        rating: input.chef.rating,
        comment: input.chef.comment,
        suggestion: input.chef.suggestion
      });
      if (res.ok) submittedCount += 1;
    }
    if (input.waiter && input.waiter.waiterId) {
      const res = submitWaiterReview({
        tableId: table.id,
        waiterId: input.waiter.waiterId,
        rating: input.waiter.rating,
        comment: input.waiter.comment,
        suggestion: input.waiter.suggestion
      });
      if (res.ok) submittedCount += 1;
    }
    if (submittedCount === 0) {
      return { ok: false, error: "Please rate at least one section (Restaurant, Chef, or Waiter)." };
    }
    ctx.schedulePersist();
    return { ok: true, submittedCount };
  };
  const submitReview = (paymentId, rating, comment) => {
    const payment = ctx.state.payments.find((p) => p.id === paymentId);
    if (!payment) return false;
    payment.review = {
      rating: Math.max(1, Math.min(5, Math.round(rating))),
      comment: comment.trim().slice(0, 300),
      createdAt: Date.now()
    };
    ctx.schedulePersist();
    return true;
  };
  return {
    upsertMenuItem,
    upsertDeal,
    deleteDeal,
    submitWaiterReview,
    submitChefReview,
    submitUnifiedGuestReview,
    submitReview
  };
}

// server/store/persistence.ts
import crypto8 from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

// server/store/seed/staffSeed.ts
function createDefaultRolePermissions() {
  return {
    owner: [
      "floor:view",
      "floor:manage",
      "orders:accept",
      "kds:view",
      "kds:bump",
      "menu:view",
      "menu:edit",
      "inventory:view",
      "inventory:adjust",
      "analytics:view",
      "billing:pay",
      "billing:discount",
      "reservations:manage",
      "rbac:manage"
    ],
    manager: [
      "floor:view",
      "floor:manage",
      "orders:accept",
      "kds:view",
      "kds:bump",
      "menu:view",
      "menu:edit",
      "inventory:view",
      "inventory:adjust",
      "analytics:view",
      "billing:pay",
      "billing:discount",
      "reservations:manage"
    ],
    waiter: [
      "floor:view",
      "floor:manage",
      "orders:accept",
      "menu:view",
      "billing:pay",
      "reservations:manage"
    ],
    chef: ["kds:view", "kds:bump", "menu:view", "inventory:view"],
    cashier: [
      "floor:view",
      "menu:view",
      "billing:pay",
      "billing:discount",
      "analytics:view"
    ]
  };
}
function createInitialStaff() {
  return [
    {
      id: "st-owner",
      employeeCode: "SG-OWN-101",
      name: "Hamza Tariq",
      fatherName: "Tariq Mehmood",
      gender: "male",
      role: "owner",
      email: "hamza@spicegarden.pk",
      phone: "+92 300 4112233",
      address: "House 14-B, Gulberg III, Lahore",
      emergencyContactName: "Tariq Mehmood (Father)",
      emergencyPhone: "+92 300 4112200",
      cnic: "35202-4411223-1",
      bloodGroup: "O+",
      joiningDate: "2024-01-10",
      photoUrl: null,
      dutyInTime: "09:00",
      dutyOutTime: "22:00",
      weeklyOffDay: "None",
      assignedDutyZone: "All Sections",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Executive Supervision & Approvals",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 42,
      avgResponseSec: 18,
      tipsEarned: 1850,
      reviewsCount: 2,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 15e4,
      advanceTaken: 0,
      extraDeduction: 0
    },
    {
      id: "st-manager",
      employeeCode: "SG-MGR-101",
      name: "Ayesha Siddiqui",
      fatherName: "Khalid Siddiqui",
      gender: "female",
      role: "manager",
      email: "ayesha@spicegarden.pk",
      phone: "+92 321 8459912",
      address: "Flat 8, DHA Phase 4, Lahore",
      emergencyContactName: "Khalid Siddiqui (Father)",
      emergencyPhone: "+92 321 8450011",
      cnic: "35201-7788991-2",
      bloodGroup: "A+",
      joiningDate: "2024-03-15",
      photoUrl: null,
      dutyInTime: "09:00",
      dutyOutTime: "19:00",
      weeklyOffDay: "Monday",
      assignedDutyZone: "Family Tables",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Floor Shift & Staff Attendance Supervision",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 36,
      avgResponseSec: 21,
      tipsEarned: 1420,
      reviewsCount: 3,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 75e3,
      advanceTaken: 5e3,
      extraDeduction: 0
    },
    {
      id: "st-waiter",
      employeeCode: "SG-WTR-101",
      name: "Bilal Ahmed",
      fatherName: "Muhammad Bashir",
      gender: "male",
      role: "waiter",
      email: "bilal@spicegarden.pk",
      phone: "+92 301 5544321",
      address: "Street 5, Ichhra, Lahore",
      emergencyContactName: "Muhammad Bashir (Father)",
      emergencyPhone: "+92 301 5544000",
      cnic: "35202-1122334-5",
      bloodGroup: "B+",
      joiningDate: "2024-06-01",
      photoUrl: null,
      dutyInTime: "09:00",
      dutyOutTime: "18:00",
      weeklyOffDay: "Tuesday",
      assignedDutyZone: "Main Hall",
      assignedTableFrom: 1,
      assignedTableTo: 35,
      assignedDutyNote: "Main Hall Tables T1\u2013T35 Service & Water",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 54,
      avgResponseSec: 14,
      tipsEarned: 2190,
      reviewsCount: 7,
      rewardsGiven: 1,
      bonusTotal: 500,
      baseSalary: 35e3,
      advanceTaken: 4e3,
      extraDeduction: 0
    },
    {
      id: "st-waiter-2",
      employeeCode: "SG-WTR-102",
      name: "Kamran Raza",
      fatherName: "Ghulam Raza",
      gender: "male",
      role: "waiter",
      email: "kamran@spicegarden.pk",
      phone: "+92 333 9876543",
      address: "Block K, Model Town Extension, Lahore",
      emergencyContactName: "Salman Raza (Brother)",
      emergencyPhone: "+92 333 9870011",
      cnic: "35202-8899001-3",
      bloodGroup: "AB+",
      joiningDate: "2024-08-12",
      photoUrl: null,
      dutyInTime: "10:00",
      dutyOutTime: "19:00",
      weeklyOffDay: "Wednesday",
      assignedDutyZone: "Just Gents Tables",
      assignedTableFrom: 86,
      assignedTableTo: 125,
      assignedDutyNote: "Just Gents Tables T86\u2013T125",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "off_duty",
      ordersHandled: 48,
      avgResponseSec: 19,
      tipsEarned: 1680,
      reviewsCount: 5,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 32e3,
      advanceTaken: 6e3,
      extraDeduction: 500
    },
    {
      id: "st-waiter-3",
      employeeCode: "SG-WTR-103",
      name: "Nadia Farooq",
      fatherName: "Farooq Hussain",
      gender: "female",
      role: "waiter",
      email: "nadia@spicegarden.pk",
      phone: "+92 345 6611229",
      address: "House 22, Johar Town Block G, Lahore",
      emergencyContactName: "Farooq Hussain (Father)",
      emergencyPhone: "+92 345 6610099",
      cnic: "35201-3344556-4",
      bloodGroup: "O-",
      joiningDate: "2024-09-20",
      photoUrl: null,
      dutyInTime: "11:00",
      dutyOutTime: "20:00",
      weeklyOffDay: "Thursday",
      assignedDutyZone: "Family Tables",
      assignedTableFrom: 36,
      assignedTableTo: 85,
      assignedDutyNote: "Family Hall T36\u2013T85 Hospitality",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "off_duty",
      ordersHandled: 51,
      avgResponseSec: 16,
      tipsEarned: 1940,
      reviewsCount: 6,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 34e3,
      advanceTaken: 3e3,
      extraDeduction: 0
    },
    {
      id: "st-waiter-4",
      employeeCode: "SG-WTR-104",
      name: "Sadia Khan",
      fatherName: "Aslam Khan",
      gender: "female",
      role: "waiter",
      email: "sadia@spicegarden.pk",
      phone: "+92 312 7744558",
      address: "Street 9, Faisal Town, Lahore",
      emergencyContactName: "Aslam Khan (Father)",
      emergencyPhone: "+92 312 7740012",
      cnic: "35202-6677889-6",
      bloodGroup: "A+",
      joiningDate: "2025-01-05",
      photoUrl: null,
      dutyInTime: "12:00",
      dutyOutTime: "21:00",
      weeklyOffDay: "Monday",
      assignedDutyZone: "Just Ladies Tables",
      assignedTableFrom: 126,
      assignedTableTo: 160,
      assignedDutyNote: "Ladies Section T126\u2013T160 Dedicated Service",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "off_duty",
      ordersHandled: 33,
      avgResponseSec: 15,
      tipsEarned: 1320,
      reviewsCount: 4,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 32e3,
      advanceTaken: 0,
      extraDeduction: 0
    },
    {
      id: "st-waiter-5",
      employeeCode: "SG-WTR-105",
      name: "Hassan Nawaz",
      fatherName: "Nawaz Sharif",
      gender: "male",
      role: "waiter",
      email: "hassan@spicegarden.pk",
      phone: "+92 304 4455661",
      address: "Street 14, Cavalry Ground, Lahore",
      emergencyContactName: "Imran Nawaz (Brother)",
      emergencyPhone: "+92 304 4450009",
      cnic: "35202-4433221-9",
      bloodGroup: "B+",
      joiningDate: "2024-10-10",
      photoUrl: null,
      dutyInTime: "12:00",
      dutyOutTime: "22:00",
      weeklyOffDay: "Tuesday",
      assignedDutyZone: "Outdoor Tables",
      assignedTableFrom: 161,
      assignedTableTo: 185,
      assignedDutyNote: "Outdoor Garden Lawn Tables T161\u2013T185",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 44,
      avgResponseSec: 17,
      tipsEarned: 1750,
      reviewsCount: 5,
      rewardsGiven: 1,
      bonusTotal: 400,
      baseSalary: 34e3,
      advanceTaken: 2e3,
      extraDeduction: 0
    },
    {
      id: "st-waiter-6",
      employeeCode: "SG-WTR-106",
      name: "Amina Tariq",
      fatherName: "Tariq Mehmood",
      gender: "female",
      role: "waiter",
      email: "amina@spicegarden.pk",
      phone: "+92 321 8899114",
      address: "House 8, DHA Phase 3, Lahore",
      emergencyContactName: "Tariq Mehmood (Father)",
      emergencyPhone: "+92 321 8890001",
      cnic: "35201-7788990-2",
      bloodGroup: "A+",
      joiningDate: "2024-11-01",
      photoUrl: null,
      dutyInTime: "13:00",
      dutyOutTime: "22:00",
      weeklyOffDay: "Monday",
      assignedDutyZone: "Room Tables",
      assignedTableFrom: 186,
      assignedTableTo: 200,
      assignedDutyNote: "VIP Private Rooms T186\u2013T200 Protocol",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 38,
      avgResponseSec: 13,
      tipsEarned: 2450,
      reviewsCount: 6,
      rewardsGiven: 1,
      bonusTotal: 600,
      baseSalary: 36e3,
      advanceTaken: 0,
      extraDeduction: 0
    },
    {
      id: "st-waiter-7",
      employeeCode: "SG-WTR-107",
      name: "Salman Haider",
      fatherName: "Haider Ali",
      gender: "male",
      role: "waiter",
      email: "salman@spicegarden.pk",
      phone: "+92 308 1122339",
      address: "Block B, Iqbal Town, Lahore",
      emergencyContactName: "Haider Ali (Father)",
      emergencyPhone: "+92 308 1120004",
      cnic: "35202-2233445-1",
      bloodGroup: "O+",
      joiningDate: "2025-01-15",
      photoUrl: null,
      dutyInTime: "14:00",
      dutyOutTime: "23:00",
      weeklyOffDay: "Thursday",
      assignedDutyZone: "Family Tables",
      assignedTableFrom: 36,
      assignedTableTo: 85,
      assignedDutyNote: "Evening Rush & Family Hall Support T36\u2013T85",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 41,
      avgResponseSec: 18,
      tipsEarned: 1520,
      reviewsCount: 4,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 33e3,
      advanceTaken: 2500,
      extraDeduction: 0
    },
    {
      id: "st-chef",
      employeeCode: "SG-CHF-101",
      name: "Usman Qureshi",
      fatherName: "Rashid Qureshi",
      gender: "male",
      role: "chef",
      email: "usman@spicegarden.pk",
      phone: "+92 302 2233445",
      address: "House 7, Shadman II, Lahore",
      emergencyContactName: "Rashid Qureshi (Father)",
      emergencyPhone: "+92 302 2230001",
      cnic: "35202-5544332-7",
      bloodGroup: "B+",
      joiningDate: "2024-02-01",
      photoUrl: null,
      dutyInTime: "10:00",
      dutyOutTime: "21:00",
      weeklyOffDay: "Sunday",
      assignedDutyZone: "Kitchen Display (KDS)",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Head Chef \u2014 Karahi, BBQ & Live Stations",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 68,
      avgResponseSec: 0,
      tipsEarned: 640,
      reviewsCount: 5,
      rewardsGiven: 1,
      bonusTotal: 500,
      baseSalary: 85e3,
      advanceTaken: 8e3,
      extraDeduction: 0
    },
    {
      id: "st-chef-2",
      employeeCode: "SG-CHF-102",
      name: "Tariq Mehmood",
      fatherName: "Sultan Mehmood",
      gender: "male",
      role: "chef",
      email: "tariq.chef@spicegarden.pk",
      phone: "+92 305 6677881",
      address: "Street 3, Samnabad, Lahore",
      emergencyContactName: "Sultan Mehmood (Father)",
      emergencyPhone: "+92 305 6677000",
      cnic: "35202-7766554-1",
      bloodGroup: "A+",
      joiningDate: "2024-04-05",
      photoUrl: null,
      dutyInTime: "10:00",
      dutyOutTime: "21:00",
      weeklyOffDay: "Monday",
      assignedDutyZone: "Kitchen Display (KDS)",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Biryani, Curries & Daal Specialist",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 52,
      avgResponseSec: 0,
      tipsEarned: 480,
      reviewsCount: 4,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 65e3,
      advanceTaken: 5e3,
      extraDeduction: 0
    },
    {
      id: "st-chef-3",
      employeeCode: "SG-CHF-103",
      name: "Fariha Nadeem",
      fatherName: "Nadeem Akram",
      gender: "female",
      role: "chef",
      email: "fariha.chef@spicegarden.pk",
      phone: "+92 334 5511223",
      address: "Block C, Faisal Town, Lahore",
      emergencyContactName: "Nadeem Akram (Father)",
      emergencyPhone: "+92 334 5511000",
      cnic: "35201-4455667-2",
      bloodGroup: "O+",
      joiningDate: "2024-07-12",
      photoUrl: null,
      dutyInTime: "11:00",
      dutyOutTime: "21:00",
      weeklyOffDay: "Wednesday",
      assignedDutyZone: "Kitchen Display (KDS)",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Crispy Starters, Desserts & Drinks Chef",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 49,
      avgResponseSec: 0,
      tipsEarned: 410,
      reviewsCount: 3,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 6e4,
      advanceTaken: 2500,
      extraDeduction: 0
    },
    {
      id: "st-chef-4",
      employeeCode: "SG-CHF-104",
      name: "Zeeshan Haider",
      fatherName: "Ghulam Haider",
      gender: "male",
      role: "chef",
      email: "zeeshan.chef@spicegarden.pk",
      phone: "+92 300 7788994",
      address: "Street 11, Gulshan-e-Ravi, Lahore",
      emergencyContactName: "Ghulam Haider (Father)",
      emergencyPhone: "+92 300 7780002",
      cnic: "35202-9900112-3",
      bloodGroup: "B-",
      joiningDate: "2024-06-18",
      photoUrl: null,
      dutyInTime: "11:00",
      dutyOutTime: "22:00",
      weeklyOffDay: "Tuesday",
      assignedDutyZone: "Kitchen Display (KDS)",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Fry Station \u2014 Crispy Fries, Spring Rolls & Pakoras",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 57,
      avgResponseSec: 0,
      tipsEarned: 520,
      reviewsCount: 4,
      rewardsGiven: 0,
      bonusTotal: 300,
      baseSalary: 58e3,
      advanceTaken: 3e3,
      extraDeduction: 0
    },
    {
      id: "st-chef-5",
      employeeCode: "SG-CHF-105",
      name: "Mahira Siddiqui",
      fatherName: "Kamal Siddiqui",
      gender: "female",
      role: "chef",
      email: "mahira.chef@spicegarden.pk",
      phone: "+92 332 4411998",
      address: "Block H, Wapda Town, Lahore",
      emergencyContactName: "Kamal Siddiqui (Father)",
      emergencyPhone: "+92 332 4410005",
      cnic: "35201-5566778-4",
      bloodGroup: "A-",
      joiningDate: "2024-09-02",
      photoUrl: null,
      dutyInTime: "12:00",
      dutyOutTime: "22:00",
      weeklyOffDay: "Wednesday",
      assignedDutyZone: "Kitchen Display (KDS)",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Desserts, Cakes & Signature Lassi Bar",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 43,
      avgResponseSec: 0,
      tipsEarned: 390,
      reviewsCount: 3,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 55e3,
      advanceTaken: 0,
      extraDeduction: 0
    },
    {
      id: "st-cashier",
      employeeCode: "SG-CSH-101",
      name: "Sana Malik",
      fatherName: "Javed Malik",
      gender: "female",
      role: "cashier",
      email: "sana@spicegarden.pk",
      phone: "+92 322 9911882",
      address: "Flat 12, Township Sector A2, Lahore",
      emergencyContactName: "Javed Malik (Father)",
      emergencyPhone: "+92 322 9910002",
      cnic: "35201-9988776-8",
      bloodGroup: "O+",
      joiningDate: "2024-04-18",
      photoUrl: null,
      dutyInTime: "10:00",
      dutyOutTime: "20:00",
      weeklyOffDay: "Friday",
      assignedDutyZone: "POS Counter",
      assignedTableFrom: null,
      assignedTableTo: null,
      assignedDutyNote: "Cash, Card & JazzCash Counter Settlement",
      hasPin: false,
      pinHash: null,
      pinSalt: null,
      shiftStatus: "on_duty",
      ordersHandled: 39,
      avgResponseSec: 19,
      tipsEarned: 980,
      reviewsCount: 1,
      rewardsGiven: 0,
      bonusTotal: 0,
      baseSalary: 45e3,
      advanceTaken: 3e3,
      extraDeduction: 0
    }
  ];
}

// server/store/seed/menuSeed.ts
function createInitialInventory(now, min, hr) {
  return [
    {
      id: "ing-paneer",
      name: "Fresh Malai Paneer",
      urduName: "\u062A\u0627\u0632\u06C1 \u067E\u0646\u06CC\u0631",
      sku: "DRY-101",
      category: "Dairy",
      quantity: 14.5,
      unit: "kg",
      parLevel: 5,
      unitCost: 340,
      supplier: "Haleeb Dairy Direct",
      totalInQty: 20,
      totalOutQty: 5.5,
      totalInAmount: 6800,
      totalOutAmount: 1870,
      lastRestockedAt: now - 14 * hr,
      lastUpdatedAt: now - 7.5 * min
    },
    {
      id: "ing-rice",
      name: "Aged Basmati Rice",
      urduName: "\u0628\u0627\u0633\u0645\u062A\u06CC \u0686\u0627\u0648\u0644",
      sku: "GRN-204",
      category: "Grains & Rice",
      quantity: 28,
      unit: "kg",
      parLevel: 10,
      unitCost: 135,
      supplier: "Royal Grain Co.",
      totalInQty: 50,
      totalOutQty: 22,
      totalInAmount: 6750,
      totalOutAmount: 2970,
      lastRestockedAt: now - 24 * hr,
      lastUpdatedAt: now - 2 * hr
    },
    {
      id: "ing-ghee",
      name: "Desi Ghee & Cooking Oil",
      urduName: "\u062F\u06CC\u0633\u06CC \u06AF\u06BE\u06CC / \u06A9\u0648\u06A9\u0646\u06AF \u0622\u0626\u0644",
      sku: "OIL-208",
      category: "Cooking Oil & Ghee",
      quantity: 18,
      unit: "L",
      parLevel: 10,
      unitCost: 540,
      supplier: "Dalda & Sufi Distributors",
      totalInQty: 30,
      totalOutQty: 12,
      totalInAmount: 16200,
      totalOutAmount: 6480,
      lastRestockedAt: now - 18 * hr,
      lastUpdatedAt: now - 4 * hr
    },
    {
      id: "ing-chicken",
      name: "Chicken Thigh Boneless",
      urduName: "\u0686\u06A9\u0646 \u0628\u0648\u0646 \u0644\u06CC\u0633",
      sku: "PRT-301",
      category: "Proteins",
      quantity: 9.2,
      unit: "kg",
      parLevel: 6,
      unitCost: 290,
      supplier: "FarmFresh Meats",
      totalInQty: 20,
      totalOutQty: 10.8,
      totalInAmount: 5800,
      totalOutAmount: 3132,
      lastRestockedAt: now - 8 * hr,
      lastUpdatedAt: now - 1 * hr
    },
    {
      id: "ing-potato",
      name: "Punjab Fresh Potatoes",
      urduName: "\u062A\u0627\u0632\u06C1 \u0622\u0644\u0648",
      sku: "PRD-402",
      category: "Produce",
      quantity: 18,
      unit: "kg",
      parLevel: 8,
      unitCost: 48,
      supplier: "Sabzi Mandi Co-op",
      totalInQty: 30,
      totalOutQty: 12,
      totalInAmount: 1440,
      totalOutAmount: 576,
      lastRestockedAt: now - 12 * hr,
      lastUpdatedAt: now - 3 * hr
    },
    {
      id: "ing-lime",
      name: "Pakistani Fresh Limes",
      urduName: "\u062A\u0627\u0632\u06C1 \u0644\u06CC\u0645\u0648\u06BA",
      sku: "PRD-409",
      category: "Produce",
      quantity: 42,
      unit: "pcs",
      parLevel: 30,
      unitCost: 6,
      supplier: "Sabzi Mandi Co-op",
      totalInQty: 100,
      totalOutQty: 58,
      totalInAmount: 600,
      totalOutAmount: 348,
      lastRestockedAt: now - 6 * hr,
      lastUpdatedAt: now - 7.5 * min
    },
    {
      id: "ing-eggs",
      name: "Farm Fresh Eggs",
      urduName: "\u0641\u0627\u0631\u0645\u06CC \u0627\u0646\u0688\u06D2",
      sku: "DRY-115",
      category: "Dairy",
      quantity: 8,
      unit: "dozen",
      parLevel: 5,
      unitCost: 340,
      supplier: "Poultry Wholesale",
      totalInQty: 15,
      totalOutQty: 7,
      totalInAmount: 5100,
      totalOutAmount: 2380,
      lastRestockedAt: now - 16 * hr,
      lastUpdatedAt: now - 5 * hr
    },
    {
      id: "ing-napkins",
      name: "Tissue & Foil Pack Bundle",
      urduName: "\u0679\u0634\u0648 \u0627\u0648\u0631 \u0641\u0648\u0627\u0626\u0644 \u0628\u0646\u0688\u0644",
      sku: "PKG-701",
      category: "Packaging & Supplies",
      quantity: 4,
      unit: "bundle",
      parLevel: 5,
      unitCost: 480,
      supplier: "Pak Pack Supplies",
      totalInQty: 12,
      totalOutQty: 8,
      totalInAmount: 5760,
      totalOutAmount: 3840,
      lastRestockedAt: now - 72 * hr,
      lastUpdatedAt: now - 6 * hr
    },
    {
      id: "ing-choco",
      name: "Dark Chocolate Compound",
      urduName: "\u0688\u0627\u0631\u06A9 \u0686\u0627\u06A9\u0644\u06CC\u0679",
      sku: "DRY-501",
      category: "Dry Goods",
      quantity: 3.4,
      unit: "kg",
      parLevel: 4,
      unitCost: 620,
      supplier: "BakeCraft Supplies",
      totalInQty: 8,
      totalOutQty: 4.6,
      totalInAmount: 4960,
      totalOutAmount: 2852,
      lastRestockedAt: now - 48 * hr,
      lastUpdatedAt: now - 10 * hr
    },
    {
      id: "ing-coffee",
      name: "Arabica Espresso Roast",
      urduName: "\u06A9\u0627\u0641\u06CC \u0628\u06CC\u0646\u0632",
      sku: "BEV-601",
      category: "Beverages",
      quantity: 4.8,
      unit: "kg",
      parLevel: 2,
      unitCost: 920,
      supplier: "Lahore Roasters Co.",
      totalInQty: 8,
      totalOutQty: 3.2,
      totalInAmount: 7360,
      totalOutAmount: 2944,
      lastRestockedAt: now - 36 * hr,
      lastUpdatedAt: now - 9 * hr
    },
    {
      id: "ing-flour",
      name: "Tandoori Atta & Maida",
      urduName: "\u062A\u0646\u062F\u0648\u0631\u06CC \u0622\u0679\u0627 / \u0645\u06CC\u062F\u06C1",
      sku: "GRN-211",
      category: "Grains & Rice",
      quantity: 22,
      unit: "kg",
      parLevel: 10,
      unitCost: 52,
      supplier: "Royal Grain Co.",
      totalInQty: 50,
      totalOutQty: 28,
      totalInAmount: 2600,
      totalOutAmount: 1456,
      lastRestockedAt: now - 20 * hr,
      lastUpdatedAt: now - 2 * hr
    },
    {
      id: "ing-cream",
      name: "Heavy Cream & Curd",
      urduName: "\u06A9\u0631\u06CC\u0645 \u0627\u0648\u0631 \u062F\u06C1\u06CC",
      sku: "DRY-109",
      category: "Dairy",
      quantity: 6.5,
      unit: "L",
      parLevel: 4,
      unitCost: 220,
      supplier: "Haleeb Dairy Direct",
      totalInQty: 12,
      totalOutQty: 5.5,
      totalInAmount: 2640,
      totalOutAmount: 1210,
      lastRestockedAt: now - 10 * hr,
      lastUpdatedAt: now - 2 * hr
    },
    {
      id: "ing-lentils",
      name: "Whole Black Urad Dal",
      urduName: "\u062B\u0627\u0628\u062A \u0645\u0627\u0634 \u06A9\u06CC \u062F\u0627\u0644",
      sku: "GRN-219",
      category: "Grains & Rice",
      quantity: 2.8,
      unit: "kg",
      parLevel: 4,
      unitCost: 165,
      supplier: "Royal Grain Co.",
      totalInQty: 10,
      totalOutQty: 7.2,
      totalInAmount: 1650,
      totalOutAmount: 1188,
      lastRestockedAt: now - 52 * hr,
      lastUpdatedAt: now - 12 * hr
    }
  ];
}
function createInitialMenu() {
  return [
    {
      id: "menu-paneer-tikka",
      name: "Paneer Tikka",
      category: "Starters",
      subCategory: "Tandoor & Grill",
      imageUrl: "/src/assets/images/dish_paneer_tikka_1795245300265.jpg",
      price: 320,
      description: "Char-grilled cottage cheese cubes marinated in hung curd, tandoori spices, and roasted cumin.",
      spiceLevel: 2,
      allergens: ["Contains dairy"],
      sizes: { S: 240, M: 320, L: 420 },
      deal: { label: "Deal \xB7 10%", discountPct: 10 },
      station: "Grill",
      chefId: "st-chef",
      chefName: "Usman Qureshi",
      available: true,
      prepMinutes: 12,
      prepMode: "cook_to_order",
      recipe: [
        { ingredientId: "ing-paneer", qty: 0.25 },
        { ingredientId: "ing-cream", qty: 0.08 }
      ]
    },
    {
      id: "menu-chicken-seekh",
      name: "Chicken Seekh",
      category: "Starters",
      subCategory: "Tandoor & Grill",
      imageUrl: "/src/assets/images/dish_chicken_seekh_1795245299900.jpg",
      price: 360,
      description: "Minced spiced chicken skewers cooked over live charcoal with mint chutney.",
      spiceLevel: 3,
      allergens: ["Gluten free"],
      sizes: { S: 280, M: 360, L: 460 },
      deal: null,
      station: "Grill",
      chefId: "st-chef",
      chefName: "Usman Qureshi",
      available: true,
      prepMinutes: 14,
      prepMode: "cook_to_order",
      recipe: [{ ingredientId: "ing-chicken", qty: 0.28 }]
    },
    {
      id: "menu-veg-biryani",
      name: "Veg Biryani",
      category: "Mains",
      subCategory: "Biryani & Rice",
      imageUrl: "/src/assets/images/dish_veg_biryani_1795245300737.jpg",
      price: 280,
      description: "Slow-cooked saffron basmati rice layered with seasonal vegetables, caramelized onions, and raita.",
      spiceLevel: 2,
      allergens: ["Contains nuts", "Contains dairy"],
      sizes: { S: 220, M: 280, L: 370 },
      deal: { label: "Combo \xB7 15%", discountPct: 15 },
      station: "Main",
      chefId: "st-chef-2",
      chefName: "Tariq Mehmood",
      available: true,
      prepMinutes: 2,
      prepMode: "pre_made",
      recipe: [
        { ingredientId: "ing-rice", qty: 0.3 },
        { ingredientId: "ing-cream", qty: 0.06 }
      ]
    },
    {
      id: "menu-dal-makhani",
      name: "Dal Makhani",
      category: "Mains",
      subCategory: "Curries & Dal",
      imageUrl: "/src/assets/images/dish_dal_makhani_1795245303432.jpg",
      price: 290,
      description: "24-hour simmered black lentils finished with white butter, tomato puree, and fresh cream.",
      spiceLevel: 1,
      allergens: ["Contains dairy"],
      sizes: { S: 230, M: 290, L: 380 },
      deal: null,
      station: "Main",
      chefId: "st-chef-2",
      chefName: "Tariq Mehmood",
      available: true,
      prepMinutes: 3,
      prepMode: "pre_made",
      recipe: [
        { ingredientId: "ing-lentils", qty: 0.2 },
        { ingredientId: "ing-cream", qty: 0.1 }
      ]
    },
    {
      id: "menu-tandoori-roti",
      name: "Tandoori Roti",
      category: "Mains",
      subCategory: "Tandoori Breads",
      imageUrl: "/src/assets/images/dish_tandoori_roti_1795245299901.jpg",
      price: 40,
      description: "Crisp whole-wheat flatbread baked fresh in the clay tandoor.",
      spiceLevel: 0,
      allergens: ["Contains gluten"],
      sizes: { S: 35, M: 40, L: 55 },
      deal: null,
      station: "Grill",
      chefId: "st-chef",
      chefName: "Usman Qureshi",
      available: true,
      prepMinutes: 5,
      prepMode: "cook_to_order",
      recipe: [{ ingredientId: "ing-flour", qty: 0.1 }]
    },
    {
      id: "menu-french-fries",
      name: "French Fries",
      category: "Starters",
      subCategory: "Crispy Fries & Rolls",
      imageUrl: "/src/assets/images/dish_french_fries_1795245300763.jpg",
      price: 160,
      description: "Double-fried crispy golden batons dusted with peri-peri sea salt.",
      spiceLevel: 1,
      allergens: ["Vegan"],
      sizes: { S: 120, M: 160, L: 210 },
      deal: null,
      station: "Fry",
      chefId: "st-chef-4",
      chefName: "Zeeshan Haider",
      available: true,
      prepMinutes: 8,
      prepMode: "cook_to_order",
      recipe: [{ ingredientId: "ing-potato", qty: 0.3 }]
    },
    {
      id: "menu-spring-roll",
      name: "Spring Roll",
      category: "Starters",
      subCategory: "Crispy Fries & Rolls",
      imageUrl: "/src/assets/images/dish_spring_roll_1795245300825.jpg",
      price: 180,
      description: "Crisp hand-rolled pastry stuffed with wok-tossed julienne vegetables and sweet chili dip.",
      spiceLevel: 1,
      allergens: ["Contains gluten"],
      sizes: { S: 140, M: 180, L: 240 },
      deal: null,
      station: "Fry",
      chefId: "st-chef-4",
      chefName: "Zeeshan Haider",
      available: true,
      prepMinutes: 9,
      prepMode: "cook_to_order",
      recipe: [{ ingredientId: "ing-flour", qty: 0.12 }]
    },
    {
      id: "menu-veg-pakora",
      name: "Veg Pakora",
      category: "Starters",
      subCategory: "Crispy Fries & Rolls",
      imageUrl: "/src/assets/images/dish_veg_pakora_1795245300333.jpg",
      price: 140,
      description: "Assorted crispy gram-flour fritters served with tamarind and coriander chutney.",
      spiceLevel: 2,
      allergens: ["Gluten free"],
      sizes: { S: 110, M: 140, L: 190 },
      deal: null,
      station: "Fry",
      chefId: "st-chef-4",
      chefName: "Zeeshan Haider",
      available: true,
      prepMinutes: 8,
      prepMode: "cook_to_order",
      recipe: [{ ingredientId: "ing-potato", qty: 0.2 }]
    },
    {
      id: "menu-choco-lava",
      name: "Choco Lava Cake",
      category: "Desserts",
      subCategory: "Warm Cakes",
      imageUrl: "/src/assets/images/dish_choco_lava_1795245301177.jpg",
      price: 150,
      description: "Warm baked Belgian chocolate cake with a molten dark cocoa center and vanilla bean scoop.",
      spiceLevel: 0,
      allergens: ["Contains egg", "Contains dairy"],
      sizes: { S: 120, M: 150, L: 210 },
      deal: { label: "Free scoop", discountPct: 0 },
      station: "Dessert",
      chefId: "st-chef-5",
      chefName: "Mahira Siddiqui",
      available: true,
      prepMinutes: 10,
      prepMode: "cook_to_order",
      recipe: [
        { ingredientId: "ing-choco", qty: 0.12 },
        { ingredientId: "ing-cream", qty: 0.05 }
      ]
    },
    {
      id: "menu-fresh-lime",
      name: "Fresh Lime Soda",
      category: "Drinks",
      subCategory: "Coolers & Sodas",
      imageUrl: "/src/assets/images/dish_fresh_lime_1795245300186.jpg",
      price: 90,
      description: "Hand-pressed Pakistani green lime with chilled sparkling water, mint, and black salt.",
      spiceLevel: 0,
      allergens: ["Vegan"],
      sizes: { S: 70, M: 90, L: 120 },
      deal: null,
      station: "Bar",
      chefId: "st-chef-3",
      chefName: "Fariha Nadeem",
      available: true,
      prepMinutes: 3,
      prepMode: "cook_to_order",
      recipe: [{ ingredientId: "ing-lime", qty: 2 }]
    },
    {
      id: "menu-cold-coffee",
      name: "Cold Coffee",
      category: "Drinks",
      subCategory: "Coffee & Lassi",
      imageUrl: "/src/assets/images/dish_cold_coffee_1795245300327.jpg",
      price: 150,
      description: "Double-shot Arabica espresso blended with chilled milk, cocoa, and cream foam.",
      spiceLevel: 0,
      allergens: ["Contains dairy"],
      sizes: { S: 120, M: 150, L: 190 },
      deal: null,
      station: "Bar",
      chefId: "st-chef-3",
      chefName: "Fariha Nadeem",
      available: true,
      prepMinutes: 4,
      prepMode: "cook_to_order",
      recipe: [
        { ingredientId: "ing-coffee", qty: 0.04 },
        { ingredientId: "ing-cream", qty: 0.12 }
      ]
    },
    {
      id: "menu-mango-lassi",
      name: "Chaunsa Mango Lassi",
      category: "Drinks",
      subCategory: "Coffee & Lassi",
      imageUrl: "/src/assets/images/dish_mango_lassi_1795245300171.jpg",
      price: 120,
      description: "Thick churned yogurt smoothie blended with Multani Chaunsa mango and crushed pistachios.",
      spiceLevel: 0,
      allergens: ["Contains dairy", "Contains nuts"],
      sizes: { S: 95, M: 120, L: 160 },
      deal: null,
      station: "Bar",
      chefId: "st-chef-5",
      chefName: "Mahira Siddiqui",
      available: true,
      prepMinutes: 4,
      prepMode: "cook_to_order",
      recipe: [{ ingredientId: "ing-cream", qty: 0.18 }]
    }
  ];
}
function createInitialDeals() {
  return [
    {
      id: "deal-family-feast",
      title: "Family Biryani & Tandoor Feast",
      urduTitle: "\u0641\u06CC\u0645\u0644\u06CC \u0628\u0631\u06CC\u0627\u0646\u06CC \u0627\u0648\u0631 \u062A\u0646\u062F\u0648\u0631 \u0688\u06CC\u0644",
      description: "1x Paneer Tikka + 2x Veg Biryani + 4x Tandoori Roti + 2x Chaunsa Mango Lassi",
      urduDescription: "1 \u067E\u0646\u06CC\u0631 \u062A\u06A9\u06C1 + 2 \u0648\u06CC\u062C \u0628\u0631\u06CC\u0627\u0646\u06CC + 4 \u062A\u0646\u062F\u0648\u0631\u06CC \u0631\u0648\u0679\u06CC + 2 \u0645\u06CC\u0646\u06AF\u0648 \u0644\u0633\u06CC",
      badge: "Save 23%",
      items: [
        { menuItemId: "menu-paneer-tikka", qty: 1, size: "M" },
        { menuItemId: "menu-veg-biryani", qty: 2, size: "M" },
        { menuItemId: "menu-tandoori-roti", qty: 4, size: "M" },
        { menuItemId: "menu-mango-lassi", qty: 2, size: "M" }
      ],
      originalPrice: 1300,
      dealPrice: 999,
      imageUrl: "/src/assets/images/dish_veg_biryani_1795245300737.jpg",
      active: true,
      featured: true
    },
    {
      id: "deal-couple-kebab",
      title: "Couple Kebab & Dal Combo",
      urduTitle: "\u06A9\u067E\u0644 \u06A9\u0628\u0627\u0628 \u0627\u0648\u0631 \u062F\u0627\u0644 \u06A9\u0648\u0645\u0628\u0648",
      description: "1x Chicken Seekh Kebab + 1x Dal Makhani + 4x Tandoori Roti + 2x Fresh Lime Soda",
      urduDescription: "1 \u0686\u06A9\u0646 \u0633\u06CC\u062E \u06A9\u0628\u0627\u0628 + 1 \u062F\u0627\u0644 \u0645\u06A9\u06BE\u0646\u06CC + 4 \u062A\u0646\u062F\u0648\u0631\u06CC \u0631\u0648\u0679\u06CC + 2 \u0641\u0631\u06CC\u0634 \u0644\u0627\u0626\u0645 \u0633\u0648\u0688\u0627",
      badge: "Couple Deal",
      items: [
        { menuItemId: "menu-chicken-seekh", qty: 1, size: "M" },
        { menuItemId: "menu-dal-makhani", qty: 1, size: "M" },
        { menuItemId: "menu-tandoori-roti", qty: 4, size: "M" },
        { menuItemId: "menu-fresh-lime", qty: 2, size: "M" }
      ],
      originalPrice: 890,
      dealPrice: 699,
      imageUrl: "/src/assets/images/dish_chicken_seekh_1795245299900.jpg",
      active: true,
      featured: true
    },
    {
      id: "deal-snack-box",
      title: "Crispy Snack & Cold Coffee Box",
      urduTitle: "\u06A9\u0631\u0633\u067E\u06CC \u0633\u0646\u06CC\u06A9\u0633 \u0627\u0648\u0631 \u06A9\u0648\u0644\u0688 \u06A9\u0627\u0641\u06CC \u0628\u0627\u06A9\u0633",
      description: "1x French Fries + 1x Spring Roll + 1x Veg Pakora + 2x Cold Coffee",
      urduDescription: "1 \u0641\u0631\u06CC\u0646\u0686 \u0641\u0631\u0627\u0626\u0632 + 1 \u0627\u0633\u067E\u0631\u0646\u06AF \u0631\u0648\u0644 + 1 \u0648\u06CC\u062C \u067E\u06A9\u0648\u0691\u0627 + 2 \u06A9\u0648\u0644\u0688 \u06A9\u0627\u0641\u06CC",
      badge: "Save 23%",
      items: [
        { menuItemId: "menu-french-fries", qty: 1, size: "M" },
        { menuItemId: "menu-spring-roll", qty: 1, size: "M" },
        { menuItemId: "menu-veg-pakora", qty: 1, size: "M" },
        { menuItemId: "menu-cold-coffee", qty: 2, size: "M" }
      ],
      originalPrice: 780,
      dealPrice: 599,
      imageUrl: "/src/assets/images/dish_french_fries_1795245300763.jpg",
      active: true,
      featured: false
    },
    {
      id: "deal-dessert-duo",
      title: "Sweet Finale Dessert Deal",
      urduTitle: "\u0645\u06CC\u0679\u06BE\u0627 \u0627\u0633\u067E\u06CC\u0634\u0644 \u0688\u06CC\u0644",
      description: "2x Choco Lava Cake + 2x Cold Coffee",
      urduDescription: "2 \u0686\u0648\u06A9\u0648 \u0644\u0627\u0648\u0627 \u06A9\u06CC\u06A9 + 2 \u06A9\u0648\u0644\u0688 \u06A9\u0627\u0641\u06CC",
      badge: "25% OFF",
      items: [
        { menuItemId: "menu-choco-lava", qty: 2, size: "M" },
        { menuItemId: "menu-cold-coffee", qty: 2, size: "M" }
      ],
      originalPrice: 600,
      dealPrice: 449,
      imageUrl: "/src/assets/images/dish_choco_lava_1795245301177.jpg",
      active: true,
      featured: false
    }
  ];
}

// server/store/seed/floorSeed.ts
import crypto7 from "crypto";
function createInitialTableZones() {
  return [
    "Main Hall",
    "Family Tables",
    "Just Gents Tables",
    "Just Ladies Tables",
    "Outdoor Tables",
    "Room Tables"
  ];
}
function createInitialTables(now, min) {
  const zoneForTableNumber = (num) => {
    if (num <= 35) return "Main Hall";
    if (num <= 85) return "Family Tables";
    if (num <= 125) return "Just Gents Tables";
    if (num <= 160) return "Just Ladies Tables";
    if (num <= 185) return "Outdoor Tables";
    return "Room Tables";
  };
  const tables = [
    {
      id: "T1",
      number: 1,
      label: "Table 01",
      seats: 4,
      zone: "Main Hall",
      status: "occupied",
      assignedWaiterId: "st-waiter",
      guestCount: 3,
      guestGroupLabel: "Couple + Child",
      seatedAt: now - 28 * min,
      qrActive: true,
      currentSessionId: "sess-t1-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 180, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    },
    {
      id: "T2",
      number: 2,
      label: "Table 02",
      seats: 2,
      zone: "Main Hall",
      status: "occupied",
      assignedWaiterId: "st-waiter",
      guestCount: 2,
      guestGroupLabel: "Lunch Duo",
      seatedAt: now - 19 * min,
      qrActive: true,
      currentSessionId: "sess-t2-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 240, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    },
    {
      id: "T3",
      number: 3,
      label: "Table 03",
      seats: 4,
      zone: "Main Hall",
      status: "occupied",
      assignedWaiterId: "st-manager",
      guestCount: 4,
      guestGroupLabel: "Office Team",
      seatedAt: now - 35 * min,
      qrActive: true,
      currentSessionId: "sess-t3-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 420, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    },
    {
      id: "T4",
      number: 4,
      label: "Table 04",
      seats: 4,
      zone: "Main Hall",
      status: "free",
      assignedWaiterId: null,
      guestCount: 0,
      guestGroupLabel: "Available",
      seatedAt: null,
      vacatedAt: now - 14 * min,
      qrActive: true,
      currentSessionId: "sess-t4-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 0, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    },
    {
      id: "T5",
      number: 5,
      label: "Table 05",
      seats: 6,
      zone: "Outdoor Tables",
      status: "occupied",
      assignedWaiterId: "st-waiter",
      guestCount: 5,
      guestGroupLabel: "Family Dinner",
      seatedAt: now - 22 * min,
      qrActive: true,
      currentSessionId: "sess-t5-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 150, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    },
    {
      id: "T6",
      number: 6,
      label: "Table 06",
      seats: 2,
      zone: "Outdoor Tables",
      status: "free",
      assignedWaiterId: null,
      guestCount: 0,
      guestGroupLabel: "Available",
      seatedAt: null,
      vacatedAt: now - 38 * min,
      qrActive: true,
      currentSessionId: "sess-t6-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 0, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    },
    {
      id: "T7",
      number: 7,
      label: "Table 07",
      seats: 6,
      zone: "Room Tables",
      status: "waiting_order",
      assignedWaiterId: "st-waiter",
      guestCount: 4,
      guestGroupLabel: "Family Group",
      seatedAt: now - 12 * min,
      qrActive: true,
      currentSessionId: "sess-t7-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 360, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    },
    {
      id: "T8",
      number: 8,
      label: "Table 08",
      seats: 4,
      zone: "Room Tables",
      status: "free",
      assignedWaiterId: null,
      guestCount: 0,
      guestGroupLabel: "Available",
      seatedAt: null,
      vacatedAt: now - 9 * min,
      qrActive: true,
      currentSessionId: "sess-t8-1",
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 0, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    }
  ];
  for (let num = 9; num <= 200; num += 1) {
    const zone = zoneForTableNumber(num);
    const seats = num % 5 === 0 ? 6 : num % 2 === 0 ? 4 : 2;
    tables.push({
      id: `T${num}`,
      number: num,
      label: `Table ${String(num).padStart(2, "0")}`,
      seats,
      zone,
      status: "free",
      assignedWaiterId: null,
      guestCount: 0,
      guestGroupLabel: "Available",
      seatedAt: null,
      vacatedAt: now - (num % 9 + 1) * 6 * min,
      qrActive: true,
      currentSessionId: `sess-t${num}-1`,
      waiterCall: { active: false, reason: "", requestedAt: null, arrived: false, arrivedAt: null },
      rewards: { points: 0, nextRewardAt: 500, rewardName: "Free Choco Lava Cake", redeemedCount: 0 }
    });
  }
  return tables.map((t) => ({
    ...t,
    vacatedAt: t.status === "free" ? t.vacatedAt ?? now : null,
    tablePin: t.tablePin || generateTablePin(),
    guestSessionNonce: t.guestSessionNonce || crypto7.randomBytes(6).toString("hex"),
    guestAccessEpoch: t.guestAccessEpoch ?? 1,
    guestAccessLocked: false,
    guestCheckInRequest: null,
    approvedCheckInRequestId: null
  }));
}
function createInitialOrders(now, min, hr) {
  return [
    {
      id: "ord-133",
      orderNumber: "#133",
      orderType: "takeaway",
      tokenNumber: "TK-201",
      tableId: "TAKEAWAY",
      tableLabel: "Takeaway #TK-201 \xB7 Ahmed Raza",
      sessionId: "takeaway-201",
      status: "in_kitchen",
      createdAt: now - 5 * min,
      acceptedAt: now - 5 * min,
      completedAt: null,
      acceptedByStaffId: "st-cashier",
      subtotal: 820,
      discountTotal: 42,
      total: 778,
      customerName: "Ahmed Raza",
      customerPhone: "0300-4411223",
      branchId: "br-main",
      branchName: "Gulberg Main Branch",
      items: [
        {
          id: "oi-133-1",
          menuItemId: "menu-veg-biryani",
          name: "Veg Biryani",
          size: "M",
          spiceLevel: 2,
          qty: 1,
          unitPrice: 280,
          discountPct: 15,
          lineTotal: 238,
          station: "Main",
          prepMode: "pre_made",
          status: "ready",
          preparedByStaffId: "st-chef-2",
          preparedByStaffName: "Tariq Mehmood",
          preparedAt: now - 5 * min
        },
        {
          id: "oi-133-2",
          menuItemId: "menu-chicken-seekh",
          name: "Chicken Seekh",
          size: "M",
          spiceLevel: 3,
          qty: 1,
          unitPrice: 360,
          discountPct: 0,
          lineTotal: 360,
          station: "Grill",
          prepMode: "cook_to_order",
          status: "preparing"
        },
        {
          id: "oi-133-3",
          menuItemId: "menu-cold-coffee",
          name: "Cold Coffee",
          size: "M",
          spiceLevel: 0,
          qty: 1,
          unitPrice: 180,
          discountPct: 0,
          lineTotal: 180,
          station: "Bar",
          prepMode: "cook_to_order",
          status: "queued"
        }
      ]
    },
    {
      id: "ord-134",
      orderNumber: "#134",
      orderType: "delivery",
      tokenNumber: "DL-202",
      tableId: "DELIVERY",
      tableLabel: "Delivery #DL-202 \xB7 Saad Malik",
      sessionId: "delivery-202",
      status: "ready",
      createdAt: now - 14 * min,
      acceptedAt: now - 14 * min,
      completedAt: now - 4 * min,
      acceptedByStaffId: "st-manager",
      subtotal: 1120,
      discountTotal: 121,
      total: 999,
      customerName: "Saad Malik",
      customerPhone: "0333-5511990",
      deliveryAddress: "Street 14, DHA Phase 5, Lahore",
      deliveryFee: 120,
      deliveryStatus: "out_for_delivery",
      riderId: "rid-1",
      riderName: "Faisal Rider",
      branchId: "br-main",
      branchName: "Gulberg Main Branch",
      items: [
        {
          id: "oi-134-1",
          menuItemId: "menu-paneer-tikka",
          name: "Paneer Tikka",
          size: "M",
          spiceLevel: 2,
          qty: 1,
          unitPrice: 320,
          discountPct: 10,
          lineTotal: 288,
          station: "Grill",
          prepMode: "cook_to_order",
          status: "ready",
          preparedByStaffId: "st-chef",
          preparedByStaffName: "Usman Qureshi",
          preparedAt: now - 6 * min
        },
        {
          id: "oi-134-2",
          menuItemId: "menu-veg-biryani",
          name: "Veg Biryani",
          size: "L",
          spiceLevel: 2,
          qty: 2,
          unitPrice: 400,
          discountPct: 11,
          lineTotal: 711,
          station: "Main",
          prepMode: "pre_made",
          status: "ready",
          preparedByStaffId: "st-chef-2",
          preparedByStaffName: "Tariq Mehmood",
          preparedAt: now - 14 * min
        }
      ]
    },
    {
      id: "ord-128",
      orderNumber: "#128",
      tableId: "T3",
      tableLabel: "Table 03",
      sessionId: "sess-t3-1",
      status: "in_kitchen",
      createdAt: now - 6 * min,
      acceptedAt: now - 5 * min,
      completedAt: null,
      acceptedByStaffId: "st-waiter",
      subtotal: 1200,
      discountTotal: 112,
      total: 1088,
      items: [
        {
          id: "oi-1",
          menuItemId: "menu-veg-biryani",
          name: "Veg Biryani",
          size: "M",
          spiceLevel: 2,
          qty: 2,
          unitPrice: 280,
          discountPct: 15,
          lineTotal: 476,
          station: "Main",
          prepMode: "pre_made",
          status: "ready",
          preparedByStaffId: "st-chef-2",
          preparedByStaffName: "Tariq Mehmood",
          preparedAt: now - 5 * min
        },
        {
          id: "oi-2",
          menuItemId: "menu-tandoori-roti",
          name: "Tandoori Roti",
          size: "M",
          spiceLevel: 0,
          qty: 4,
          unitPrice: 40,
          discountPct: 0,
          lineTotal: 160,
          station: "Grill",
          prepMode: "cook_to_order",
          status: "preparing"
        },
        {
          id: "oi-3",
          menuItemId: "menu-french-fries",
          name: "French Fries",
          size: "M",
          spiceLevel: 1,
          qty: 2,
          unitPrice: 160,
          discountPct: 0,
          lineTotal: 320,
          station: "Fry",
          prepMode: "cook_to_order",
          status: "preparing"
        },
        {
          id: "oi-4",
          menuItemId: "menu-spring-roll",
          name: "Spring Roll",
          size: "M",
          spiceLevel: 1,
          qty: 1,
          unitPrice: 180,
          discountPct: 0,
          lineTotal: 180,
          station: "Fry",
          prepMode: "cook_to_order",
          status: "preparing"
        }
      ]
    },
    {
      id: "ord-129",
      orderNumber: "#129",
      tableId: "T1",
      tableLabel: "Table 01",
      sessionId: "sess-t1-1",
      status: "in_kitchen",
      createdAt: now - 3 * min,
      acceptedAt: now - 2.5 * min,
      completedAt: null,
      acceptedByStaffId: "st-waiter",
      subtotal: 660,
      discountTotal: 0,
      total: 660,
      items: [
        {
          id: "oi-5",
          menuItemId: "menu-chicken-seekh",
          name: "Chicken Seekh",
          size: "M",
          spiceLevel: 3,
          qty: 1,
          unitPrice: 360,
          discountPct: 0,
          lineTotal: 360,
          station: "Grill",
          prepMode: "cook_to_order",
          status: "queued"
        },
        {
          id: "oi-6",
          menuItemId: "menu-cold-coffee",
          name: "Cold Coffee",
          size: "M",
          spiceLevel: 0,
          qty: 2,
          unitPrice: 150,
          discountPct: 0,
          lineTotal: 300,
          station: "Bar",
          prepMode: "cook_to_order",
          status: "preparing"
        }
      ]
    },
    {
      id: "ord-130",
      orderNumber: "#130",
      tableId: "T5",
      tableLabel: "Table 05",
      sessionId: "sess-t5-1",
      status: "in_kitchen",
      createdAt: now - 4 * min,
      acceptedAt: now - 3.5 * min,
      completedAt: null,
      acceptedByStaffId: "st-manager",
      subtotal: 420,
      discountTotal: 0,
      total: 420,
      items: [
        {
          id: "oi-7",
          menuItemId: "menu-veg-pakora",
          name: "Veg Pakora",
          size: "M",
          spiceLevel: 2,
          qty: 3,
          unitPrice: 140,
          discountPct: 0,
          lineTotal: 420,
          station: "Fry",
          prepMode: "cook_to_order",
          status: "queued"
        }
      ]
    },
    {
      id: "ord-131",
      orderNumber: "#131",
      tableId: "T7",
      tableLabel: "Table 07",
      sessionId: "sess-t7-1",
      status: "in_kitchen",
      createdAt: now - 8 * min,
      acceptedAt: now - 7.5 * min,
      completedAt: null,
      acceptedByStaffId: "st-waiter",
      subtotal: 936,
      discountTotal: 106,
      total: 830,
      items: [
        {
          id: "oi-8",
          menuItemId: "menu-paneer-tikka",
          name: "Paneer Tikka",
          size: "M",
          spiceLevel: 2,
          qty: 2,
          unitPrice: 320,
          discountPct: 10,
          lineTotal: 576,
          station: "Grill",
          prepMode: "cook_to_order",
          status: "preparing"
        },
        {
          id: "oi-9",
          menuItemId: "menu-fresh-lime",
          name: "Fresh Lime Soda",
          size: "M",
          spiceLevel: 0,
          qty: 2,
          unitPrice: 90,
          discountPct: 0,
          lineTotal: 180,
          station: "Bar",
          prepMode: "cook_to_order",
          status: "served"
        }
      ]
    },
    {
      id: "ord-132",
      orderNumber: "#132",
      tableId: "T7",
      tableLabel: "Table 07",
      sessionId: "sess-t7-1",
      status: "pending_staff",
      createdAt: now - 45 * 1e3,
      acceptedAt: null,
      completedAt: null,
      acceptedByStaffId: null,
      subtotal: 460,
      discountTotal: 42,
      total: 418,
      items: [
        {
          id: "oi-10",
          menuItemId: "menu-veg-biryani",
          name: "Veg Biryani",
          size: "M",
          spiceLevel: 2,
          qty: 1,
          unitPrice: 280,
          discountPct: 15,
          lineTotal: 238,
          station: "Main",
          prepMode: "pre_made",
          status: "ready",
          preparedByStaffId: "st-chef-2",
          preparedByStaffName: "Tariq Mehmood",
          preparedAt: now - 45 * 1e3
        },
        {
          id: "oi-11",
          menuItemId: "menu-fresh-lime",
          name: "Fresh Lime Soda",
          size: "M",
          spiceLevel: 0,
          qty: 2,
          unitPrice: 90,
          discountPct: 0,
          lineTotal: 180,
          station: "Bar",
          prepMode: "cook_to_order",
          status: "queued"
        }
      ]
    },
    {
      id: "ord-125",
      orderNumber: "#125",
      tableId: "T4",
      tableLabel: "Table 04",
      sessionId: "sess-t4-prev",
      status: "served",
      createdAt: now - 4.5 * hr,
      acceptedAt: now - 4.4 * hr,
      completedAt: now - 4.1 * hr,
      acceptedByStaffId: "st-waiter",
      subtotal: 1326,
      discountTotal: 64,
      total: 1262,
      items: [
        {
          id: "oi-12",
          menuItemId: "menu-paneer-tikka",
          name: "Paneer Tikka",
          size: "L",
          spiceLevel: 2,
          qty: 2,
          unitPrice: 380,
          discountPct: 10,
          lineTotal: 684,
          station: "Grill",
          status: "served",
          preparedByStaffId: "st-chef",
          preparedByStaffName: "Usman Qureshi",
          preparedAt: now - 4.15 * hr
        },
        {
          id: "oi-13",
          menuItemId: "menu-dal-makhani",
          name: "Dal Makhani",
          size: "S",
          spiceLevel: 1,
          qty: 3,
          unitPrice: 230,
          discountPct: 0,
          lineTotal: 690,
          station: "Main",
          status: "served",
          preparedByStaffId: "st-chef-2",
          preparedByStaffName: "Tariq Mehmood",
          preparedAt: now - 4.12 * hr
        },
        {
          id: "oi-14",
          menuItemId: "menu-tandoori-roti",
          name: "Tandoori Roti",
          size: "M",
          spiceLevel: 0,
          qty: 6,
          unitPrice: 40,
          discountPct: 0,
          lineTotal: 240,
          station: "Grill",
          status: "served",
          preparedByStaffId: "st-chef",
          preparedByStaffName: "Usman Qureshi",
          preparedAt: now - 4.1 * hr
        },
        {
          id: "oi-15",
          menuItemId: "menu-cold-coffee",
          name: "Cold Coffee",
          size: "L",
          spiceLevel: 0,
          qty: 2,
          unitPrice: 190,
          discountPct: 0,
          lineTotal: 380,
          station: "Bar",
          status: "served",
          preparedByStaffId: "st-chef-3",
          preparedByStaffName: "Fariha Nadeem",
          preparedAt: now - 4.15 * hr
        }
      ]
    },
    {
      id: "ord-126",
      orderNumber: "#126",
      tableId: "T8",
      tableLabel: "Table 08",
      sessionId: "sess-t8-prev",
      status: "served",
      createdAt: now - 3 * hr,
      acceptedAt: now - 2.9 * hr,
      completedAt: now - 2.6 * hr,
      acceptedByStaffId: "st-waiter-3",
      subtotal: 1480,
      discountTotal: 0,
      total: 1480,
      items: [
        {
          id: "oi-16",
          menuItemId: "menu-chicken-seekh",
          name: "Chicken Seekh",
          size: "S",
          spiceLevel: 2,
          qty: 4,
          unitPrice: 280,
          discountPct: 0,
          lineTotal: 1120,
          station: "Grill",
          status: "served",
          preparedByStaffId: "st-chef",
          preparedByStaffName: "Usman Qureshi",
          preparedAt: now - 2.65 * hr
        },
        {
          id: "oi-17",
          menuItemId: "menu-veg-biryani",
          name: "Veg Biryani",
          size: "L",
          spiceLevel: 2,
          qty: 3,
          unitPrice: 350,
          discountPct: 0,
          lineTotal: 1050,
          station: "Main",
          status: "served",
          preparedByStaffId: "st-chef-2",
          preparedByStaffName: "Tariq Mehmood",
          preparedAt: now - 2.62 * hr
        },
        {
          id: "oi-18",
          menuItemId: "menu-choco-lava",
          name: "Choco Lava Cake",
          size: "M",
          spiceLevel: 0,
          qty: 4,
          unitPrice: 180,
          discountPct: 0,
          lineTotal: 720,
          station: "Dessert",
          status: "served",
          preparedByStaffId: "st-chef-3",
          preparedByStaffName: "Fariha Nadeem",
          preparedAt: now - 2.6 * hr
        }
      ]
    },
    {
      id: "ord-127",
      orderNumber: "#127",
      tableId: "T10",
      tableLabel: "Table 10",
      sessionId: "sess-t10-prev",
      status: "served",
      createdAt: now - 2 * hr,
      acceptedAt: now - 1.9 * hr,
      completedAt: now - 1.65 * hr,
      acceptedByStaffId: "st-waiter",
      subtotal: 960,
      discountTotal: 0,
      total: 960,
      items: [
        {
          id: "oi-19",
          menuItemId: "menu-french-fries",
          name: "French Fries",
          size: "S",
          spiceLevel: 1,
          qty: 3,
          unitPrice: 120,
          discountPct: 0,
          lineTotal: 360,
          station: "Fry",
          status: "served",
          preparedByStaffId: "st-chef-3",
          preparedByStaffName: "Fariha Nadeem",
          preparedAt: now - 1.7 * hr
        },
        {
          id: "oi-20",
          menuItemId: "menu-mango-lassi",
          name: "Mango Lassi",
          size: "L",
          spiceLevel: 0,
          qty: 2,
          unitPrice: 190,
          discountPct: 0,
          lineTotal: 380,
          station: "Bar",
          status: "served",
          preparedByStaffId: "st-chef-3",
          preparedByStaffName: "Fariha Nadeem",
          preparedAt: now - 1.68 * hr
        },
        {
          id: "oi-21",
          menuItemId: "menu-veg-biryani",
          name: "Veg Biryani",
          size: "M",
          spiceLevel: 2,
          qty: 2,
          unitPrice: 280,
          discountPct: 0,
          lineTotal: 560,
          station: "Main",
          status: "served",
          preparedByStaffId: "st-chef-2",
          preparedByStaffName: "Tariq Mehmood",
          preparedAt: now - 1.66 * hr
        }
      ]
    }
  ];
}
function createInitialPayments(now, min, hr) {
  return [
    {
      id: "pay-2481",
      receiptNumber: "#2481",
      tableId: "T4",
      tableLabel: "Table 04",
      sessionId: "sess-t4-prev",
      items: [
        { name: "Paneer Tikka", size: "M", qty: 2, lineTotal: 576 },
        { name: "Dal Makhani", size: "M", qty: 1, lineTotal: 290 },
        { name: "Tandoori Roti", size: "M", qty: 4, lineTotal: 160 },
        { name: "Cold Coffee", size: "M", qty: 2, lineTotal: 300 }
      ],
      subtotal: 1326,
      discountTotal: 64,
      tipAmount: 134,
      total: 1460,
      splitWays: 2,
      method: "JazzCash",
      paidAt: now - 4 * hr,
      waiterId: "st-waiter",
      emailSentTo: "zainab.khan@example.pk",
      review: { rating: 5, comment: "QR ordering was instant and the Paneer Tikka was smoky!", createdAt: now - 3.9 * hr }
    },
    {
      id: "pay-2482",
      receiptNumber: "#2482",
      tableId: "T6",
      tableLabel: "Table 06",
      sessionId: "sess-t6-prev",
      items: [
        { name: "Chicken Seekh", size: "L", qty: 1, lineTotal: 460 },
        { name: "Veg Biryani", size: "M", qty: 2, lineTotal: 476 },
        { name: "Fresh Lime Soda", size: "M", qty: 3, lineTotal: 270 }
      ],
      subtotal: 1206,
      discountTotal: 84,
      tipAmount: 120,
      total: 1326,
      splitWays: 1,
      method: "Card",
      paidAt: now - 2.5 * hr,
      waiterId: "st-manager",
      emailSentTo: "saad.raza@example.pk",
      review: { rating: 5, comment: "Loved playing Tic-Tac-Toe while waiting for biryani.", createdAt: now - 2.4 * hr }
    },
    {
      id: "pay-2483",
      receiptNumber: "#2483",
      tableId: "T8",
      tableLabel: "Table 08",
      sessionId: "sess-t8-prev",
      items: [
        { name: "French Fries", size: "L", qty: 2, lineTotal: 420 },
        { name: "Spring Roll", size: "M", qty: 2, lineTotal: 360 },
        { name: "Chaunsa Mango Lassi", size: "M", qty: 4, lineTotal: 480 },
        { name: "Choco Lava Cake", size: "M", qty: 2, lineTotal: 300 }
      ],
      subtotal: 1560,
      discountTotal: 0,
      tipAmount: 150,
      total: 1710,
      splitWays: 4,
      method: "Bank Transfer",
      paidAt: now - 1.5 * hr,
      waiterId: "st-waiter",
      emailSentTo: null,
      review: { rating: 4, comment: "Easy 4-way split at the table, zero wait for the bill.", createdAt: now - 1.4 * hr }
    },
    {
      id: "pay-2484",
      receiptNumber: "#2484",
      tableId: "T2",
      tableLabel: "Table 02",
      sessionId: "sess-t2-prev",
      items: [
        { name: "Dal Makhani", size: "L", qty: 1, lineTotal: 380 },
        { name: "Tandoori Roti", size: "M", qty: 5, lineTotal: 200 },
        { name: "Veg Pakora", size: "M", qty: 1, lineTotal: 140 },
        { name: "Cold Coffee", size: "L", qty: 2, lineTotal: 380 }
      ],
      subtotal: 1100,
      discountTotal: 0,
      tipAmount: 100,
      total: 1200,
      splitWays: 2,
      method: "Cash",
      paidAt: now - 45 * min,
      waiterId: "st-cashier",
      emailSentTo: null,
      review: null
    }
  ];
}
function createInitialInventoryLogs(now, min, hr) {
  return [
    {
      id: "ilog-1",
      ingredientId: "ing-paneer",
      ingredientName: "Fresh Malai Paneer",
      unit: "kg",
      direction: "out",
      delta: -0.5,
      previousQuantity: 15,
      newQuantity: 14.5,
      unitCost: 340,
      totalValue: 170,
      reason: "Order Deduction",
      actorName: "Bilal Ahmed (Order #131)",
      createdAt: now - 7.5 * min
    },
    {
      id: "ilog-2",
      ingredientId: "ing-lime",
      ingredientName: "Pakistani Fresh Limes",
      unit: "pcs",
      direction: "out",
      delta: -4,
      previousQuantity: 46,
      newQuantity: 42,
      unitCost: 6,
      totalValue: 24,
      reason: "Order Deduction",
      actorName: "Bilal Ahmed (Order #131)",
      createdAt: now - 7.5 * min
    },
    {
      id: "ilog-3",
      ingredientId: "ing-chicken",
      ingredientName: "Chicken Thigh Boneless",
      unit: "kg",
      direction: "in",
      delta: 10,
      previousQuantity: 0,
      newQuantity: 9.2,
      unitCost: 290,
      totalValue: 2900,
      reason: "Stock IN (Purchase)",
      supplierOrParty: "FarmFresh Meats",
      note: "Morning chicken delivery",
      actorName: "Ayesha Siddiqui",
      createdAt: now - 8 * hr
    },
    {
      id: "ilog-4",
      ingredientId: "ing-ghee",
      ingredientName: "Desi Ghee & Cooking Oil",
      unit: "L",
      direction: "in",
      delta: 20,
      previousQuantity: 0,
      newQuantity: 18,
      unitCost: 540,
      totalValue: 10800,
      reason: "Stock IN (Purchase)",
      supplierOrParty: "Dalda & Sufi Distributors",
      note: "Cooking oil & ghee tins",
      actorName: "Hamza Tariq",
      createdAt: now - 18 * hr
    }
  ];
}

// server/store/seed/operationsSeed.ts
function createInitialReservations(now, min, hr) {
  return [
    {
      id: "res-1",
      guestName: "Fatima Javed",
      phone: "+92 300 4112901",
      partySize: 4,
      timeSlot: "20:00",
      tableId: "T4",
      status: "confirmed",
      notes: "Window table preferred",
      createdAt: now - 3 * hr
    },
    {
      id: "res-2",
      guestName: "Zainab & Saad",
      phone: "+92 321 7742019",
      partySize: 2,
      timeSlot: "20:15",
      tableId: "T6",
      status: "confirmed",
      notes: "Anniversary dessert",
      createdAt: now - 2 * hr
    },
    {
      id: "res-3",
      guestName: "Umer & Friends",
      phone: "+92 333 6610455",
      partySize: 5,
      timeSlot: "Walk-in",
      tableId: null,
      status: "waitlist",
      notes: "Waiting 10 mins for VIP or Patio",
      createdAt: now - 10 * min
    }
  ];
}
function createInitialGames(now) {
  return {
    "T7-T3": {
      id: "T7-T3",
      roomLabel: "Table 07 vs Table 03",
      tableA: "T7",
      tableB: "T3",
      board: ["X", null, "O", null, "X", null, null, null, null],
      turn: "O",
      winner: null,
      mode: "pvp_tables",
      updatedAt: now - 40 * 1e3
    }
  };
}
function createInitialHistoricalSales() {
  return [
    { dateLabel: "6d ago", revenue: 34200, orders: 29, tips: 2840 },
    { dateLabel: "5d ago", revenue: 38900, orders: 33, tips: 3120 },
    { dateLabel: "4d ago", revenue: 31450, orders: 26, tips: 2490 },
    { dateLabel: "3d ago", revenue: 44800, orders: 38, tips: 3850 },
    { dateLabel: "2d ago", revenue: 51200, orders: 44, tips: 4410 },
    { dateLabel: "Yesterday", revenue: 56400, orders: 49, tips: 4920 }
  ];
}
function createInitialWaiterLogsAndReviews(now, hr) {
  const day = 24 * hr;
  const waiterServiceLogs = [
    {
      id: "wlog-1",
      waiterId: "st-waiter",
      waiterName: "Bilal Ahmed",
      tableId: "T1",
      tableLabel: "Table 01",
      reason: "Need water / cutlery",
      requestedAt: now - 3 * hr - 14 * 1e3,
      arrivedAt: now - 3 * hr,
      responseSec: 14,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-2",
      waiterId: "st-waiter",
      waiterName: "Bilal Ahmed",
      tableId: "T5",
      tableLabel: "Table 05",
      reason: "Extra napkins",
      requestedAt: now - 1.5 * hr - 18 * 1e3,
      arrivedAt: now - 1.5 * hr,
      responseSec: 18,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-3",
      waiterId: "st-waiter-2",
      waiterName: "Kamran Raza",
      tableId: "T3",
      tableLabel: "Table 03",
      reason: "Menu question",
      requestedAt: now - 2 * hr - 25 * 1e3,
      arrivedAt: now - 2 * hr,
      responseSec: 25,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-4",
      waiterId: "st-waiter-2",
      waiterName: "Kamran Raza",
      tableId: "T4",
      tableLabel: "Table 04",
      reason: "Bill assistance",
      requestedAt: now - 5 * hr - 72 * 1e3,
      arrivedAt: now - 5 * hr,
      responseSec: 72,
      guestConfirmed: "no"
    },
    {
      id: "wlog-5",
      waiterId: "st-waiter-3",
      waiterName: "Nadia Farooq",
      tableId: "T7",
      tableLabel: "Table 07",
      reason: "Need water / cutlery",
      requestedAt: now - 4 * hr - 15 * 1e3,
      arrivedAt: now - 4 * hr,
      responseSec: 15,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-6",
      waiterId: "st-waiter",
      waiterName: "Bilal Ahmed",
      tableId: "T2",
      tableLabel: "Table 02",
      reason: "Need water / cutlery",
      requestedAt: now - 2 * day - 12 * 1e3,
      arrivedAt: now - 2 * day,
      responseSec: 12,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-7",
      waiterId: "st-waiter-3",
      waiterName: "Nadia Farooq",
      tableId: "T12",
      tableLabel: "Table 12",
      reason: "Extra napkins",
      requestedAt: now - 3 * day - 19 * 1e3,
      arrivedAt: now - 3 * day,
      responseSec: 19,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-8",
      waiterId: "st-waiter-2",
      waiterName: "Kamran Raza",
      tableId: "T9",
      tableLabel: "Table 09",
      reason: "Menu question",
      requestedAt: now - 4 * day - 31 * 1e3,
      arrivedAt: now - 4 * day,
      responseSec: 31,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-9",
      waiterId: "st-waiter",
      waiterName: "Bilal Ahmed",
      tableId: "T15",
      tableLabel: "Table 15",
      reason: "Bill assistance",
      requestedAt: now - 12 * day - 16 * 1e3,
      arrivedAt: now - 12 * day,
      responseSec: 16,
      guestConfirmed: "yes"
    },
    {
      id: "wlog-10",
      waiterId: "st-waiter-3",
      waiterName: "Nadia Farooq",
      tableId: "T18",
      tableLabel: "Table 18",
      reason: "Need water / cutlery",
      requestedAt: now - 18 * day - 17 * 1e3,
      arrivedAt: now - 18 * day,
      responseSec: 17,
      guestConfirmed: "yes"
    }
  ];
  const waiterReviews = [
    {
      id: "wrev-1",
      waiterId: "st-waiter",
      waiterName: "Bilal Ahmed",
      tableId: "T1",
      tableLabel: "Table 01",
      rating: 5,
      comment: "Bilal reached the table in seconds and served politely!",
      createdAt: now - 2.5 * hr
    },
    {
      id: "wrev-2",
      waiterId: "st-waiter-3",
      waiterName: "Nadia Farooq",
      tableId: "T7",
      tableLabel: "Table 07",
      rating: 5,
      comment: "Very attentive for our family table.",
      createdAt: now - 3.8 * hr
    },
    {
      id: "wrev-3",
      waiterId: "st-waiter",
      waiterName: "Bilal Ahmed",
      tableId: "T5",
      tableLabel: "Table 05",
      rating: 5,
      comment: "Fast response and friendly Urdu hospitality.",
      createdAt: now - 1.2 * hr
    },
    {
      id: "wrev-4",
      waiterId: "st-waiter-2",
      waiterName: "Kamran Raza",
      tableId: "T3",
      tableLabel: "Table 03",
      rating: 4,
      comment: "Good service with menu suggestions.",
      createdAt: now - 2 * day
    },
    {
      id: "wrev-5",
      waiterId: "st-waiter-3",
      waiterName: "Nadia Farooq",
      tableId: "T12",
      tableLabel: "Table 12",
      rating: 5,
      comment: "Quick and courteous.",
      createdAt: now - 5 * day
    },
    {
      id: "wrev-6",
      waiterId: "st-waiter",
      waiterName: "Bilal Ahmed",
      tableId: "T15",
      tableLabel: "Table 15",
      rating: 5,
      comment: "Best waiter service in Family Hall.",
      createdAt: now - 14 * day
    },
    {
      id: "wrev-7",
      waiterId: "st-waiter-5",
      waiterName: "Hassan Nawaz",
      tableId: "T162",
      tableLabel: "Table 162",
      rating: 5,
      comment: "Outdoor lawn me service bohat tez aur professional thi!",
      createdAt: now - 2.2 * hr
    },
    {
      id: "wrev-8",
      waiterId: "st-waiter-6",
      waiterName: "Amina Tariq",
      tableId: "T188",
      tableLabel: "Table 188",
      rating: 5,
      comment: "VIP Room ki hosting aur politeness shandar thi.",
      createdAt: now - 1.1 * hr
    }
  ];
  const chefReviews = [
    {
      id: "crev-1",
      chefId: "st-chef",
      chefName: "Usman Qureshi",
      dishId: "menu-chicken-seekh",
      dishName: "Chicken Seekh",
      tableId: "T1",
      tableLabel: "Table 01",
      rating: 5,
      comment: "Charcoal smoky flavor aur masala bilkul lajawab tha!",
      suggestion: "Mint chutney thori si extra serve karein.",
      createdAt: now - 3 * hr
    },
    {
      id: "crev-2",
      chefId: "st-chef",
      chefName: "Usman Qureshi",
      dishId: "menu-paneer-tikka",
      dishName: "Paneer Tikka",
      tableId: "T5",
      tableLabel: "Table 05",
      rating: 5,
      comment: "Soft paneer aur fresh tandoori aroma!",
      createdAt: now - 1.5 * hr
    },
    {
      id: "crev-3",
      chefId: "st-chef-2",
      chefName: "Tariq Mehmood",
      dishId: "menu-veg-biryani",
      dishName: "Veg Biryani",
      tableId: "T7",
      tableLabel: "Table 07",
      rating: 5,
      comment: "Saffron basmati aroma bohat acha tha!",
      suggestion: "Biryani ke sath thora extra raita aur lemon slice add karein.",
      createdAt: now - 4 * hr
    },
    {
      id: "crev-4",
      chefId: "st-chef-5",
      chefName: "Mahira Siddiqui",
      dishId: "menu-choco-lava",
      dishName: "Choco Lava Cake",
      tableId: "T3",
      tableLabel: "Table 03",
      rating: 5,
      comment: "Warm molten chocolate center was amazing!",
      suggestion: "Vanilla scoop thora aur thanda rakhein to contrast aur acha lagta hai.",
      createdAt: now - 5 * hr
    },
    {
      id: "crev-5",
      chefId: "st-chef-4",
      chefName: "Zeeshan Haider",
      dishId: "menu-french-fries",
      dishName: "French Fries",
      tableId: "T5",
      tableLabel: "Table 05",
      rating: 5,
      comment: "Bohat crispy aur garam fries thay, bilkul oil-free feel!",
      suggestion: "Garlic mayo dip bhi options me add kar dein.",
      createdAt: now - 2.1 * hr
    }
  ];
  const restaurantFeedbacks = [
    {
      id: "rfb-1",
      tableId: "T1",
      tableLabel: "Table 01",
      rating: 5,
      comment: "Clean family hall, fast service aur khana bohat tasty!",
      suggestion: "Family hall mein halki instrumental music chalayein to aur maza aye.",
      createdAt: now - 3 * hr
    },
    {
      id: "rfb-2",
      tableId: "T5",
      tableLabel: "Table 05",
      rating: 5,
      comment: "QR menu aur waiter arrival speed kamal hai!",
      suggestion: "Weekend par Family Deal mein kulfi bhi shamil kar dein.",
      createdAt: now - 1.4 * hr
    }
  ];
  return { waiterServiceLogs, waiterReviews, chefReviews, restaurantFeedbacks };
}
function createInitialAttendanceAndSalary(staff, now, min, hr) {
  const day = 24 * hr;
  const toDateStr = (ts) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  };
  const attendanceRecords = [];
  const todayStr = toDateStr(now);
  const activeTodayIds = /* @__PURE__ */ new Set([
    "st-owner",
    "st-manager",
    "st-waiter",
    "st-waiter-5",
    "st-waiter-6",
    "st-waiter-7",
    "st-chef",
    "st-chef-2",
    "st-chef-3",
    "st-chef-4",
    "st-chef-5",
    "st-cashier"
  ]);
  for (const st of staff) {
    if (activeTodayIds.has(st.id)) {
      attendanceRecords.push({
        id: `att-${st.id}-today`,
        staffId: st.id,
        staffName: st.name,
        employeeCode: st.employeeCode || st.id.toUpperCase(),
        date: todayStr,
        status: "present",
        checkInAt: now - 3 * hr,
        checkOutAt: null,
        workedMinutes: 180,
        scheduledIn: st.dutyInTime || "09:00",
        scheduledOut: st.dutyOutTime || "18:00",
        dutyNote: st.assignedDutyNote || "",
        method: "qr_scan"
      });
    }
    const pastOffsets = [1, 2, 3, 4, 5, 7, 9, 11, 14, 18, 22, 26, 32, 38];
    pastOffsets.forEach((dOff, i) => {
      const ts = now - dOff * day;
      const isLeave = st.id === "st-waiter-2" && dOff === 3 || st.id === "st-waiter-3" && dOff === 11 || st.id === "st-waiter" && dOff === 22 || st.id === "st-waiter-4" && dOff === 7;
      if (isLeave) {
        attendanceRecords.push({
          id: `att-${st.id}-d${dOff}`,
          staffId: st.id,
          staffName: st.name,
          employeeCode: st.employeeCode || st.id.toUpperCase(),
          date: toDateStr(ts),
          status: "leave",
          checkInAt: null,
          checkOutAt: null,
          workedMinutes: 0,
          scheduledIn: st.dutyInTime || "09:00",
          scheduledOut: st.dutyOutTime || "18:00",
          leaveReason: i % 2 === 0 ? "Weekly / Family Leave" : "Casual Leave",
          method: "manual"
        });
      } else {
        const mins = 480 + (i * 25 + st.name.length * 7) % 75;
        attendanceRecords.push({
          id: `att-${st.id}-d${dOff}`,
          staffId: st.id,
          staffName: st.name,
          employeeCode: st.employeeCode || st.id.toUpperCase(),
          date: toDateStr(ts),
          status: i % 5 === 4 ? "late" : "present",
          checkInAt: ts - 9 * hr,
          checkOutAt: ts - 9 * hr + mins * min,
          workedMinutes: mins,
          scheduledIn: st.dutyInTime || "09:00",
          scheduledOut: st.dutyOutTime || "18:00",
          dutyNote: st.assignedDutyNote || "",
          method: i % 3 === 0 ? "manual" : "qr_scan"
        });
      }
    });
  }
  const salaryTransactions = [
    {
      id: "sal-tx-1",
      staffId: "st-waiter",
      staffName: "Bilal Ahmed",
      type: "advance",
      amount: 4e3,
      note: "Mid-month family medical advance",
      actorName: "Hamza Tariq",
      createdAt: now - 4 * 24 * hr
    },
    {
      id: "sal-tx-2",
      staffId: "st-waiter-2",
      staffName: "Kamran Raza",
      type: "advance",
      amount: 6e3,
      note: "Cash advance against salary",
      actorName: "Ayesha Siddiqui",
      createdAt: now - 5 * 24 * hr
    },
    {
      id: "sal-tx-3",
      staffId: "st-waiter-2",
      staffName: "Kamran Raza",
      type: "deduction",
      amount: 500,
      note: "Uniform & crockery breakage deduction",
      actorName: "Ayesha Siddiqui",
      createdAt: now - 2 * 24 * hr
    },
    {
      id: "sal-tx-4",
      staffId: "st-chef",
      staffName: "Usman Qureshi",
      type: "advance",
      amount: 8e3,
      note: "Home utility advance",
      actorName: "Hamza Tariq",
      createdAt: now - 6 * 24 * hr
    },
    {
      id: "sal-tx-5",
      staffId: "st-waiter",
      staffName: "Bilal Ahmed",
      type: "reward",
      amount: 500,
      note: "Top Guest Review Star Bonus",
      actorName: "Hamza Tariq",
      createdAt: now - 1 * 24 * hr
    }
  ];
  return { attendanceRecords, salaryTransactions };
}
function createInitialProEntities(now, hr) {
  const day = 24 * hr;
  const branches = [
    {
      id: "br-main",
      name: "Gulberg Main Branch",
      city: "Lahore",
      address: "MM Alam Road, Gulberg III, Lahore",
      phone: "+92 42 35751122",
      active: true
    },
    {
      id: "br-dha",
      name: "DHA Phase 5 Branch",
      city: "Lahore",
      address: "Commercial Sector C, DHA Phase 5, Lahore",
      phone: "+92 42 37184455",
      active: true
    },
    {
      id: "br-jt",
      name: "Johar Town Branch",
      city: "Lahore",
      address: "G1 Market Main Boulevard, Johar Town, Lahore",
      phone: "+92 42 35319900",
      active: true
    }
  ];
  const riders = [
    {
      id: "rid-1",
      name: "Faisal Rider",
      phone: "+92 300 4411882",
      vehicleNumber: "LEB-4412",
      status: "on_delivery",
      deliveriesCompleted: 18
    },
    {
      id: "rid-2",
      name: "Bilal Bike",
      phone: "+92 322 7788991",
      vehicleNumber: "LER-9021",
      status: "available",
      deliveriesCompleted: 14
    },
    {
      id: "rid-3",
      name: "Asif Express",
      phone: "+92 331 5544223",
      vehicleNumber: "LEA-7734",
      status: "available",
      deliveriesCompleted: 11
    }
  ];
  const customers = [
    {
      id: "cust-1",
      name: "Ahmed Raza",
      phone: "0300-4411223",
      address: "House 42, Block H, Gulberg II, Lahore",
      visitCount: 6,
      totalSpent: 14200,
      loyaltyPoints: 340,
      lastVisitAt: now - 2 * hr,
      notes: "Extra mint chutney with seekh kebab",
      createdAt: now - 30 * day
    },
    {
      id: "cust-2",
      name: "Zainab Khan",
      phone: "0321-8899441",
      address: "Flat 12, Askari 11, Lahore",
      visitCount: 4,
      totalSpent: 9850,
      loyaltyPoints: 220,
      lastVisitAt: now - 4 * hr,
      notes: "Prefers family lounge & JazzCash",
      createdAt: now - 25 * day
    },
    {
      id: "cust-3",
      name: "Saad Malik",
      phone: "0333-5511990",
      address: "Street 14, DHA Phase 5, Lahore",
      visitCount: 8,
      totalSpent: 21400,
      loyaltyPoints: 510,
      lastVisitAt: now - 1 * day,
      notes: "Regular weekend biryani family deal order",
      createdAt: now - 40 * day
    },
    {
      id: "cust-4",
      name: "Hina Tariq",
      phone: "0345-7722334",
      address: "Block G3, Johar Town, Lahore",
      visitCount: 3,
      totalSpent: 5400,
      loyaltyPoints: 115,
      lastVisitAt: now - 3 * day,
      createdAt: now - 15 * day
    },
    {
      id: "cust-5",
      name: "Omer Farooq",
      phone: "0312-9900112",
      address: "Model Town Link Road, Lahore",
      visitCount: 5,
      totalSpent: 11800,
      loyaltyPoints: 280,
      lastVisitAt: now - 6 * hr,
      createdAt: now - 20 * day
    }
  ];
  const expenses = [
    {
      id: "exp-1",
      title: "Commercial Gas Cylinder Refill",
      category: "Utilities (Bijli / Gas)",
      amount: 3200,
      source: "Cash Drawer",
      note: "Tandoor & main range evening backup cylinder",
      actorName: "Ayesha Siddiqui",
      branchId: "br-main",
      branchName: "Gulberg Main Branch",
      createdAt: now - 4 * hr
    },
    {
      id: "exp-2",
      title: "Sabzi Mandi Morning Cash Purchase",
      category: "Kitchen Supplies",
      amount: 1850,
      source: "Cash Drawer",
      note: "Fresh coriander, green chilies, tomatoes, onions",
      actorName: "Usman Qureshi",
      branchId: "br-main",
      branchName: "Gulberg Main Branch",
      createdAt: now - 7 * hr
    },
    {
      id: "exp-3",
      title: "Staff Lunch & Evening Chai",
      category: "Staff Meal / Tea",
      amount: 650,
      source: "Cash Drawer",
      note: "Milk, tea leaves, sugar for kitchen & waiters",
      actorName: "Bilal Ahmed",
      branchId: "br-main",
      branchName: "Gulberg Main Branch",
      createdAt: now - 2 * hr
    },
    {
      id: "exp-4",
      title: "Electricity & Generator Diesel",
      category: "Utilities (Bijli / Gas)",
      amount: 14500,
      source: "Bank / JazzCash",
      note: "Backup generator fuel & weekly utility top-up",
      actorName: "Hamza Tariq",
      branchId: "br-main",
      branchName: "Gulberg Main Branch",
      createdAt: now - 1 * day
    }
  ];
  const suppliers = [
    {
      id: "sup-1",
      name: "Royal Grain Co.",
      phone: "+92 300 8421100",
      category: "Grains & Rice",
      openingBalance: 12e3,
      totalCredit: 28e3,
      totalPaid: 22e3,
      balance: 18e3,
      notes: "Super Basmati Sella & Atta monthly credit account",
      createdAt: now - 30 * day,
      updatedAt: now - 1 * day
    },
    {
      id: "sup-2",
      name: "Dalda & Sufi Distributors",
      phone: "+92 321 4455901",
      category: "Cooking Oil & Ghee",
      openingBalance: 5e3,
      totalCredit: 21600,
      totalPaid: 15e3,
      balance: 11600,
      notes: "Ghee & 16L cooking oil tins",
      createdAt: now - 25 * day,
      updatedAt: now - 18 * hr
    },
    {
      id: "sup-3",
      name: "FarmFresh Meats",
      phone: "+92 333 7711220",
      category: "Proteins",
      openingBalance: 0,
      totalCredit: 34500,
      totalPaid: 26e3,
      balance: 8500,
      notes: "Daily morning boneless chicken & mutton supply",
      createdAt: now - 20 * day,
      updatedAt: now - 8 * hr
    },
    {
      id: "sup-4",
      name: "Haleeb Dairy Direct",
      phone: "+92 345 9911004",
      category: "Dairy",
      openingBalance: 2500,
      totalCredit: 14e3,
      totalPaid: 12500,
      balance: 4e3,
      notes: "Fresh paneer, cream, yogurt & butter",
      createdAt: now - 18 * day,
      updatedAt: now - 2 * day
    }
  ];
  const supplierTransactions = [
    {
      id: "stx-1",
      supplierId: "sup-3",
      supplierName: "FarmFresh Meats",
      type: "credit_purchase",
      amount: 14500,
      invoiceRef: "INV-FF-882",
      note: "50 kg chicken boneless morning delivery",
      actorName: "Ayesha Siddiqui",
      createdAt: now - 8 * hr
    },
    {
      id: "stx-2",
      supplierId: "sup-3",
      supplierName: "FarmFresh Meats",
      type: "payment",
      amount: 1e4,
      method: "Bank Transfer",
      invoiceRef: "PAY-401",
      note: "Partial settlement via Meezan Bank",
      actorName: "Hamza Tariq",
      createdAt: now - 6 * hr
    },
    {
      id: "stx-3",
      supplierId: "sup-2",
      supplierName: "Dalda & Sufi Distributors",
      type: "credit_purchase",
      amount: 10800,
      invoiceRef: "INV-DS-319",
      note: "20L Desi Ghee & Cooking Oil tins",
      actorName: "Hamza Tariq",
      createdAt: now - 18 * hr
    },
    {
      id: "stx-4",
      supplierId: "sup-1",
      supplierName: "Royal Grain Co.",
      type: "payment",
      amount: 12e3,
      method: "Cash",
      invoiceRef: "PAY-398",
      note: "Weekly basmati rice khata payment",
      actorName: "Hamza Tariq",
      createdAt: now - 1 * day
    }
  ];
  const shiftClosings = [
    {
      id: "shf-prev-1",
      branchId: "br-main",
      branchName: "Gulberg Main Branch",
      openedByStaffName: "Ayesha Siddiqui",
      closedByStaffName: "Hamza Tariq",
      openedAt: now - 30 * hr,
      closedAt: now - 16 * hr,
      openingCash: 1e4,
      cashSales: 22400,
      cardSales: 14800,
      jazzCashSales: 11200,
      bankSales: 8e3,
      totalSales: 56400,
      cashExpensesPaid: 4300,
      expectedCashInDrawer: 28100,
      actualCountedCash: 28050,
      variance: -50,
      orderCount: 49,
      notes: "Yesterday night closing balanced within Rs. 50."
    }
  ];
  return { branches, riders, customers, expenses, suppliers, supplierTransactions, shiftClosings };
}

// server/store/seedData.ts
function createInitialState() {
  const now = Date.now();
  const min = 60 * 1e3;
  const hr = 60 * min;
  const staff = createInitialStaff();
  const { waiterServiceLogs, waiterReviews, chefReviews, restaurantFeedbacks } = createInitialWaiterLogsAndReviews(now, hr);
  const { attendanceRecords, salaryTransactions } = createInitialAttendanceAndSalary(staff, now, min, hr);
  const { branches, riders, customers, expenses, suppliers, supplierTransactions, shiftClosings } = createInitialProEntities(now, hr);
  return {
    settings: {
      brandName: "Howweb Labs",
      restaurantName: "Spice Garden",
      wifiSsid: "SPICE-GARDEN",
      wifiPassword: "tasty@2026",
      currency: "Rs. ",
      requirePinForSwitch: true,
      strictDeviceLock: true,
      kdsTargetMinutes: 15,
      payrollRules: { ...DEFAULT_PAYROLL_RULES },
      inventoryDefaultsSeededV2: true,
      gstPct: 5,
      serviceChargePct: 0,
      activeBranchId: "br-main",
      shiftOpeningCash: 1e4,
      shiftOpenedAt: now - 16 * hr,
      proFeaturesSeededV1: true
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
    nextTokenSeq: 203
  };
}

// server/store/persistence.ts
var IS_VERCEL2 = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION);
var DATA_DIR = IS_VERCEL2 ? path.resolve(os.tmpdir(), "howweb-labs-pos") : path.resolve(process.cwd(), "data");
var DATA_FILE = path.resolve(DATA_DIR, "restaurant-state.json");
var REDIS_STATE_KEY = "howweb_labs_prod_state_v1";
function getCloudRedisConfig() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}
function isCloudRedisConfigured() {
  return Boolean(getCloudRedisConfig());
}
async function loadStateFromCloudRedis() {
  const cfg = getCloudRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(["GET", REDIS_STATE_KEY])
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data.result !== "string" || !data.result) return null;
    const parsed = JSON.parse(data.result);
    if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.menu)) {
      return migrateParsedState(parsed, false);
    }
    return null;
  } catch (err) {
    console.error("Upstash Redis load error:", err);
    return null;
  }
}
async function saveStateToCloudRedis(snapshot) {
  const cfg = getCloudRedisConfig();
  if (!cfg) return false;
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(["SET", REDIS_STATE_KEY, JSON.stringify(snapshot)])
    });
    return res.ok;
  } catch (err) {
    console.error("Upstash Redis save error:", err);
    return false;
  }
}
function persistStateSync(snapshot) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2), "utf8");
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error("Persist state error:", err);
  }
}
function migrateParsedState(parsed, persistLocal = true) {
  const seed = createInitialState();
  for (const item of parsed.menu) {
    const match = seed.menu.find((s) => s.id === item.id);
    if (match) {
      if (!item.subCategory) item.subCategory = match.subCategory;
      if (!item.imageUrl) item.imageUrl = match.imageUrl;
    }
  }
  const existingIds = new Set(parsed.tables.map((t) => t.id));
  let addedTables = false;
  for (const seedTable of seed.tables) {
    if (!existingIds.has(seedTable.id)) {
      parsed.tables.push(seedTable);
      addedTables = true;
    }
  }
  let migrated = false;
  if (!Array.isArray(parsed.tableZones) || parsed.tableZones.length === 0) {
    parsed.tableZones = [...seed.tableZones];
    for (const t of parsed.tables) {
      if (t.zone === "Main Dining") t.zone = "Main Hall";
      else if (t.zone === "Patio") t.zone = "Outdoor Tables";
      else if (t.zone === "VIP Lounge") t.zone = "Room Tables";
    }
    migrated = true;
  }
  const zoneSet = new Set(parsed.tableZones);
  for (const t of parsed.tables) {
    if (t.zone && !zoneSet.has(t.zone)) {
      parsed.tableZones.push(t.zone);
      zoneSet.add(t.zone);
      migrated = true;
    }
    if (!t.tablePin || !/^\d{4}$/.test(t.tablePin)) {
      t.tablePin = generateTablePin();
      migrated = true;
    }
    if (!t.guestSessionNonce) {
      t.guestSessionNonce = crypto8.randomBytes(6).toString("hex");
      migrated = true;
    }
    if (typeof t.guestAccessEpoch !== "number") {
      t.guestAccessEpoch = 1;
      migrated = true;
    }
    if (typeof t.guestAccessLocked !== "boolean") {
      t.guestAccessLocked = false;
      migrated = true;
    }
    if (t.guestCheckInRequest === void 0) {
      t.guestCheckInRequest = null;
    }
    if (t.vacatedAt === void 0) {
      t.vacatedAt = t.status === "free" ? Date.now() : null;
      migrated = true;
    }
  }
  if (parsed.settings && (!parsed.settings.brandName || parsed.settings.brandName === "WebSoln Labs")) {
    parsed.settings.brandName = "Howweb Labs";
    migrated = true;
  }
  if (parsed.settings && parsed.settings.currency === "\u20B9") {
    parsed.settings.currency = "Rs. ";
    migrated = true;
  }
  if (Array.isArray(parsed.staff)) {
    for (const st of parsed.staff) {
      const seedStaff = seed.staff.find((s) => s.id === st.id);
      if (seedStaff && st.email.endsWith("@spicegarden.in")) {
        st.name = seedStaff.name;
        st.email = seedStaff.email;
        migrated = true;
      }
    }
  }
  if (Array.isArray(parsed.payments)) {
    for (const pay of parsed.payments) {
      if (pay.method === "Google Pay") {
        pay.method = "JazzCash";
        migrated = true;
      }
      if (pay.emailSentTo === "ananya.sharma@example.com") {
        pay.emailSentTo = "zainab.khan@example.pk";
        migrated = true;
      } else if (pay.emailSentTo === "kabir.g@example.com") {
        pay.emailSentTo = "saad.raza@example.pk";
        migrated = true;
      }
      for (const it of pay.items || []) {
        if (it.name === "Alphonso Lassi") {
          it.name = "Chaunsa Mango Lassi";
          migrated = true;
        }
      }
    }
  }
  if (Array.isArray(parsed.inventory)) {
    for (const inv of parsed.inventory) {
      const seedInv = seed.inventory.find((s) => s.id === inv.id);
      if (inv.supplier === "Amul Dairy Direct") {
        inv.supplier = "Haleeb Dairy Direct";
        migrated = true;
      } else if (inv.supplier === "Blue Tokai Wholesale") {
        inv.supplier = "Lahore Roasters Co.";
        migrated = true;
      }
      if (inv.name === "Idaho Fry Potatoes") {
        inv.name = "Punjab Fresh Potatoes";
        migrated = true;
      } else if (inv.name === "Kagzi Fresh Limes") {
        inv.name = "Pakistani Fresh Limes";
        migrated = true;
      }
      if (!inv.urduName && seedInv?.urduName) {
        inv.urduName = seedInv.urduName;
        migrated = true;
      }
      if (typeof inv.totalInQty !== "number") {
        inv.totalInQty = seedInv?.totalInQty ?? inv.quantity;
        inv.totalOutQty = seedInv?.totalOutQty ?? 0;
        inv.totalInAmount = seedInv?.totalInAmount ?? Math.round(inv.quantity * inv.unitCost);
        inv.totalOutAmount = seedInv?.totalOutAmount ?? 0;
        migrated = true;
      }
    }
    if (!parsed.settings.inventoryDefaultsSeededV2) {
      const invIds = new Set(parsed.inventory.map((x) => x.id));
      for (const extraId of ["ing-ghee", "ing-eggs", "ing-napkins"]) {
        if (!invIds.has(extraId)) {
          const seedExtra = seed.inventory.find((s) => s.id === extraId);
          if (seedExtra) parsed.inventory.push(seedExtra);
        }
      }
      parsed.settings.inventoryDefaultsSeededV2 = true;
      migrated = true;
    }
  }
  if (Array.isArray(parsed.inventoryLogs)) {
    for (const log of parsed.inventoryLogs) {
      if (log.ingredientName === "Kagzi Fresh Limes") {
        log.ingredientName = "Pakistani Fresh Limes";
        migrated = true;
      }
      if (log.actorName.includes("Rohan Verma")) {
        log.actorName = log.actorName.replace("Rohan Verma", "Bilal Ahmed");
        migrated = true;
      } else if (log.actorName.includes("Priya Nair")) {
        log.actorName = log.actorName.replace("Priya Nair", "Ayesha Siddiqui");
        migrated = true;
      }
      if (!log.direction) {
        log.direction = log.delta >= 0 ? "in" : "out";
        migrated = true;
      }
      if (!log.unit) {
        const matchedInv = parsed.inventory.find((x) => x.id === log.ingredientId);
        log.unit = matchedInv?.unit || "unit";
        migrated = true;
      }
      if (typeof log.totalValue !== "number") {
        const matchedInv = parsed.inventory.find((x) => x.id === log.ingredientId);
        const rate = log.unitCost ?? matchedInv?.unitCost ?? 0;
        log.unitCost = rate;
        log.totalValue = Math.round(Math.abs(log.delta) * rate);
        migrated = true;
      }
    }
  }
  if (Array.isArray(parsed.reservations)) {
    for (const resv of parsed.reservations) {
      const seedRes = seed.reservations.find((r) => r.id === resv.id);
      if (seedRes && resv.phone.startsWith("+91")) {
        resv.guestName = seedRes.guestName;
        resv.phone = seedRes.phone;
        migrated = true;
      }
    }
  }
  for (const item of parsed.menu) {
    const match = seed.menu.find((s) => s.id === item.id);
    if (match) {
      if (!item.subCategory) item.subCategory = match.subCategory;
      if (!item.imageUrl) item.imageUrl = match.imageUrl;
      if (!item.prepMode) {
        item.prepMode = match.prepMode || "cook_to_order";
        if (match.prepMode === "pre_made" && item.prepMinutes > 5) {
          item.prepMinutes = match.prepMinutes;
        }
        migrated = true;
      }
      if (!item.chefId) {
        item.chefId = match.chefId;
        item.chefName = match.chefName;
        migrated = true;
      }
      if (item.name === "Alphonso Lassi" || item.description.includes("Kagzi") || item.description.includes("Ratnagiri") || item.description.includes("Kashmiri")) {
        item.name = match.name;
        item.description = match.description;
        migrated = true;
      }
    } else if (!item.prepMode) {
      item.prepMode = "cook_to_order";
      migrated = true;
    }
  }
  if (Array.isArray(parsed.deals)) {
    for (const deal of parsed.deals) {
      if (deal.description.includes("Alphonso Lassi")) {
        deal.description = deal.description.replace("Alphonso Lassi", "Chaunsa Mango Lassi");
        migrated = true;
      }
    }
  }
  if (!parsed.settings.kdsTargetMinutes || parsed.settings.kdsTargetMinutes < 1) {
    parsed.settings.kdsTargetMinutes = 15;
    migrated = true;
  }
  if (!parsed.settings.payrollRules) {
    parsed.settings.payrollRules = { ...DEFAULT_PAYROLL_RULES };
    migrated = true;
  } else {
    parsed.settings.payrollRules = {
      ...DEFAULT_PAYROLL_RULES,
      ...parsed.settings.payrollRules
    };
  }
  if (!Array.isArray(parsed.salaryTransactions)) {
    parsed.salaryTransactions = seed.salaryTransactions;
    migrated = true;
  }
  if (!Array.isArray(parsed.waiterServiceLogs)) {
    parsed.waiterServiceLogs = seed.waiterServiceLogs;
    migrated = true;
  }
  if (!Array.isArray(parsed.waiterReviews)) {
    parsed.waiterReviews = seed.waiterReviews;
    migrated = true;
  }
  if (!Array.isArray(parsed.chefReviews)) {
    parsed.chefReviews = seed.chefReviews;
    migrated = true;
  } else {
    for (const crev of parsed.chefReviews) {
      if (!crev.suggestion) {
        const seedCrev = seed.chefReviews.find((s) => s.id === crev.id);
        if (seedCrev?.suggestion) {
          crev.suggestion = seedCrev.suggestion;
          migrated = true;
        }
      }
    }
  }
  if (Array.isArray(parsed.orders)) {
    const existingOrderIds = new Set(parsed.orders.map((o) => o.id));
    for (const seedOrd of seed.orders) {
      if (["ord-125", "ord-126", "ord-127"].includes(seedOrd.id) && !existingOrderIds.has(seedOrd.id)) {
        parsed.orders.push(seedOrd);
        existingOrderIds.add(seedOrd.id);
        migrated = true;
      }
    }
    const nowTs = Date.now();
    const twoHrs = 2 * 60 * 60 * 1e3;
    const demoOffsets = {
      "ord-128": 5 * 60 * 1e3,
      "ord-129": 2.5 * 60 * 1e3,
      "ord-130": 3.5 * 60 * 1e3,
      "ord-131": 7.5 * 60 * 1e3,
      "ord-132": 45 * 1e3
    };
    for (const ord of parsed.orders) {
      let itemMigrated = false;
      for (const oi of ord.items || []) {
        if (!oi.prepMode) {
          const menuDef = parsed.menu.find((m) => m.id === oi.menuItemId);
          oi.prepMode = menuDef?.prepMode || "cook_to_order";
          if ((ord.status === "in_kitchen" || ord.status === "ready" || ord.status === "pending_staff") && oi.status !== "served") {
            if (oi.prepMode === "pre_made" && oi.status !== "ready") {
              oi.status = "ready";
              oi.preparedByStaffId = oi.preparedByStaffId || menuDef?.chefId || "st-chef-2";
              oi.preparedByStaffName = oi.preparedByStaffName || menuDef?.chefName || "Tariq Mehmood";
              oi.preparedAt = oi.preparedAt || nowTs;
            } else if (ord.id === "ord-128" && oi.id === "oi-3" && oi.status === "ready") {
              oi.status = "preparing";
            }
          }
          itemMigrated = true;
          migrated = true;
        }
      }
      if (itemMigrated && demoOffsets[ord.id] !== void 0 && (ord.status === "in_kitchen" || ord.status === "pending_staff") && nowTs - ord.createdAt > twoHrs) {
        const off = demoOffsets[ord.id];
        ord.createdAt = nowTs - off - 30 * 1e3;
        if (ord.acceptedAt) ord.acceptedAt = nowTs - off;
        migrated = true;
      }
    }
  }
  if (!Array.isArray(parsed.restaurantFeedbacks)) {
    parsed.restaurantFeedbacks = seed.restaurantFeedbacks;
    migrated = true;
  }
  if (Array.isArray(parsed.staff)) {
    const staffIds = new Set(parsed.staff.map((s) => s.id));
    const newlyAddedIds = /* @__PURE__ */ new Set();
    for (const seedSt of seed.staff) {
      if (!staffIds.has(seedSt.id)) {
        parsed.staff.push(seedSt);
        staffIds.add(seedSt.id);
        newlyAddedIds.add(seedSt.id);
        migrated = true;
      }
    }
    if (newlyAddedIds.size > 0) {
      if (Array.isArray(parsed.attendanceRecords)) {
        const attIds = new Set(parsed.attendanceRecords.map((a) => a.id));
        for (const seedAtt of seed.attendanceRecords) {
          if (newlyAddedIds.has(seedAtt.staffId) && !attIds.has(seedAtt.id)) {
            parsed.attendanceRecords.push(seedAtt);
          }
        }
      }
      if (Array.isArray(parsed.waiterReviews)) {
        const wRevIds = new Set(parsed.waiterReviews.map((r) => r.id));
        for (const r of seed.waiterReviews) {
          if (!wRevIds.has(r.id)) parsed.waiterReviews.push(r);
        }
      }
      if (Array.isArray(parsed.chefReviews)) {
        const cRevIds = new Set(parsed.chefReviews.map((r) => r.id));
        for (const r of seed.chefReviews) {
          if (!cRevIds.has(r.id)) parsed.chefReviews.push(r);
        }
      }
      for (const m of parsed.menu) {
        if (["menu-french-fries", "menu-spring-roll", "menu-veg-pakora"].includes(m.id)) {
          m.chefId = "st-chef-4";
          m.chefName = "Zeeshan Haider";
        } else if (["menu-choco-lava", "menu-mango-lassi"].includes(m.id)) {
          m.chefId = "st-chef-5";
          m.chefName = "Mahira Siddiqui";
        }
      }
    }
    for (const st of parsed.staff) {
      const seedMatch = seed.staff.find((s) => s.id === st.id);
      if (typeof st.baseSalary !== "number" || st.baseSalary <= 0) {
        const fallbackByRole = {
          owner: 15e4,
          manager: 75e3,
          chef: 65e3,
          cashier: 45e3,
          waiter: 35e3
        };
        st.baseSalary = seedMatch?.baseSalary ?? fallbackByRole[st.role] ?? 35e3;
        st.advanceTaken = st.advanceTaken ?? seedMatch?.advanceTaken ?? 0;
        st.extraDeduction = st.extraDeduction ?? seedMatch?.extraDeduction ?? 0;
        migrated = true;
      }
      if (typeof st.advanceTaken !== "number") {
        st.advanceTaken = seedMatch?.advanceTaken ?? 0;
        migrated = true;
      }
      if (typeof st.extraDeduction !== "number") {
        st.extraDeduction = seedMatch?.extraDeduction ?? 0;
        migrated = true;
      }
      if (typeof st.reviewsCount !== "number") {
        st.reviewsCount = seedMatch?.reviewsCount ?? 0;
        st.rewardsGiven = seedMatch?.rewardsGiven ?? 0;
        st.bonusTotal = seedMatch?.bonusTotal ?? 0;
        migrated = true;
      }
      if (!st.employeeCode) {
        const prefixMap = {
          owner: "OWN",
          manager: "MGR",
          waiter: "WTR",
          chef: "CHF",
          cashier: "CSH"
        };
        const idx = parsed.staff.indexOf(st) + 101;
        st.employeeCode = seedMatch?.employeeCode || `SG-${prefixMap[st.role] || "STF"}-${idx}`;
        migrated = true;
      }
      if (!st.gender) {
        st.gender = seedMatch?.gender || "male";
        migrated = true;
      }
      if (!st.fatherName && seedMatch?.fatherName) {
        st.fatherName = seedMatch.fatherName;
        migrated = true;
      }
      if (!st.phone && seedMatch?.phone) {
        st.phone = seedMatch.phone;
        migrated = true;
      }
      if (!st.address && seedMatch?.address) {
        st.address = seedMatch.address;
        migrated = true;
      }
      if (!st.emergencyContactName && seedMatch?.emergencyContactName) {
        st.emergencyContactName = seedMatch.emergencyContactName;
        migrated = true;
      }
      if (!st.emergencyPhone && seedMatch?.emergencyPhone) {
        st.emergencyPhone = seedMatch.emergencyPhone;
        migrated = true;
      }
      if (!st.cnic && seedMatch?.cnic) {
        st.cnic = seedMatch.cnic;
        migrated = true;
      }
      if (!st.bloodGroup && seedMatch?.bloodGroup) {
        st.bloodGroup = seedMatch.bloodGroup;
        migrated = true;
      }
      if (!st.joiningDate && seedMatch?.joiningDate) {
        st.joiningDate = seedMatch.joiningDate;
        migrated = true;
      }
      if (st.photoUrl === void 0) {
        st.photoUrl = null;
        migrated = true;
      }
      if (!st.dutyInTime) {
        st.dutyInTime = seedMatch?.dutyInTime || "09:00";
        st.dutyOutTime = seedMatch?.dutyOutTime || "18:00";
        st.weeklyOffDay = seedMatch?.weeklyOffDay || "Sunday";
        st.assignedDutyZone = seedMatch?.assignedDutyZone || "Main Hall";
        st.assignedTableFrom = seedMatch?.assignedTableFrom ?? null;
        st.assignedTableTo = seedMatch?.assignedTableTo ?? null;
        st.assignedDutyNote = seedMatch?.assignedDutyNote || "";
        migrated = true;
      }
    }
  }
  if (!Array.isArray(parsed.attendanceRecords)) {
    parsed.attendanceRecords = seed.attendanceRecords;
    if (Array.isArray(parsed.staff)) {
      const todayKey = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      for (const st of parsed.staff) {
        const openToday = parsed.attendanceRecords.some(
          (a) => a.staffId === st.id && a.date === todayKey && a.checkInAt && !a.checkOutAt
        );
        if (st.role === "waiter") {
          st.shiftStatus = openToday ? "on_duty" : "off_duty";
        }
      }
    }
    migrated = true;
  }
  if (!Array.isArray(parsed.authorizedDevices)) {
    parsed.authorizedDevices = [];
    migrated = true;
  }
  if (!Array.isArray(parsed.devicePairingTickets)) {
    parsed.devicePairingTickets = [];
    migrated = true;
  }
  if (parsed.settings && typeof parsed.settings.strictDeviceLock !== "boolean") {
    parsed.settings.strictDeviceLock = true;
    migrated = true;
  }
  if (parsed.settings && typeof parsed.settings.requireTableSessionLock !== "boolean") {
    parsed.settings.requireTableSessionLock = true;
    migrated = true;
  }
  if (parsed.rolePermissions) {
    for (const rKey of ["manager", "waiter", "chef", "cashier"]) {
      if (Array.isArray(parsed.rolePermissions[rKey]) && parsed.rolePermissions[rKey].includes("rbac:manage")) {
        parsed.rolePermissions[rKey] = parsed.rolePermissions[rKey].filter(
          (p) => p !== "rbac:manage"
        );
        migrated = true;
      }
    }
    if (Array.isArray(parsed.rolePermissions.owner) && !parsed.rolePermissions.owner.includes("rbac:manage")) {
      parsed.rolePermissions.owner.push("rbac:manage");
      migrated = true;
    }
  }
  if (!Array.isArray(parsed.branches) || parsed.branches.length === 0) {
    parsed.branches = seed.branches;
    migrated = true;
  }
  if (!Array.isArray(parsed.riders)) {
    parsed.riders = seed.riders;
    migrated = true;
  }
  if (!Array.isArray(parsed.expenses)) {
    parsed.expenses = seed.expenses;
    migrated = true;
  }
  if (!Array.isArray(parsed.suppliers)) {
    parsed.suppliers = seed.suppliers;
    migrated = true;
  }
  if (!Array.isArray(parsed.supplierTransactions)) {
    parsed.supplierTransactions = seed.supplierTransactions;
    migrated = true;
  }
  if (!Array.isArray(parsed.shiftClosings)) {
    parsed.shiftClosings = seed.shiftClosings;
    migrated = true;
  }
  if (!Array.isArray(parsed.customers)) {
    parsed.customers = seed.customers;
    migrated = true;
  }
  if (!Array.isArray(parsed.guestMessages)) {
    parsed.guestMessages = [];
    migrated = true;
  }
  if (typeof parsed.settings.gstPct !== "number") {
    parsed.settings.gstPct = 5;
    migrated = true;
  }
  if (typeof parsed.settings.serviceChargePct !== "number") {
    parsed.settings.serviceChargePct = 0;
    migrated = true;
  }
  if (!parsed.settings.activeBranchId) {
    parsed.settings.activeBranchId = parsed.branches[0]?.id || "br-main";
    migrated = true;
  }
  if (typeof parsed.settings.shiftOpeningCash !== "number") {
    parsed.settings.shiftOpeningCash = 1e4;
    parsed.settings.shiftOpenedAt = Date.now() - 12 * 60 * 60 * 1e3;
    migrated = true;
  }
  if (typeof parsed.nextTokenSeq !== "number") {
    parsed.nextTokenSeq = 203;
    migrated = true;
  }
  if (!parsed.settings.proFeaturesSeededV1) {
    const existingIds2 = new Set(parsed.orders.map((o) => o.id));
    for (const extraOrd of seed.orders) {
      if ((extraOrd.id === "ord-133" || extraOrd.id === "ord-134") && !existingIds2.has(extraOrd.id)) {
        parsed.orders.unshift(extraOrd);
      }
    }
    if ((parsed.nextOrderSeq || 0) < 135) parsed.nextOrderSeq = 135;
    parsed.settings.proFeaturesSeededV1 = true;
    migrated = true;
  }
  if (addedTables || !Array.isArray(parsed.deals) || parsed.deals.length === 0 || migrated) {
    if (!Array.isArray(parsed.deals) || parsed.deals.length === 0) {
      parsed.deals = seed.deals;
    }
    if (addedTables) {
      parsed.tables.sort((a, b) => a.number - b.number);
    }
    if (persistLocal) {
      persistStateSync(parsed);
    }
  }
  return parsed;
}
function loadAndMigrateState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.menu)) {
        return migrateParsedState(parsed, true);
      }
    }
  } catch (err) {
    console.error("Failed to load persisted state, initializing fresh:", err);
  }
  const fresh = createInitialState();
  persistStateSync(fresh);
  return fresh;
}

// server/store.ts
var RestaurantStore = class {
  constructor() {
    this.saveTimer = null;
    this.dirty = false;
    // Auth, Pairing, RBAC, Staff, Attendance & Payroll
    this.getPublicState = () => this.authStaff.getPublicState();
    this.getGuestSafeState = () => this.authStaff.getGuestSafeState();
    this.getScopedStateForStaff = (staffId) => this.authStaff.getScopedStateForStaff(staffId);
    this.hasPermission = (...a) => this.authStaff.hasPermission(...a);
    this.verifyOwnerPasscode = (passcode) => this.authStaff.verifyOwnerPasscode(passcode);
    this.claimPrimaryOwnerPasscode = (passcode) => this.authStaff.claimPrimaryOwnerPasscode(passcode);
    this.authenticateStaff = (staffId, pin) => this.authStaff.authenticateStaff(staffId, pin);
    this.setStaffPin = (staffId, pin) => this.authStaff.setStaffPin(staffId, pin);
    this.toggleRequirePin = (requirePin) => this.authStaff.toggleRequirePin(requirePin);
    this.toggleStrictDeviceLock = (strict) => this.authStaff.toggleStrictDeviceLock(strict);
    this.createDevicePairingTicket = (staffId, deviceName, replaceExisting = false) => this.authStaff.createDevicePairingTicket(staffId, deviceName, replaceExisting);
    this.redeemPairingCode = (code, deviceName, ua, hardwareId, hardwareLabel) => this.authStaff.redeemPairingCode(code, deviceName, ua, hardwareId, hardwareLabel);
    this.requestDeviceApproval = (idOrStaff, deviceName, ua, hardwareId, hardwareLabel) => this.authStaff.requestDeviceApproval(idOrStaff, deviceName, ua, hardwareId, hardwareLabel);
    this.approveDevice = (deviceId, actorName) => this.authStaff.approveDevice(deviceId, actorName);
    this.revokeDevice = (deviceId) => this.authStaff.revokeDevice(deviceId);
    this.inspectDeviceCookie = (cookieToken, hardwareId) => this.authStaff.inspectDeviceCookie(cookieToken, hardwareId);
    this.authenticateByDeviceCookie = (cookieToken, pin, hardwareId, hardwareLabel) => this.authStaff.authenticateByDeviceCookie(cookieToken, pin, hardwareId, hardwareLabel);
    this.verifyBoundDeviceHardware = (deviceId, staffId, hardwareId) => this.authStaff.verifyBoundDeviceHardware(deviceId, staffId, hardwareId);
    this.isDeviceRevoked = (deviceId) => this.authStaff.isDeviceRevoked(deviceId);
    this.awardWaiterBonus = (...a) => this.authStaff.awardWaiterBonus(...a);
    this.updatePayrollRules = (...a) => this.authStaff.updatePayrollRules(...a);
    this.recordSalaryTransaction = (...a) => this.authStaff.recordSalaryTransaction(...a);
    this.createStaffMember = (...a) => this.authStaff.createStaffMember(...a);
    this.updateStaffMember = (...a) => this.authStaff.updateStaffMember(...a);
    this.clockInOutByCodeOrId = (...a) => this.authStaff.clockInOutByCodeOrId(...a);
    this.markStaffLeave = (...a) => this.authStaff.markStaffLeave(...a);
    this.updateRolePermission = (...a) => this.authStaff.updateRolePermission(...a);
    // Floor, Tables, Orders, KDS, Takeaway/Delivery & Riders
    this.setKdsTargetMinutes = (minutes) => this.floorOrder.setKdsTargetMinutes(minutes);
    this.placeGuestOrder = (...a) => this.floorOrder.placeGuestOrder(...a);
    this.acceptOrder = (...a) => this.floorOrder.acceptOrder(...a);
    this.rejectOrder = (orderId) => this.floorOrder.rejectOrder(orderId);
    this.advanceOrderItemStatus = (...a) => this.floorOrder.advanceOrderItemStatus(...a);
    this.assignOrderItemChef = (...a) => this.floorOrder.assignOrderItemChef(...a);
    this.bumpOrderTicket = (...a) => this.floorOrder.bumpOrderTicket(...a);
    this.markOrderPickedUpByWaiter = (orderId, staffId) => this.floorOrder.markOrderPickedUpByWaiter(orderId, staffId);
    this.callWaiter = (tableId, reason) => this.floorOrder.callWaiter(tableId, reason);
    this.markWaiterArrived = (tableId, staffId) => this.floorOrder.markWaiterArrived(tableId, staffId);
    this.confirmWaiterArrival = (tableId, confirmed) => this.floorOrder.confirmWaiterArrival(tableId, confirmed);
    this.claimTablesForWaiter = (waiterId, tableIds) => this.floorOrder.claimTablesForWaiter(waiterId, tableIds);
    this.updateTable = (...a) => this.floorOrder.updateTable(...a);
    this.addTable = (...a) => this.floorOrder.addTable(...a);
    this.addTableZone = (name) => this.floorOrder.addTableZone(name);
    this.renameTableZone = (oldName, newName) => this.floorOrder.renameTableZone(oldName, newName);
    this.deleteTableZone = (name, moveToZone) => this.floorOrder.deleteTableZone(name, moveToZone);
    this.assignTablesZone = (...a) => this.floorOrder.assignTablesZone(...a);
    this.setTotalTables = (targetCount, defaultZone) => this.floorOrder.setTotalTables(targetCount, defaultZone);
    this.transferOrMergeTable = (...a) => this.floorOrder.transferOrMergeTable(...a);
    this.createDirectOrder = (...a) => this.floorOrder.createDirectOrder(...a);
    this.updateOrderDelivery = (...a) => this.floorOrder.updateOrderDelivery(...a);
    this.upsertRider = (...a) => this.floorOrder.upsertRider(...a);
    this.sendGuestMessage = (...a) => this.floorOrder.sendGuestMessage(...a);
    this.markGuestMessagesRead = (tableId) => this.floorOrder.markGuestMessagesRead(tableId);
    this.unlockGuestWithPin = (tableId, pin) => this.floorOrder.unlockGuestWithPin(tableId, pin);
    this.requestGuestCheckIn = (tableId, guestCount) => this.floorOrder.requestGuestCheckIn(tableId, guestCount);
    this.decideGuestCheckIn = (tableId, approve) => this.floorOrder.decideGuestCheckIn(tableId, approve);
    this.claimApprovedGuestCheckIn = (tableId, requestId) => this.floorOrder.claimApprovedGuestCheckIn(tableId, requestId);
    this.rotateTableAccess = (...a) => this.floorOrder.rotateTableAccess(...a);
    this.setRequireTableSessionLock = (enabled) => this.floorOrder.setRequireTableSessionLock(enabled);
    this.verifyGuestTableSession = (tableId, sessionId, accessNonce) => this.floorOrder.verifyGuestTableSession(tableId, sessionId, accessNonce);
    // Inventory
    this.adjustInventory = (...a) => this.inventorySvc.adjustInventory(...a);
    this.upsertInventoryItem = (...a) => this.inventorySvc.upsertInventoryItem(...a);
    this.recordInventoryTransaction = (...a) => this.inventorySvc.recordInventoryTransaction(...a);
    this.deleteInventoryItem = (id) => this.inventorySvc.deleteInventoryItem(id);
    // Menu, Deals & Reviews
    this.upsertMenuItem = (...a) => this.menuReviews.upsertMenuItem(...a);
    this.upsertDeal = (...a) => this.menuReviews.upsertDeal(...a);
    this.deleteDeal = (dealId) => this.menuReviews.deleteDeal(dealId);
    this.submitWaiterReview = (...a) => this.menuReviews.submitWaiterReview(...a);
    this.submitChefReview = (...a) => this.menuReviews.submitChefReview(...a);
    this.submitUnifiedGuestReview = (...a) => this.menuReviews.submitUnifiedGuestReview(...a);
    this.submitReview = (...a) => this.menuReviews.submitReview(...a);
    // Billing, Reservations, Games, Expenses, Khata, Shift Audit, CRM & Branches
    this.payTableBill = (...a) => this.financeCrm.payTableBill(...a);
    this.payDirectOrder = (...a) => this.financeCrm.payDirectOrder(...a);
    this.sendReceiptEmail = (paymentId, email) => this.financeCrm.sendReceiptEmail(paymentId, email);
    this.redeemTableReward = (tableId) => this.financeCrm.redeemTableReward(tableId);
    this.createReservation = (...a) => this.financeCrm.createReservation(...a);
    this.updateReservationStatus = (...a) => this.financeCrm.updateReservationStatus(...a);
    this.makeGameMove = (...a) => this.financeCrm.makeGameMove(...a);
    this.resetGame = (...a) => this.financeCrm.resetGame(...a);
    this.addExpense = (...a) => this.financeCrm.addExpense(...a);
    this.deleteExpense = (expenseId) => this.financeCrm.deleteExpense(expenseId);
    this.upsertSupplier = (...a) => this.financeCrm.upsertSupplier(...a);
    this.recordSupplierTransaction = (...a) => this.financeCrm.recordSupplierTransaction(...a);
    this.closeShiftAudit = (...a) => this.financeCrm.closeShiftAudit(...a);
    this.upsertCustomer = (...a) => this.financeCrm.upsertCustomer(...a);
    this.updateTaxAndBranchSettings = (...a) => this.financeCrm.updateTaxAndBranchSettings(...a);
    this.upsertBranch = (...a) => this.financeCrm.upsertBranch(...a);
    this.state = loadAndMigrateState();
    this.ctx = {
      state: this.state,
      schedulePersist: () => this.schedulePersist(),
      getStaffById: (id) => this.getStaffById(id),
      isPrimaryOwner: (staffId) => this.isPrimaryOwner(staffId),
      isAdminPasscodeConfigured: () => this.isAdminPasscodeConfigured(),
      stripStaffForDisplay: (s) => this.stripStaffForDisplay(s),
      getActiveBranch: () => this.getActiveBranch(),
      syncMenuAvailabilityForIngredient: (id, qty) => syncMenuAvailabilityForIngredientHelper(this.ctx, id, qty)
    };
    this.authStaff = createAuthStaffService(this.ctx);
    this.floorOrder = createFloorOrderService(this.ctx);
    this.inventorySvc = createInventoryService(this.ctx);
    this.menuReviews = createMenuAndReviewsService(this.ctx);
    this.financeCrm = createFinanceCrmService(this.ctx);
  }
  getStorageMode() {
    if (isCloudRedisConfigured()) return "upstash_redis";
    if (process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION) return "vercel_tmp";
    return "local_file";
  }
  async syncFromCloud() {
    if (!isCloudRedisConfigured()) return;
    const cloudState = await loadStateFromCloudRedis();
    if (cloudState) {
      for (const key of Object.keys(this.state)) {
        delete this.state[key];
      }
      Object.assign(this.state, cloudState);
    } else {
      await saveStateToCloudRedis(this.state);
    }
  }
  async flushToCloud() {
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
  schedulePersist() {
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
  stripStaffForDisplay(s) {
    return {
      id: s.id,
      employeeCode: s.employeeCode,
      name: s.name,
      role: s.role,
      email: "",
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
      reviewsCount: s.reviewsCount
    };
  }
  getActiveBranch() {
    const branches = this.state.branches || [];
    return branches.find((b) => b.id === this.state.settings.activeBranchId) || branches[0] || {
      id: "br-main",
      name: "Gulberg Main Branch",
      city: "Lahore",
      address: "MM Alam Road, Gulberg III, Lahore",
      phone: "+92 42 35751122",
      active: true
    };
  }
  getStaffById(id) {
    return this.state.staff.find((s) => s.id === id);
  }
  isAdminPasscodeConfigured() {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return true;
    }
    const owner = this.getStaffById("st-owner");
    return Boolean(owner && owner.hasPin && owner.pinHash && owner.pinSalt);
  }
  isPrimaryOwner(staffId) {
    const member = this.getStaffById(staffId);
    return Boolean(member && member.id === "st-owner" && member.role === "owner");
  }
};
var store = new RestaurantStore();

// server/middleware/auth.ts
var DEVICE_COOKIE_NAME = "sg_device_token";
var GUEST_COOKIE_NAME = "sg_guest_token";
function parseCookies(req) {
  const header = req.headers.cookie;
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}
function isHttpsRequest(req) {
  const xfProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  return req.secure || xfProto === "https";
}
function setDeviceCookie(res, req, token) {
  const https = isHttpsRequest(req);
  const parts = [
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "Max-Age=2592000"
  ];
  if (https) {
    parts.push("Secure", "SameSite=None", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function clearDeviceCookie(res, req) {
  const https = isHttpsRequest(req);
  const parts = [
    `${DEVICE_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "Max-Age=0"
  ];
  if (https) {
    parts.push("Secure", "SameSite=None", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function setGuestCookie(res, req, token) {
  const https = isHttpsRequest(req);
  const parts = [
    `${GUEST_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "Max-Age=43200"
    // 12 hours max single meal visit
  ];
  if (https) {
    parts.push("Secure", "SameSite=None", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function clearGuestCookie(res, req) {
  const https = isHttpsRequest(req);
  const parts = [
    `${GUEST_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "Max-Age=0"
  ];
  if (https) {
    parts.push("Secure", "SameSite=None", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function verifySameOriginOrCustomHeader(req, res, next) {
  const hasCustomHeader = Boolean(req.headers["x-requested-with"]);
  const origin = req.headers.origin;
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host || hasCustomHeader) {
        next();
        return;
      }
      res.status(403).json({ error: "Cross-origin cookie request rejected." });
      return;
    } catch {
    }
  }
  if (hasCustomHeader || !origin) {
    next();
    return;
  }
  res.status(403).json({ error: "Invalid request origin." });
}
function extractBearerVerified(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;
  const verified = verifyStaffToken(token);
  if (!verified) return null;
  if (verified.deviceId && store.isDeviceRevoked(verified.deviceId)) return null;
  const member = store.getStaffById(verified.staffId);
  if (!member) return null;
  return { staffId: member.id, deviceId: verified.deviceId };
}
function requireStaffPermission(permission) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const verified = verifyStaffToken(token);
    if (!verified) {
      res.status(401).json({
        error: "Authorized staff or device session required. Please sign in."
      });
      return;
    }
    if (verified.deviceId && store.isDeviceRevoked(verified.deviceId)) {
      res.status(401).json({
        error: "This mobile device was revoked by the Primary Owner."
      });
      return;
    }
    const member = store.getStaffById(verified.staffId);
    if (!member) {
      res.status(401).json({ error: "Staff account not found." });
      return;
    }
    if (permission && !store.hasPermission(member.id, permission)) {
      res.status(403).json({
        error: `Access denied: ${member.role.toUpperCase()} role lacks "${permission}" permission.`
      });
      return;
    }
    req.staffId = member.id;
    req.deviceId = verified.deviceId;
    next();
  };
}
function extractVerifiedGuestSession(req, expectedTableId) {
  const staffBearer = extractBearerVerified(req);
  if (staffBearer) {
    return { valid: true, isStaffPreview: true, tableId: expectedTableId };
  }
  const headerToken = String(req.headers["x-guest-token"] || "").trim();
  const cookies = parseCookies(req);
  const cookieToken = cookies[GUEST_COOKIE_NAME] || "";
  const candidates = [headerToken, cookieToken].filter(Boolean);
  for (const token of candidates) {
    const parsed = verifyGuestToken(token);
    if (!parsed) continue;
    if (expectedTableId && parsed.tableId !== expectedTableId) continue;
    if (store.verifyGuestTableSession(parsed.tableId, parsed.sessionId, parsed.accessNonce)) {
      return {
        valid: true,
        isStaffPreview: false,
        tableId: parsed.tableId,
        sessionId: parsed.sessionId
      };
    }
  }
  return { valid: false, isStaffPreview: false };
}
function requireValidGuestOrStaffSession(req, res, next) {
  const targetTableId = String(
    req.body?.tableId || req.body?.tableA || req.query?.tableId || ""
  ).trim();
  const staffBearer = extractBearerVerified(req);
  if (staffBearer) {
    req.staffId = staffBearer.staffId;
    req.deviceId = staffBearer.deviceId;
    req.isStaffPreview = true;
    req.guestTableId = targetTableId || void 0;
    next();
    return;
  }
  const pubState = store.getGuestSafeState();
  const targetTable = pubState.tables.find((t) => t.id === targetTableId);
  if (targetTable?.guestAccessLocked) {
    res.status(403).json({
      code: "SESSION_LOCKED",
      error: "This table QR access is locked by staff. Ask your waiter to unlock."
    });
    return;
  }
  const lockRequired = pubState.settings.requireTableSessionLock !== false;
  if (!lockRequired) {
    next();
    return;
  }
  if (!targetTableId) {
    res.status(400).json({ error: "Table ID is required." });
    return;
  }
  const guestCheck = extractVerifiedGuestSession(req, targetTableId);
  if (!guestCheck.valid) {
    res.status(403).json({
      code: "SESSION_LOCKED",
      error: "Your table session has ended or is not activated yet. Ask your waiter for the 4-digit Table Code or tap Request Activation."
    });
    return;
  }
  req.isStaffPreview = false;
  req.guestTableId = guestCheck.tableId;
  next();
}
function requirePrimaryOwner(req, res, next) {
  requireStaffPermission("rbac:manage")(req, res, () => {
    if (!req.staffId || !store.isPrimaryOwner(req.staffId)) {
      res.status(403).json({
        error: "Only the Primary Owner can manage staff accounts, PINs, or mobile device access."
      });
      return;
    }
    next();
  });
}

// server/routes/authRoutes.ts
function registerAuthAndStaffRoutes(app2, broadcastState) {
  const getHwMeta = (req) => {
    const hardwareId = typeof req.body?.hardwareId === "string" && req.body.hardwareId.trim() || String(req.headers["x-hardware-id"] || "").trim() || void 0;
    const hardwareLabel = typeof req.body?.hardwareLabel === "string" && req.body.hardwareLabel.trim() || String(req.headers["x-hardware-label"] || "").trim() || void 0;
    return { hardwareId, hardwareLabel };
  };
  app2.get("/api/auth/status", (req, res) => {
    const cookies = parseCookies(req);
    const { hardwareId } = getHwMeta(req);
    const inspected = store.inspectDeviceCookie(cookies[DEVICE_COOKIE_NAME], hardwareId);
    const guestSafe = store.getGuestSafeState();
    res.json({
      adminPasscodeConfigured: store.isAdminPasscodeConfigured(),
      strictDeviceLock: guestSafe.settings.strictDeviceLock ?? true,
      deviceStatus: inspected.status,
      device: inspected.device,
      staffHasPin: inspected.staffHasPin
    });
  });
  app2.post("/api/auth/claim-admin", (req, res) => {
    const { passcode } = req.body || {};
    if (typeof passcode !== "string") {
      res.status(400).json({ error: "Master Passcode is required." });
      return;
    }
    const result = store.claimPrimaryOwnerPasscode(passcode);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }
    broadcastState("security:admin_claimed", {});
    res.json({
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id)
    });
  });
  app2.post("/api/auth/owner-login", (req, res) => {
    const { passcode } = req.body || {};
    if (typeof passcode !== "string" || !passcode.trim()) {
      res.status(400).json({ error: "Owner Master Passcode is required." });
      return;
    }
    const result = store.authenticateStaff("st-owner", passcode.trim());
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id)
    });
  });
  app2.post("/api/auth/device-session", verifySameOriginOrCustomHeader, (req, res) => {
    const cookies = parseCookies(req);
    const pin = typeof req.body?.pin === "string" ? req.body.pin : void 0;
    const { hardwareId, hardwareLabel } = getHwMeta(req);
    const result = store.authenticateByDeviceCookie(
      cookies[DEVICE_COOKIE_NAME],
      pin,
      hardwareId,
      hardwareLabel
    );
    if (!result.ok) {
      const code = result.status === "pin_required" || result.status === "invalid_pin" ? 401 : result.status === "revoked" || result.status === "pending" ? 403 : 401;
      res.status(code).json({
        error: result.error,
        status: result.status,
        device: result.device || null
      });
      return;
    }
    res.json({
      token: result.token,
      staff: result.staff,
      device: result.device,
      state: store.getScopedStateForStaff(result.staff.id)
    });
  });
  app2.post("/api/auth/logout-device", verifySameOriginOrCustomHeader, (req, res) => {
    clearDeviceCookie(res, req);
    res.json({ ok: true });
  });
  app2.post("/api/auth/session", (req, res) => {
    const { staffId, pin } = req.body || {};
    if (typeof staffId !== "string") {
      res.status(400).json({ error: "staffId is required." });
      return;
    }
    const callerAuth = extractBearerVerified(req);
    const callerIsOwner = Boolean(callerAuth && store.isPrimaryOwner(callerAuth.staffId));
    const cookies = parseCookies(req);
    const { hardwareId } = getHwMeta(req);
    const deviceCheck = store.inspectDeviceCookie(cookies[DEVICE_COOKIE_NAME], hardwareId);
    const matchingApprovedDevice = deviceCheck.status === "approved" && deviceCheck.device?.staffId === staffId;
    if (!callerIsOwner && staffId !== "st-owner" && !matchingApprovedDevice) {
      res.status(403).json({
        error: "Unauthorized access blocked. Only Primary Owner or an Owner-approved mobile device can open a worker session."
      });
      return;
    }
    if (callerIsOwner && staffId !== "st-owner") {
      const target = store.getStaffById(staffId);
      if (!target) {
        res.status(404).json({ error: "Staff member not found." });
        return;
      }
      if (store.getGuestSafeState().settings.requirePinForSwitch && target.hasPin) {
        const result2 = store.authenticateStaff(staffId, typeof pin === "string" ? pin : void 0);
        if (!result2.ok) {
          res.status(401).json({ error: result2.error });
          return;
        }
        res.json({
          token: result2.token,
          staff: result2.staff,
          state: store.getScopedStateForStaff(result2.staff.id)
        });
        return;
      }
      const token = store.authenticateStaff(staffId, void 0);
      if (token.ok) {
        res.json({
          token: token.token,
          staff: token.staff,
          state: store.getScopedStateForStaff(token.staff.id)
        });
        return;
      }
    }
    const result = store.authenticateStaff(staffId, typeof pin === "string" ? pin : void 0);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id)
    });
  });
  app2.post("/api/devices/pair", verifySameOriginOrCustomHeader, (req, res) => {
    const { code, deviceName } = req.body || {};
    if (typeof code !== "string" || !code.trim()) {
      res.status(400).json({ error: "Pairing code is required." });
      return;
    }
    const ua = String(req.headers["user-agent"] || "").slice(0, 80);
    const { hardwareId, hardwareLabel } = getHwMeta(req);
    const result = store.redeemPairingCode(
      code,
      typeof deviceName === "string" ? deviceName : void 0,
      ua,
      hardwareId,
      hardwareLabel
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    setDeviceCookie(res, req, result.cookieToken);
    for (const oldId of result.replacedDeviceIds) {
      broadcastState("devices:revoked", { deviceId: oldId, replacedBy: result.device.id });
    }
    broadcastState("devices:updated", { deviceId: result.device.id, staffId: result.staff.id });
    res.json({
      ok: true,
      device: result.device,
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id)
    });
  });
  app2.post("/api/devices/request", verifySameOriginOrCustomHeader, (req, res) => {
    const { staffIdentifier, deviceName } = req.body || {};
    if (typeof staffIdentifier !== "string" || !staffIdentifier.trim()) {
      res.status(400).json({ error: "Staff Card ID (e.g. SG-WTR-101 / SG-CHF-101) is required." });
      return;
    }
    const ua = String(req.headers["user-agent"] || "").slice(0, 80);
    const { hardwareId, hardwareLabel } = getHwMeta(req);
    const result = store.requestDeviceApproval(
      staffIdentifier.trim(),
      typeof deviceName === "string" ? deviceName : void 0,
      ua,
      hardwareId,
      hardwareLabel
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    setDeviceCookie(res, req, result.cookieToken);
    broadcastState("devices:updated", { deviceId: result.device.id, status: "pending" });
    res.json({ ok: true, device: result.device });
  });
  app2.post("/api/devices/pairing-ticket", requirePrimaryOwner, (req, res) => {
    const { staffId, deviceName, replaceExisting } = req.body || {};
    if (typeof staffId !== "string" || !staffId.trim()) {
      res.status(400).json({ error: "Target staffId is required." });
      return;
    }
    const result = store.createDevicePairingTicket(
      staffId.trim(),
      typeof deviceName === "string" ? deviceName : "",
      Boolean(replaceExisting)
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("devices:updated", { ticketId: result.ticket.id });
    res.json({
      ok: true,
      ticket: result.ticket,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/devices/:id/approve", requirePrimaryOwner, (req, res) => {
    const actor = store.getStaffById(req.staffId)?.name || "Owner";
    const result = store.approveDevice(req.params.id, actor);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    for (const oldId of result.replacedDeviceIds) {
      broadcastState("devices:revoked", { deviceId: oldId, replacedBy: result.device.id });
    }
    broadcastState("devices:updated", { deviceId: result.device.id, status: "approved" });
    res.json({
      ok: true,
      device: result.device,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/devices/:id/revoke", requirePrimaryOwner, (req, res) => {
    const result = store.revokeDevice(req.params.id);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    broadcastState("devices:revoked", { deviceId: result.device.id });
    res.json({
      ok: true,
      device: result.device,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/rbac/permissions", requirePrimaryOwner, (req, res) => {
    const { role, permission, enabled } = req.body || {};
    const validRoles = ["owner", "manager", "waiter", "chef", "cashier"];
    if (!validRoles.includes(role) || typeof permission !== "string" || typeof enabled !== "boolean") {
      res.status(400).json({ error: "Invalid role or permission payload." });
      return;
    }
    const ok = store.updateRolePermission(role, permission, enabled);
    if (!ok) {
      res.status(400).json({
        error: "Only the single Primary Owner may hold staff & security management permission."
      });
      return;
    }
    broadcastState("rbac:updated", { role, permission });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/rbac/staff", requirePrimaryOwner, (req, res) => {
    const {
      name,
      role,
      email,
      pin,
      employeeCode,
      fatherName,
      gender,
      phone,
      address,
      emergencyContactName,
      emergencyPhone,
      cnic,
      bloodGroup,
      joiningDate,
      photoUrl,
      dutyInTime,
      dutyOutTime,
      weeklyOffDay,
      assignedDutyZone,
      assignedTableFrom,
      assignedTableTo,
      assignedDutyNote,
      baseSalary,
      advanceTaken,
      extraDeduction
    } = req.body || {};
    if (typeof name !== "string" || !name.trim()) {
      res.status(400).json({ error: "Staff name is required." });
      return;
    }
    if (role === "owner") {
      res.status(403).json({
        error: "Only one Primary Owner account is allowed to maintain exclusive admin control."
      });
      return;
    }
    const validRoles = ["manager", "waiter", "chef", "cashier"];
    const safeRole = validRoles.includes(role) ? role : "waiter";
    const member = store.createStaffMember({
      name,
      role: safeRole,
      email: String(email || `${name.toLowerCase().replace(/\s+/g, ".")}@spicegarden.pk`),
      pin: typeof pin === "string" ? pin : void 0,
      employeeCode: typeof employeeCode === "string" ? employeeCode : void 0,
      fatherName: typeof fatherName === "string" ? fatherName : void 0,
      gender: gender === "female" ? "female" : "male",
      phone: typeof phone === "string" ? phone : void 0,
      address: typeof address === "string" ? address : void 0,
      emergencyContactName: typeof emergencyContactName === "string" ? emergencyContactName : void 0,
      emergencyPhone: typeof emergencyPhone === "string" ? emergencyPhone : void 0,
      cnic: typeof cnic === "string" ? cnic : void 0,
      bloodGroup: typeof bloodGroup === "string" ? bloodGroup : void 0,
      joiningDate: typeof joiningDate === "string" ? joiningDate : void 0,
      photoUrl: photoUrl === null || typeof photoUrl === "string" ? photoUrl : void 0,
      dutyInTime: typeof dutyInTime === "string" ? dutyInTime : void 0,
      dutyOutTime: typeof dutyOutTime === "string" ? dutyOutTime : void 0,
      weeklyOffDay: typeof weeklyOffDay === "string" ? weeklyOffDay : void 0,
      assignedDutyZone: typeof assignedDutyZone === "string" ? assignedDutyZone : void 0,
      assignedTableFrom: assignedTableFrom ? Number(assignedTableFrom) : null,
      assignedTableTo: assignedTableTo ? Number(assignedTableTo) : null,
      assignedDutyNote: typeof assignedDutyNote === "string" ? assignedDutyNote : void 0,
      baseSalary: baseSalary !== void 0 ? Number(baseSalary) : void 0,
      advanceTaken: advanceTaken !== void 0 ? Number(advanceTaken) : void 0,
      extraDeduction: extraDeduction !== void 0 ? Number(extraDeduction) : void 0
    });
    broadcastState("staff:created", { staffId: member.id });
    res.json({ member, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.patch("/api/rbac/staff/:id", requirePrimaryOwner, (req, res) => {
    const body = { ...req.body || {} };
    if (req.params.id !== "st-owner" && body.role === "owner") {
      res.status(403).json({ error: "Cannot promote another account to Primary Owner." });
      return;
    }
    if (req.params.id === "st-owner" && body.role && body.role !== "owner") {
      res.status(400).json({ error: "Primary Owner role cannot be downgraded." });
      return;
    }
    const ok = store.updateStaffMember(req.params.id, body);
    if (!ok) {
      res.status(404).json({ error: "Staff member not found." });
      return;
    }
    broadcastState("staff:updated", { staffId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/payroll/rules", requirePrimaryOwner, (req, res) => {
    const rules = store.updatePayrollRules(req.body || {});
    broadcastState("payroll:rules_updated", {});
    res.json({ rules, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/payroll/staff/:id/transaction", requirePrimaryOwner, (req, res) => {
    const { type, amount, note } = req.body || {};
    const validTypes = ["advance", "advance_repay", "deduction", "reward", "salary_update"];
    if (!validTypes.includes(type)) {
      res.status(400).json({ error: "Invalid payroll transaction type." });
      return;
    }
    const actor = store.getStaffById(req.staffId)?.name || "Owner";
    const result = store.recordSalaryTransaction(req.params.id, {
      type,
      amount: Number(amount || 0),
      note: typeof note === "string" ? note : "",
      actorName: actor
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("payroll:transaction", { staffId: req.params.id, type });
    res.json({
      staff: result.staff,
      transaction: result.transaction,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/attendance/scan", requireStaffPermission(), (req, res) => {
    const canRecordAttendance = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    if (!canRecordAttendance) {
      res.status(403).json({
        error: "Attendance (Hazri) must be recorded on the Main System by Owner or Manager."
      });
      return;
    }
    const { identifier, mode, method } = req.body || {};
    if (typeof identifier !== "string" || !identifier.trim()) {
      res.status(400).json({ error: "Staff ID, Employee Code, or QR value is required." });
      return;
    }
    const safeMode = mode === "in" || mode === "out" ? mode : "toggle";
    const safeMethod = method === "manual" ? "manual" : "qr_scan";
    const result = store.clockInOutByCodeOrId(identifier, safeMode, safeMethod);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("attendance:updated", {
      staffId: result.staff.id,
      action: result.action
    });
    res.json({
      action: result.action,
      staff: result.staff,
      record: result.record,
      assignedTablesCount: result.assignedTablesCount,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/attendance/leave", requireStaffPermission(), (req, res) => {
    const canRecordAttendance = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    if (!canRecordAttendance) {
      res.status(403).json({
        error: "Only Owner or Manager can mark staff leave (Chutti)."
      });
      return;
    }
    const { staffId, date, reason } = req.body || {};
    if (typeof staffId !== "string" || !staffId.trim()) {
      res.status(400).json({ error: "staffId is required." });
      return;
    }
    const result = store.markStaffLeave(
      staffId,
      typeof date === "string" ? date : void 0,
      typeof reason === "string" ? reason : void 0
    );
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    broadcastState("attendance:updated", { staffId, action: "leave" });
    res.json({ record: result.record, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/staff/self-attendance", requireStaffPermission(), (req, res) => {
    const { action, staffId: requestedStaffId } = req.body || {};
    if (action !== "in" && action !== "out") {
      res.status(400).json({ error: 'Valid action ("in" or "out") is required.' });
      return;
    }
    const isOwner = store.isPrimaryOwner(req.staffId);
    const { hardwareId } = getHwMeta(req);
    let targetStaffId = req.staffId;
    if (isOwner) {
      if (typeof requestedStaffId === "string" && requestedStaffId.trim()) {
        targetStaffId = requestedStaffId.trim();
      }
    } else {
      if (typeof requestedStaffId === "string" && requestedStaffId.trim() && requestedStaffId.trim() !== req.staffId) {
        res.status(403).json({
          error: "Security Alert: Aap kisi doosre staff member ki Hazri ya Chutti nahi laga sakte."
        });
        return;
      }
      const hwCheck = store.verifyBoundDeviceHardware(req.deviceId, req.staffId, hardwareId);
      if (!hwCheck.ok) {
        res.status(403).json({ error: hwCheck.error });
        return;
      }
      const cookies = parseCookies(req);
      const cookieInspect = store.inspectDeviceCookie(cookies[DEVICE_COOKIE_NAME], hardwareId);
      if (cookieInspect.status !== "approved" || cookieInspect.device?.id !== req.deviceId || cookieInspect.device?.staffId !== req.staffId) {
        res.status(403).json({
          error: "Hardware Device Session invalid. Apne registered mobile par dubara unlock karein."
        });
        return;
      }
    }
    const result = store.clockInOutByCodeOrId(targetStaffId, action, "qr_scan");
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("attendance:updated", {
      staffId: result.staff.id,
      action: result.action
    });
    res.json({
      ok: true,
      action: result.action,
      staff: result.staff,
      record: result.record,
      assignedTablesCount: result.assignedTablesCount,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/chef/scan-card", requireStaffPermission(), (req, res) => {
    const { identifier, chefId, mode } = req.body || {};
    if (typeof identifier !== "string" || !identifier.trim()) {
      res.status(400).json({ error: "Chef ID Card number or QR code is required." });
      return;
    }
    const isAdmin = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    const actingChef = isAdmin && typeof chefId === "string" && store.getStaffById(chefId) ? store.getStaffById(chefId) : store.getStaffById(req.staffId);
    if (!actingChef) {
      res.status(404).json({ error: "Chef profile not found." });
      return;
    }
    if (!isAdmin) {
      const { hardwareId } = getHwMeta(req);
      if (req.deviceId) {
        const hwCheck = store.verifyBoundDeviceHardware(req.deviceId, req.staffId, hardwareId);
        if (!hwCheck.ok) {
          res.status(403).json({ error: hwCheck.error });
          return;
        }
      }
      const cleanId = identifier.trim().toLowerCase();
      const matchesOwn = actingChef.id.toLowerCase() === cleanId || (actingChef.employeeCode || "").toLowerCase() === cleanId;
      if (!matchesOwn) {
        res.status(403).json({
          error: `You can only scan your own Duty Card (${actingChef.employeeCode || actingChef.id}).`
        });
        return;
      }
    }
    const safeMode = mode === "in" || mode === "out" ? mode : "in";
    const result = store.clockInOutByCodeOrId(identifier.trim(), safeMode, "qr_scan");
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("attendance:updated", {
      staffId: result.staff.id,
      action: result.action
    });
    res.json({
      action: result.action,
      staff: result.staff,
      record: result.record,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/staff/self-photo", requireStaffPermission(), (req, res) => {
    const isOwner = store.isPrimaryOwner(req.staffId);
    const requestedTarget = typeof req.body?.waiterId === "string" && req.body.waiterId.trim() ? req.body.waiterId.trim() : req.staffId;
    const targetId = isOwner ? requestedTarget : req.staffId;
    if (!isOwner && requestedTarget !== req.staffId) {
      res.status(403).json({ error: "Only Primary Owner can update another staff member photo." });
      return;
    }
    const photoUrl = req.body?.photoUrl;
    if (photoUrl !== null && typeof photoUrl !== "string") {
      res.status(400).json({ error: "Valid photo data URL is required." });
      return;
    }
    const ok = store.updateStaffMember(targetId, { photoUrl });
    if (!ok) {
      res.status(404).json({ error: "Staff member not found." });
      return;
    }
    broadcastState("staff:updated", { staffId: targetId });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/rbac/staff/:id/pin", requirePrimaryOwner, (req, res) => {
    const pin = String(req.body?.pin || "");
    const ok = store.setStaffPin(req.params.id, pin);
    if (!ok) {
      res.status(400).json({
        error: "Unable to update PIN (Primary Owner passcode cannot be cleared)."
      });
      return;
    }
    broadcastState("staff:pin_updated", { staffId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/rbac/pin-mode", requirePrimaryOwner, (req, res) => {
    store.toggleRequirePin(Boolean(req.body?.requirePin));
    broadcastState("rbac:pin_mode_updated", {});
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/rbac/strict-device-lock", requirePrimaryOwner, (req, res) => {
    store.toggleStrictDeviceLock(Boolean(req.body?.strict));
    broadcastState("rbac:device_lock_updated", {});
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/staff/:id/reward", requirePrimaryOwner, (req, res) => {
    const amount = Number(req.body?.amount || 500);
    const result = store.awardWaiterBonus(req.params.id, amount);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    broadcastState("staff:rewarded", { staffId: req.params.id, amount });
    res.json({ staff: result.staff, state: store.getScopedStateForStaff(req.staffId) });
  });
}

// server/routes/financeRoutes.ts
function registerFinanceCrmRoutes(app2, broadcastState) {
  app2.post("/api/reservations", requireStaffPermission("reservations:manage"), (req, res) => {
    const { guestName, phone, partySize, timeSlot, tableId, status, notes } = req.body || {};
    if (typeof guestName !== "string" || !guestName.trim()) {
      res.status(400).json({ error: "Guest name is required." });
      return;
    }
    const reservation = store.createReservation({
      guestName,
      phone: String(phone || ""),
      partySize: Number(partySize || 2),
      timeSlot: String(timeSlot || "Walk-in"),
      tableId: tableId || null,
      status: status === "confirmed" ? "confirmed" : "waitlist",
      notes: String(notes || "")
    });
    broadcastState("reservation:created", { reservationId: reservation.id });
    res.json({ reservation, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.patch("/api/reservations/:id", requireStaffPermission("reservations:manage"), (req, res) => {
    const { status, tableId } = req.body || {};
    if (!["confirmed", "waitlist", "seated", "completed", "cancelled"].includes(status)) {
      res.status(400).json({ error: "Invalid status." });
      return;
    }
    const ok = store.updateReservationStatus(req.params.id, status, tableId);
    if (!ok) {
      res.status(404).json({ error: "Reservation not found." });
      return;
    }
    broadcastState("reservation:updated", { reservationId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/billing/staff-pay", requireStaffPermission("billing:pay"), (req, res) => {
    const {
      tableId,
      tipPct,
      customTip,
      splitWays,
      method,
      customDiscountPct,
      customerPhone,
      customerName,
      redeemPoints
    } = req.body || {};
    if (customDiscountPct && Number(customDiscountPct) > 0) {
      if (!store.hasPermission(req.staffId, "billing:discount")) {
        res.status(403).json({ error: "Current role cannot apply custom discounts." });
        return;
      }
    }
    const result = store.payTableBill({
      tableId: String(tableId || ""),
      tipPct: Number(tipPct || 0),
      customTip: typeof customTip === "number" ? customTip : void 0,
      splitWays: Number(splitWays || 1),
      method: ["Cash", "Bank Transfer", "Card", "JazzCash"].includes(method) ? method : "Card",
      customDiscountPct: Number(customDiscountPct || 0),
      customerPhone: typeof customerPhone === "string" ? customerPhone : void 0,
      customerName: typeof customerName === "string" ? customerName : void 0,
      redeemPoints: typeof redeemPoints === "number" ? redeemPoints : Number(redeemPoints || 0)
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("payment:completed", { receiptNumber: result.payment.receiptNumber });
    res.json({ payment: result.payment, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/billing/order-pay", requireStaffPermission("billing:pay"), (req, res) => {
    const { orderId, method, tipPct, customTip, customDiscountPct, redeemPoints } = req.body || {};
    if (customDiscountPct && Number(customDiscountPct) > 0 && !store.hasPermission(req.staffId, "billing:discount")) {
      res.status(403).json({ error: "Current role cannot apply custom discounts." });
      return;
    }
    const result = store.payDirectOrder({
      orderId: String(orderId || ""),
      method: ["Cash", "Bank Transfer", "Card", "JazzCash"].includes(method) ? method : "Cash",
      tipPct: tipPct !== void 0 ? Number(tipPct) : 0,
      customTip: typeof customTip === "number" ? customTip : void 0,
      customDiscountPct: Number(customDiscountPct || 0),
      redeemPoints: Number(redeemPoints || 0)
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("payment:completed", { receiptNumber: result.payment.receiptNumber });
    res.json({
      ok: true,
      payment: result.payment,
      order: result.order,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/expenses", requireStaffPermission(), (req, res) => {
    const canExpense = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "billing:pay") || store.hasPermission(req.staffId, "analytics:view") || store.hasPermission(req.staffId, "inventory:adjust");
    if (!canExpense) {
      res.status(403).json({ error: "Role cannot record expenses." });
      return;
    }
    const actor = store.getStaffById(req.staffId)?.name || "Staff";
    const result = store.addExpense({ ...req.body || {}, actorName: actor });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("expenses:updated", { expenseId: result.expense.id });
    res.json({ ok: true, expense: result.expense, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.delete("/api/expenses/:id", requireStaffPermission(), (req, res) => {
    const canDelete = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "analytics:view");
    if (!canDelete) {
      res.status(403).json({ error: "Role cannot delete expense entries." });
      return;
    }
    const ok = store.deleteExpense(req.params.id);
    if (!ok) {
      res.status(404).json({ error: "Expense not found." });
      return;
    }
    broadcastState("expenses:updated", {});
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/suppliers", requireStaffPermission(), (req, res) => {
    const canSupplier = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "inventory:adjust") || store.hasPermission(req.staffId, "billing:pay");
    if (!canSupplier) {
      res.status(403).json({ error: "Role cannot manage supplier khata." });
      return;
    }
    const result = store.upsertSupplier(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("suppliers:updated", { supplierId: result.supplier.id });
    res.json({ ok: true, supplier: result.supplier, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/suppliers/transaction", requireStaffPermission(), (req, res) => {
    const canSupplier = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "inventory:adjust") || store.hasPermission(req.staffId, "billing:pay");
    if (!canSupplier) {
      res.status(403).json({ error: "Role cannot record supplier khata transactions." });
      return;
    }
    const actor = store.getStaffById(req.staffId)?.name || "Admin";
    const result = store.recordSupplierTransaction({ ...req.body || {}, actorName: actor });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("suppliers:updated", { supplierId: result.supplier.id });
    res.json({
      ok: true,
      supplier: result.supplier,
      transaction: result.transaction,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/shifts/close", requireStaffPermission("billing:pay"), (req, res) => {
    const actor = store.getStaffById(req.staffId)?.name || "Cashier";
    const result = store.closeShiftAudit({
      openingCash: req.body?.openingCash !== void 0 ? Number(req.body.openingCash) : void 0,
      actualCountedCash: Number(req.body?.actualCountedCash ?? 0),
      notes: typeof req.body?.notes === "string" ? req.body.notes : void 0,
      closedByStaffName: actor
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("shift:closed", { reportId: result.report.id });
    res.json({ ok: true, report: result.report, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/customers", requireStaffPermission(), (req, res) => {
    const canCrm = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "floor:manage") || store.hasPermission(req.staffId, "billing:pay");
    if (!canCrm) {
      res.status(403).json({ error: "Role cannot manage customer CRM." });
      return;
    }
    const result = store.upsertCustomer(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("customers:updated", { customerId: result.customer.id });
    res.json({ ok: true, customer: result.customer, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.patch("/api/settings/tax-branch", requireStaffPermission(), (req, res) => {
    const canSettings = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit") || store.hasPermission(req.staffId, "analytics:view");
    if (!canSettings) {
      res.status(403).json({ error: "Role cannot change tax or branch settings." });
      return;
    }
    const settings = store.updateTaxAndBranchSettings(req.body || {});
    broadcastState("settings:tax_branch_updated", {});
    res.json({ ok: true, settings, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/branches", requireStaffPermission(), (req, res) => {
    const canBranch = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    if (!canBranch) {
      res.status(403).json({ error: "Role cannot add or edit restaurant branches." });
      return;
    }
    const result = store.upsertBranch(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("branches:updated", { branchId: result.branch.id });
    res.json({ ok: true, branch: result.branch, state: store.getScopedStateForStaff(req.staffId) });
  });
}

// server/routes/floorKdsRoutes.ts
function registerFloorKdsMenuRoutes(app2, broadcastState) {
  app2.post("/api/orders/:id/accept", requireStaffPermission("orders:accept"), (req, res) => {
    const result = store.acceptOrder(req.params.id, req.staffId);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("order:accepted", { orderId: result.order.id, tableId: result.order.tableId });
    res.json({ order: result.order, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/orders/:id/reject", requireStaffPermission("orders:accept"), (req, res) => {
    const ok = store.rejectOrder(req.params.id);
    if (!ok) {
      res.status(400).json({ error: "Cannot reject this order." });
      return;
    }
    broadcastState("order:rejected", { orderId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/orders/:id/waiter-pickup", requireStaffPermission(), (req, res) => {
    const canServe = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "floor:manage") || store.hasPermission(req.staffId, "orders:accept") || store.hasPermission(req.staffId, "kds:bump");
    if (!canServe) {
      res.status(403).json({ error: "Role cannot mark ready orders picked up / served." });
      return;
    }
    const isAdminOrManager = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    const actingWaiterId = isAdminOrManager && typeof req.body?.waiterId === "string" && store.getStaffById(req.body.waiterId) ? req.body.waiterId : req.staffId;
    const result = store.markOrderPickedUpByWaiter(req.params.id, actingWaiterId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    broadcastState("order:picked_up", {
      orderId: result.order.id,
      tableId: result.order.tableId,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      fullyServed: result.fullyServed
    });
    res.json({
      ok: true,
      order: result.order,
      servedCount: result.servedCount,
      fullyServed: result.fullyServed,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      employeeCode: result.employeeCode,
      tableLabel: result.tableLabel,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/kds/orders/:id/bump", requireStaffPermission("kds:bump"), (req, res) => {
    const station = typeof req.body?.station === "string" ? req.body.station : void 0;
    const filterChefId = typeof req.body?.filterChefId === "string" && req.body.filterChefId.trim() ? req.body.filterChefId.trim() : void 0;
    const isAdminOrManager = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    const actingChefId = isAdminOrManager && typeof req.body?.chefId === "string" && store.getStaffById(req.body.chefId) ? req.body.chefId : req.staffId;
    const ok = store.bumpOrderTicket(req.params.id, station, actingChefId, filterChefId);
    if (!ok) {
      res.status(400).json({ error: "Ticket or matching chef/station items not found." });
      return;
    }
    broadcastState("kds:bumped", { orderId: req.params.id, station, filterChefId });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post(
    "/api/kds/orders/:orderId/items/:itemId",
    requireStaffPermission("kds:bump"),
    (req, res) => {
      const status = req.body?.status;
      if (!["queued", "preparing", "ready", "served"].includes(status)) {
        res.status(400).json({ error: "Invalid item status." });
        return;
      }
      const isAdminOrManager = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
      const actingChefId = isAdminOrManager && typeof req.body?.chefId === "string" && store.getStaffById(req.body.chefId) ? req.body.chefId : req.staffId;
      const ok = store.advanceOrderItemStatus(
        req.params.orderId,
        req.params.itemId,
        status,
        actingChefId
      );
      if (!ok) {
        res.status(404).json({ error: "Order item not found." });
        return;
      }
      broadcastState("kds:item_updated", { orderId: req.params.orderId, itemId: req.params.itemId });
      res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
    }
  );
  app2.post(
    "/api/kds/orders/:orderId/items/:itemId/assign-chef",
    requireStaffPermission("menu:edit"),
    (req, res) => {
      const chefId = typeof req.body?.chefId === "string" ? req.body.chefId.trim() : "";
      if (!chefId) {
        res.status(400).json({ error: "Chef ID is required." });
        return;
      }
      const ok = store.assignOrderItemChef(req.params.orderId, req.params.itemId, chefId);
      if (!ok) {
        res.status(400).json({ error: "Order item or valid chef not found." });
        return;
      }
      broadcastState("kds:item_chef_assigned", {
        orderId: req.params.orderId,
        itemId: req.params.itemId,
        chefId
      });
      res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
    }
  );
  app2.post("/api/settings/kds-timer", requireStaffPermission("menu:edit"), (req, res) => {
    const minutes = Number(req.body?.kdsTargetMinutes);
    if (Number.isNaN(minutes) || minutes < 1) {
      res.status(400).json({ error: "Valid target minutes (2\u2013120) required." });
      return;
    }
    const saved = store.setKdsTargetMinutes(minutes);
    broadcastState("settings:kds_timer_updated", { kdsTargetMinutes: saved });
    res.json({ kdsTargetMinutes: saved, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/tables/:id/arrived", requireStaffPermission("floor:manage"), (req, res) => {
    const isAdminOrManager = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    const actingWaiterId = isAdminOrManager && typeof req.body?.waiterId === "string" && store.getStaffById(req.body.waiterId) ? req.body.waiterId : req.staffId;
    const result = store.markWaiterArrived(req.params.id, actingWaiterId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    broadcastState("waiter:arrived", {
      tableId: req.params.id,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      employeeCode: result.employeeCode
    });
    res.json({
      ok: true,
      waiterId: result.waiterId,
      waiterName: result.waiterName,
      employeeCode: result.employeeCode,
      tableLabel: result.tableLabel,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/waiter/scan-table", requireStaffPermission("floor:manage"), (req, res) => {
    const isAdminOrManager = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "menu:edit");
    const waiterId = isAdminOrManager && typeof req.body?.waiterId === "string" && store.getStaffById(req.body.waiterId) ? req.body.waiterId : req.staffId;
    const tableIds = Array.isArray(req.body?.tableIds) ? req.body.tableIds.map(String) : req.body?.tableId ? [String(req.body.tableId)] : [];
    const result = store.claimTablesForWaiter(waiterId, tableIds);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("waiter:tables_claimed", { waiterId, count: result.count });
    res.json({ count: result.count, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.patch("/api/tables/:id", requireStaffPermission("floor:manage"), (req, res) => {
    const ok = store.updateTable(req.params.id, req.body || {});
    if (!ok) {
      res.status(404).json({ error: "Table not found." });
      return;
    }
    broadcastState("table:updated", { tableId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post(
    "/api/tables/:id/checkin-decision",
    requireStaffPermission("floor:manage"),
    (req, res) => {
      const approve = Boolean(req.body?.approve);
      const result = store.decideGuestCheckIn(req.params.id, approve);
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      broadcastState("table:checkin_decided", { tableId: req.params.id, approve });
      res.json({
        ok: true,
        approved: result.approved,
        state: store.getScopedStateForStaff(req.staffId)
      });
    }
  );
  app2.post(
    "/api/tables/:id/rotate-lock",
    requireStaffPermission("floor:manage"),
    (req, res) => {
      const lockOnly = Boolean(req.body?.lockOnly);
      const unlock = Boolean(req.body?.unlock);
      const result = store.rotateTableAccess(req.params.id, { lockOnly, unlock });
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      broadcastState("table:lock_updated", { tableId: req.params.id, locked: result.locked });
      res.json({
        ok: true,
        tablePin: result.tablePin,
        locked: result.locked,
        state: store.getScopedStateForStaff(req.staffId)
      });
    }
  );
  app2.post(
    "/api/settings/table-lock",
    requireStaffPermission("menu:edit"),
    (req, res) => {
      const enabled = store.setRequireTableSessionLock(Boolean(req.body?.enabled));
      broadcastState("settings:table_lock_updated", { enabled });
      res.json({
        ok: true,
        requireTableSessionLock: enabled,
        state: store.getScopedStateForStaff(req.staffId)
      });
    }
  );
  app2.post("/api/tables/:id/message", requireStaffPermission(), (req, res) => {
    const canMsg = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "orders:accept") || store.hasPermission(req.staffId, "floor:manage") || store.hasPermission(req.staffId, "floor:view") || store.hasPermission(req.staffId, "kds:bump");
    if (!canMsg) {
      res.status(403).json({ error: "Role is not allowed to message guests." });
      return;
    }
    const { message, orderId } = req.body || {};
    const result = store.sendGuestMessage({
      tableId: req.params.id,
      orderId: typeof orderId === "string" ? orderId : null,
      message: String(message || ""),
      staffId: req.staffId
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("guest:message", {
      tableId: req.params.id,
      guestMessageId: result.guestMessage.id
    });
    res.json({
      ok: true,
      guestMessage: result.guestMessage,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/tables/transfer", requireStaffPermission("floor:manage"), (req, res) => {
    const { fromTableId, toTableId, mode } = req.body || {};
    const result = store.transferOrMergeTable({
      fromTableId: String(fromTableId || ""),
      toTableId: String(toTableId || ""),
      mode: mode === "merge" ? "merge" : "move"
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("table:transferred", { fromTableId, toTableId, mode });
    res.json({ ok: true, movedOrders: result.movedOrders, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/tables", requireStaffPermission("menu:edit"), (req, res) => {
    const seats = Number(req.body?.seats || 4);
    const zone = typeof req.body?.zone === "string" && req.body.zone.trim() ? req.body.zone.trim() : store.getPublicState().tableZones[0] || "Main Hall";
    const table = store.addTable({ seats, zone });
    broadcastState("table:created", { tableId: table.id });
    res.json({ table, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/table-zones", requireStaffPermission("menu:edit"), (req, res) => {
    const name = String(req.body?.name || "");
    const result = store.addTableZone(name);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("table_zones:updated", {});
    res.json({ zones: result.zones, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.patch("/api/table-zones", requireStaffPermission("menu:edit"), (req, res) => {
    const oldName = String(req.body?.oldName || "");
    const newName = String(req.body?.newName || "");
    const result = store.renameTableZone(oldName, newName);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("table_zones:updated", {});
    res.json({ zones: result.zones, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.delete("/api/table-zones", requireStaffPermission("menu:edit"), (req, res) => {
    const name = String(req.body?.name || "");
    const moveToZone = typeof req.body?.moveToZone === "string" ? req.body.moveToZone : void 0;
    const result = store.deleteTableZone(name, moveToZone);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("table_zones:updated", {});
    res.json({ zones: result.zones, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/tables/assign-zone", requireStaffPermission("menu:edit"), (req, res) => {
    const { zone, fromNumber, toNumber, tableIds } = req.body || {};
    const result = store.assignTablesZone({
      zone: String(zone || ""),
      fromNumber: typeof fromNumber === "number" ? fromNumber : Number(fromNumber),
      toNumber: typeof toNumber === "number" ? toNumber : Number(toNumber),
      tableIds: Array.isArray(tableIds) ? tableIds.map(String) : void 0
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("tables:zone_assigned", { updatedCount: result.updatedCount });
    res.json({ updatedCount: result.updatedCount, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/tables/set-count", requireStaffPermission("menu:edit"), (req, res) => {
    const targetCount = Number(req.body?.targetCount);
    const defaultZone = typeof req.body?.defaultZone === "string" ? req.body.defaultZone : void 0;
    const result = store.setTotalTables(targetCount, defaultZone);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("tables:count_updated", { total: result.total });
    res.json({ total: result.total, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/menu", requireStaffPermission("menu:edit"), (req, res) => {
    const item = store.upsertMenuItem(req.body || {});
    broadcastState("menu:updated", { menuItemId: item.id });
    res.json({ item, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/deals", requireStaffPermission("menu:edit"), (req, res) => {
    const deal = store.upsertDeal(req.body || {});
    broadcastState("deal:updated", { dealId: deal.id });
    res.json({ deal, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.delete("/api/deals/:id", requireStaffPermission("menu:edit"), (req, res) => {
    const ok = store.deleteDeal(req.params.id);
    if (!ok) {
      res.status(404).json({ error: "Deal not found." });
      return;
    }
    broadcastState("deal:deleted", { dealId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/orders/direct", requireStaffPermission(), (req, res) => {
    const canOrder = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "orders:accept") || store.hasPermission(req.staffId, "floor:manage") || store.hasPermission(req.staffId, "billing:pay");
    if (!canOrder) {
      res.status(403).json({ error: "Role cannot create Takeaway / Delivery orders." });
      return;
    }
    const { orderType, items, customerName, customerPhone, deliveryAddress, deliveryFee, riderId } = req.body || {};
    const result = store.createDirectOrder({
      orderType: orderType === "delivery" ? "delivery" : "takeaway",
      items: Array.isArray(items) ? items : [],
      customerName: typeof customerName === "string" ? customerName : void 0,
      customerPhone: typeof customerPhone === "string" ? customerPhone : void 0,
      deliveryAddress: typeof deliveryAddress === "string" ? deliveryAddress : void 0,
      deliveryFee: deliveryFee !== void 0 ? Number(deliveryFee) : void 0,
      riderId: typeof riderId === "string" ? riderId : null,
      staffId: req.staffId
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("order:direct_created", { orderId: result.order.id, tokenNumber: result.order.tokenNumber });
    res.json({ ok: true, order: result.order, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.patch("/api/orders/:id/delivery", requireStaffPermission(), (req, res) => {
    const canManage = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "floor:manage") || store.hasPermission(req.staffId, "orders:accept") || store.hasPermission(req.staffId, "billing:pay");
    if (!canManage) {
      res.status(403).json({ error: "Role cannot update delivery rider or status." });
      return;
    }
    const { deliveryStatus, riderId, deliveryFee } = req.body || {};
    const result = store.updateOrderDelivery(req.params.id, {
      deliveryStatus: ["pending", "out_for_delivery", "delivered"].includes(deliveryStatus) ? deliveryStatus : void 0,
      riderId: riderId !== void 0 ? riderId ? String(riderId) : null : void 0,
      deliveryFee: deliveryFee !== void 0 ? Number(deliveryFee) : void 0
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("order:delivery_updated", { orderId: result.order.id });
    res.json({ ok: true, order: result.order, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/riders", requireStaffPermission(), (req, res) => {
    const canManage = store.isPrimaryOwner(req.staffId) || store.hasPermission(req.staffId, "floor:manage") || store.hasPermission(req.staffId, "menu:edit");
    if (!canManage) {
      res.status(403).json({ error: "Role cannot manage delivery riders." });
      return;
    }
    const result = store.upsertRider(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("riders:updated", { riderId: result.rider.id });
    res.json({ ok: true, rider: result.rider, state: store.getScopedStateForStaff(req.staffId) });
  });
}

// server/routes/guestRoutes.ts
function registerGuestRoutes(app2, broadcastState) {
  app2.get("/api/guest/session-status", (req, res) => {
    const tableId = String(req.query?.tableId || "").trim();
    const safeState = store.getGuestSafeState();
    const table = safeState.tables.find((t) => t.id === tableId);
    const lockRequired = safeState.settings.requireTableSessionLock !== false;
    const verified = tableId ? extractVerifiedGuestSession(req, tableId) : { valid: false, isStaffPreview: false };
    const unlocked = Boolean(
      verified.isStaffPreview || table && !table.guestAccessLocked && (verified.valid || !lockRequired && table.status !== "free")
    );
    res.json({
      tableId,
      unlocked,
      staffPreview: verified.isStaffPreview,
      requireTableSessionLock: lockRequired,
      sessionId: table?.currentSessionId || null,
      accessEpoch: table?.guestAccessEpoch ?? 1,
      locked: Boolean(table?.guestAccessLocked),
      status: table?.status || "free"
    });
  });
  app2.post("/api/guest/unlock-pin", verifySameOriginOrCustomHeader, (req, res) => {
    const { tableId, pin } = req.body || {};
    const result = store.unlockGuestWithPin(String(tableId || ""), String(pin || ""));
    if (!result.ok) {
      res.status(403).json({ error: result.error, code: "INVALID_TABLE_PIN" });
      return;
    }
    const guestToken = signGuestToken(result.table.id, result.sessionId, result.accessNonce);
    setGuestCookie(res, req, guestToken);
    broadcastState("table:guest_unlocked", { tableId: result.table.id });
    res.json({
      ok: true,
      guestToken,
      sessionId: result.sessionId,
      accessEpoch: result.table.guestAccessEpoch ?? 1,
      state: store.getGuestSafeState()
    });
  });
  app2.post("/api/guest/request-checkin", verifySameOriginOrCustomHeader, (req, res) => {
    const { tableId, guestCount } = req.body || {};
    const parsedCount = guestCount !== void 0 ? Number(guestCount) : void 0;
    const result = store.requestGuestCheckIn(String(tableId || ""), parsedCount);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("table:checkin_requested", { tableId });
    res.json({
      ok: true,
      requestId: result.requestId,
      state: store.getGuestSafeState()
    });
  });
  app2.post("/api/guest/claim-approved", verifySameOriginOrCustomHeader, (req, res) => {
    const { tableId, requestId } = req.body || {};
    const result = store.claimApprovedGuestCheckIn(String(tableId || ""), String(requestId || ""));
    if (!result.ok) {
      res.status(403).json({ error: result.error, code: "SESSION_LOCKED" });
      return;
    }
    const guestToken = signGuestToken(result.table.id, result.sessionId, result.accessNonce);
    setGuestCookie(res, req, guestToken);
    broadcastState("table:guest_unlocked", { tableId: result.table.id });
    res.json({
      ok: true,
      guestToken,
      sessionId: result.sessionId,
      accessEpoch: result.table.guestAccessEpoch ?? 1,
      state: store.getGuestSafeState()
    });
  });
  app2.post(
    "/api/guest/orders",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, items } = req.body || {};
      const result = store.placeGuestOrder(String(tableId || ""), items, {
        isStaffPreview: Boolean(req.isStaffPreview)
      });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      broadcastState("order:created", { orderId: result.order.id, tableId });
      res.json({ order: result.order, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/call-waiter",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, reason } = req.body || {};
      const ok = store.callWaiter(String(tableId || ""), typeof reason === "string" ? reason : "");
      if (!ok) {
        res.status(404).json({ error: "Table not found." });
        return;
      }
      broadcastState("waiter:called", { tableId });
      res.json({ ok: true, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/waiter-confirm",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, confirmed } = req.body || {};
      const result = store.confirmWaiterArrival(String(tableId || ""), Boolean(confirmed));
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      broadcastState("waiter:guest_confirmed", { tableId, confirmed: result.confirmed });
      res.json({ ok: true, confirmed: result.confirmed, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/messages/read",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId } = req.body || {};
      const ok = store.markGuestMessagesRead(String(tableId || ""));
      if (!ok) {
        res.status(404).json({ error: "Table not found." });
        return;
      }
      broadcastState("guest:message_read", { tableId });
      res.json({ ok: true, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/waiter-review",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, waiterId, rating, comment, suggestion } = req.body || {};
      const result = store.submitWaiterReview({
        tableId: String(tableId || ""),
        waiterId: String(waiterId || ""),
        rating: Number(rating || 5),
        comment: typeof comment === "string" ? comment : "",
        suggestion: typeof suggestion === "string" ? suggestion : ""
      });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      broadcastState("waiter:reviewed", { reviewId: result.review.id, waiterId: result.review.waiterId });
      res.json({ review: result.review, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/chef-review",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, chefId, dishId, rating, comment, suggestion } = req.body || {};
      const result = store.submitChefReview({
        tableId: String(tableId || ""),
        chefId: String(chefId || ""),
        dishId: typeof dishId === "string" ? dishId : null,
        rating: Number(rating || 5),
        comment: typeof comment === "string" ? comment : "",
        suggestion: typeof suggestion === "string" ? suggestion : ""
      });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      broadcastState("chef:reviewed", { reviewId: result.review.id, chefId: result.review.chefId });
      res.json({ review: result.review, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/unified-review",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, restaurant, chef, waiter } = req.body || {};
      const result = store.submitUnifiedGuestReview({
        tableId: String(tableId || ""),
        restaurant: restaurant && typeof restaurant === "object" ? restaurant : null,
        chef: chef && typeof chef === "object" ? chef : null,
        waiter: waiter && typeof waiter === "object" ? waiter : null
      });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      broadcastState("review:unified_submitted", { tableId, submittedCount: result.submittedCount });
      res.json({ ok: true, submittedCount: result.submittedCount, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/pay",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { tableId, tipPct, customTip, splitWays, method } = req.body || {};
      const result = store.payTableBill({
        tableId: String(tableId || ""),
        tipPct: Number(tipPct || 0),
        customTip: typeof customTip === "number" ? customTip : void 0,
        splitWays: Number(splitWays || 1),
        method: ["Cash", "Bank Transfer", "Card", "JazzCash"].includes(method) ? method : "JazzCash"
      });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      clearGuestCookie(res, req);
      broadcastState("payment:completed", { receiptNumber: result.payment.receiptNumber });
      res.json({ payment: result.payment, state: store.getGuestSafeState() });
    }
  );
  app2.post("/api/guest/receipt-email", verifySameOriginOrCustomHeader, (req, res) => {
    const { paymentId, email } = req.body || {};
    const ok = store.sendReceiptEmail(String(paymentId || ""), String(email || ""));
    if (!ok) {
      res.status(400).json({ error: "Valid email and receipt ID are required." });
      return;
    }
    broadcastState("receipt:emailed", { paymentId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });
  app2.post("/api/guest/review", verifySameOriginOrCustomHeader, (req, res) => {
    const { paymentId, rating, comment } = req.body || {};
    const ok = store.submitReview(String(paymentId || ""), Number(rating || 5), String(comment || ""));
    if (!ok) {
      res.status(404).json({ error: "Receipt not found." });
      return;
    }
    broadcastState("review:posted", { paymentId });
    res.json({ ok: true, state: store.getGuestSafeState() });
  });
  app2.post(
    "/api/guest/redeem-reward",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const ok = store.redeemTableReward(String(req.body?.tableId || ""));
      if (!ok) {
        res.status(400).json({ error: "Not enough reward points yet." });
        return;
      }
      broadcastState("reward:redeemed", { tableId: req.body?.tableId });
      res.json({ ok: true, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/game/move",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { roomId, index, symbol, mode, tableA, tableB } = req.body || {};
      const game = store.makeGameMove(
        String(roomId || "T7-T3"),
        Number(index),
        symbol === "O" ? "O" : "X",
        mode === "vs_bot" ? "vs_bot" : "pvp_tables",
        tableA,
        tableB
      );
      if (!game) {
        res.status(400).json({ error: "Invalid game move." });
        return;
      }
      broadcastState("game:updated", { roomId: game.id });
      res.json({ game, state: store.getGuestSafeState() });
    }
  );
  app2.post(
    "/api/guest/game/reset",
    verifySameOriginOrCustomHeader,
    requireValidGuestOrStaffSession,
    (req, res) => {
      const { roomId, mode, tableA, tableB } = req.body || {};
      const game = store.resetGame(
        String(roomId || "T7-T3"),
        mode === "vs_bot" ? "vs_bot" : "pvp_tables",
        String(tableA || "T7"),
        String(tableB || "T3")
      );
      broadcastState("game:reset", { roomId: game.id });
      res.json({ game, state: store.getGuestSafeState() });
    }
  );
}

// server/routes/inventoryRoutes.ts
function registerInventoryRoutes(app2, broadcastState) {
  app2.post("/api/inventory/items", requireStaffPermission("inventory:adjust"), (req, res) => {
    const actor = store.getStaffById(req.staffId)?.name || "Staff";
    const result = store.upsertInventoryItem(req.body || {}, actor);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("inventory:updated", { ingredientId: result.item.id });
    res.json({ ok: true, item: result.item, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.delete("/api/inventory/items/:id", requireStaffPermission("inventory:adjust"), (req, res) => {
    const ok = store.deleteInventoryItem(req.params.id);
    if (!ok) {
      res.status(404).json({ error: "Inventory item not found." });
      return;
    }
    broadcastState("inventory:updated", { ingredientId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
  app2.post("/api/inventory/transaction", requireStaffPermission("inventory:adjust"), (req, res) => {
    const { ingredientId, direction, qty, unitCost, reason, supplierOrParty, note } = req.body || {};
    if (typeof ingredientId !== "string" || direction !== "in" && direction !== "out" || typeof qty !== "number" || Number.isNaN(qty)) {
      res.status(400).json({ error: "ingredientId, direction (in/out), and numeric qty are required." });
      return;
    }
    const actor = store.getStaffById(req.staffId)?.name || "Staff";
    const result = store.recordInventoryTransaction(
      { ingredientId, direction, qty, unitCost, reason, supplierOrParty, note },
      actor
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState("inventory:updated", {
      ingredientId,
      alertTriggered: result.alertTriggered
    });
    res.json({
      ok: true,
      item: result.item,
      alertTriggered: result.alertTriggered,
      state: store.getScopedStateForStaff(req.staffId)
    });
  });
  app2.post("/api/inventory/adjust", requireStaffPermission("inventory:adjust"), (req, res) => {
    const { ingredientId, delta, reason } = req.body || {};
    if (typeof ingredientId !== "string" || typeof delta !== "number" || Number.isNaN(delta)) {
      res.status(400).json({ error: "ingredientId and numeric delta are required." });
      return;
    }
    const validReasons = [
      "Stock IN (Purchase)",
      "Stock OUT (Kitchen Use)",
      "Order Deduction",
      "Restock",
      "Waste / Spoilage",
      "Audit Adjustment"
    ];
    const safeReason = validReasons.includes(reason) ? reason : "Audit Adjustment";
    const actor = store.getStaffById(req.staffId)?.name || "Staff";
    const ok = store.adjustInventory(ingredientId, delta, safeReason, actor);
    if (!ok) {
      res.status(404).json({ error: "Ingredient not found." });
      return;
    }
    broadcastState("inventory:updated", { ingredientId });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId) });
  });
}

// server/app.ts
function createRestaurantApp(broadcastState) {
  const app2 = express();
  app2.set("trust proxy", 1);
  app2.use((req, _res, next) => {
    const anyReq = req;
    if (anyReq.body !== void 0 && anyReq._body === void 0) {
      anyReq._body = true;
    }
    next();
  });
  app2.use(express.json({ limit: "4mb" }));
  app2.get("/api/state", (req, res) => {
    const auth = extractBearerVerified(req);
    if (auth) {
      res.json(store.getScopedStateForStaff(auth.staffId));
      return;
    }
    res.json(store.getGuestSafeState());
  });
  registerAuthAndStaffRoutes(app2, broadcastState);
  registerFloorKdsMenuRoutes(app2, broadcastState);
  registerInventoryRoutes(app2, broadcastState);
  registerFinanceCrmRoutes(app2, broadcastState);
  registerGuestRoutes(app2, broadcastState);
  return app2;
}

// server/vercel-entry.ts
if (!process.env.VERCEL && (process.env.VERCEL_ENV || process.env.NOW_REGION)) {
  process.env.VERCEL = "1";
}
var app = createRestaurantApp(() => {
});
function sendRawJson(res, statusCode, payload) {
  if (res.headersSent) return;
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}
async function handler(req, res) {
  try {
    const parsed = new URL(req.url || "/api", "http://localhost");
    const vpath = parsed.searchParams.get("__vpath");
    if (vpath !== null) {
      parsed.searchParams.delete("__vpath");
      const cleanSub = vpath.replace(/^\/+/, "");
      const qs = parsed.searchParams.toString();
      req.url = `/api/${cleanSub}${qs ? `?${qs}` : ""}`;
    } else if (!parsed.pathname.startsWith("/api")) {
      req.url = `/api${parsed.pathname}${parsed.search}`;
    }
    await store.syncFromCloud();
    const isMutation = Boolean(
      req.method && !["GET", "HEAD", "OPTIONS"].includes(req.method.toUpperCase())
    );
    if (isMutation) {
      const origEnd = res.end.bind(res);
      let flushed = false;
      const ensureFlushed = async () => {
        if (!flushed) {
          flushed = true;
          await store.flushToCloud();
        }
      };
      res.end = ((...args) => {
        ensureFlushed().catch((err) => {
          console.error("Vercel cloud state flush error:", err);
        }).finally(() => {
          origEnd(...args);
        });
        return res;
      });
    }
    await new Promise((resolve) => {
      res.once("finish", resolve);
      res.once("close", resolve);
      app(req, res, (err) => {
        if (err) {
          console.error("Vercel Express handler error:", err);
          sendRawJson(res, 500, { error: "Internal server error" });
          resolve();
        } else if (!res.headersSent) {
          sendRawJson(res, 404, { error: "API route not found" });
          resolve();
        }
      });
    });
  } catch (err) {
    console.error("Vercel API bootstrap error:", err);
    sendRawJson(res, 500, { error: "Server initialization error" });
  }
}
export {
  handler as default
};
