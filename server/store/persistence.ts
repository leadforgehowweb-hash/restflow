import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { DEFAULT_PAYROLL_RULES, RoleId } from '../../src/types/restaurant';
import { generateTablePin } from './crypto';
import { createInitialState } from './seedData';
import { InternalRestaurantState } from './types';

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION);

const DATA_DIR = IS_VERCEL
  ? path.resolve(os.tmpdir(), 'howweb-labs-pos')
  : path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'restaurant-state.json');
const REDIS_STATE_KEY = 'howweb_labs_prod_state_v1';

export function getCloudRedisConfig(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

export function isCloudRedisConfigured(): boolean {
  return Boolean(getCloudRedisConfig());
}

export async function loadStateFromCloudRedis(): Promise<InternalRestaurantState | null> {
  const cfg = getCloudRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['GET', REDIS_STATE_KEY]),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (!data || typeof data.result !== 'string' || !data.result) return null;
    const parsed = JSON.parse(data.result) as InternalRestaurantState;
    if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.menu)) {
      return migrateParsedState(parsed, false);
    }
    return null;
  } catch (err) {
    console.error('Upstash Redis load error:', err);
    return null;
  }
}

export async function saveStateToCloudRedis(snapshot: InternalRestaurantState): Promise<boolean> {
  const cfg = getCloudRedisConfig();
  if (!cfg) return false;
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', REDIS_STATE_KEY, JSON.stringify(snapshot)]),
    });
    return res.ok;
  } catch (err) {
    console.error('Upstash Redis save error:', err);
    return false;
  }
}

export function persistStateSync(snapshot: InternalRestaurantState) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error('Persist state error:', err);
  }
}

export function migrateParsedState(
  parsed: InternalRestaurantState,
  persistLocal = true
): InternalRestaurantState {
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
            if (t.zone === 'Main Dining') t.zone = 'Main Hall';
            else if (t.zone === 'Patio') t.zone = 'Outdoor Tables';
            else if (t.zone === 'VIP Lounge') t.zone = 'Room Tables';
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
            t.guestSessionNonce = crypto.randomBytes(6).toString('hex');
            migrated = true;
          }
          if (typeof t.guestAccessEpoch !== 'number') {
            t.guestAccessEpoch = 1;
            migrated = true;
          }
          if (typeof t.guestAccessLocked !== 'boolean') {
            t.guestAccessLocked = false;
            migrated = true;
          }
          if (t.guestCheckInRequest === undefined) {
            t.guestCheckInRequest = null;
          }
          if (t.vacatedAt === undefined) {
            t.vacatedAt = t.status === 'free' ? Date.now() : null;
            migrated = true;
          }
        }
        if (parsed.settings && (!parsed.settings.brandName || parsed.settings.brandName === 'WebSoln Labs')) {
          parsed.settings.brandName = 'Howweb Labs';
          migrated = true;
        }
        if (parsed.settings && parsed.settings.currency === '₹') {
          parsed.settings.currency = 'Rs. ';
          migrated = true;
        }
        if (Array.isArray(parsed.staff)) {
          for (const st of parsed.staff) {
            const seedStaff = seed.staff.find((s) => s.id === st.id);
            if (seedStaff && st.email.endsWith('@spicegarden.in')) {
              st.name = seedStaff.name;
              st.email = seedStaff.email;
              migrated = true;
            }
          }
        }
        if (Array.isArray(parsed.payments)) {
          for (const pay of parsed.payments) {
            if ((pay.method as string) === 'Google Pay') {
              pay.method = 'JazzCash';
              migrated = true;
            }
            if (pay.emailSentTo === 'ananya.sharma@example.com') {
              pay.emailSentTo = 'zainab.khan@example.pk';
              migrated = true;
            } else if (pay.emailSentTo === 'kabir.g@example.com') {
              pay.emailSentTo = 'saad.raza@example.pk';
              migrated = true;
            }
            for (const it of pay.items || []) {
              if (it.name === 'Alphonso Lassi') {
                it.name = 'Chaunsa Mango Lassi';
                migrated = true;
              }
            }
          }
        }
        if (Array.isArray(parsed.inventory)) {
          for (const inv of parsed.inventory) {
            const seedInv = seed.inventory.find((s) => s.id === inv.id);
            if (inv.supplier === 'Amul Dairy Direct') {
              inv.supplier = 'Haleeb Dairy Direct';
              migrated = true;
            } else if (inv.supplier === 'Blue Tokai Wholesale') {
              inv.supplier = 'Lahore Roasters Co.';
              migrated = true;
            }
            if (inv.name === 'Idaho Fry Potatoes') {
              inv.name = 'Punjab Fresh Potatoes';
              migrated = true;
            } else if (inv.name === 'Kagzi Fresh Limes') {
              inv.name = 'Pakistani Fresh Limes';
              migrated = true;
            }
            if (!inv.urduName && seedInv?.urduName) {
              inv.urduName = seedInv.urduName;
              migrated = true;
            }
            if (typeof inv.totalInQty !== 'number') {
              inv.totalInQty = seedInv?.totalInQty ?? inv.quantity;
              inv.totalOutQty = seedInv?.totalOutQty ?? 0;
              inv.totalInAmount = seedInv?.totalInAmount ?? Math.round(inv.quantity * inv.unitCost);
              inv.totalOutAmount = seedInv?.totalOutAmount ?? 0;
              migrated = true;
            }
          }
          if (!parsed.settings.inventoryDefaultsSeededV2) {
            const invIds = new Set(parsed.inventory.map((x) => x.id));
            for (const extraId of ['ing-ghee', 'ing-eggs', 'ing-napkins']) {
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
            if (log.ingredientName === 'Kagzi Fresh Limes') {
              log.ingredientName = 'Pakistani Fresh Limes';
              migrated = true;
            }
            if (log.actorName.includes('Rohan Verma')) {
              log.actorName = log.actorName.replace('Rohan Verma', 'Bilal Ahmed');
              migrated = true;
            } else if (log.actorName.includes('Priya Nair')) {
              log.actorName = log.actorName.replace('Priya Nair', 'Ayesha Siddiqui');
              migrated = true;
            }
            if (!log.direction) {
              log.direction = log.delta >= 0 ? 'in' : 'out';
              migrated = true;
            }
            if (!log.unit) {
              const matchedInv = parsed.inventory.find((x) => x.id === log.ingredientId);
              log.unit = matchedInv?.unit || 'unit';
              migrated = true;
            }
            if (typeof log.totalValue !== 'number') {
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
            if (seedRes && resv.phone.startsWith('+91')) {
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
              item.prepMode = match.prepMode || 'cook_to_order';
              if (match.prepMode === 'pre_made' && item.prepMinutes > 5) {
                item.prepMinutes = match.prepMinutes;
              }
              migrated = true;
            }
            if (!item.chefId) {
              item.chefId = match.chefId;
              item.chefName = match.chefName;
              migrated = true;
            }
            if (
              item.name === 'Alphonso Lassi' ||
              item.description.includes('Kagzi') ||
              item.description.includes('Ratnagiri') ||
              item.description.includes('Kashmiri')
            ) {
              item.name = match.name;
              item.description = match.description;
              migrated = true;
            }
          } else if (!item.prepMode) {
            item.prepMode = 'cook_to_order';
            migrated = true;
          }
        }
        if (Array.isArray(parsed.deals)) {
          for (const deal of parsed.deals) {
            if (deal.description.includes('Alphonso Lassi')) {
              deal.description = deal.description.replace('Alphonso Lassi', 'Chaunsa Mango Lassi');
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
            ...parsed.settings.payrollRules,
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
            if (
              ['ord-125', 'ord-126', 'ord-127'].includes(seedOrd.id) &&
              !existingOrderIds.has(seedOrd.id)
            ) {
              parsed.orders.push(seedOrd);
              existingOrderIds.add(seedOrd.id);
              migrated = true;
            }
          }
          const nowTs = Date.now();
          const twoHrs = 2 * 60 * 60 * 1000;
          const demoOffsets: Record<string, number> = {
            'ord-128': 5 * 60 * 1000,
            'ord-129': 2.5 * 60 * 1000,
            'ord-130': 3.5 * 60 * 1000,
            'ord-131': 7.5 * 60 * 1000,
            'ord-132': 45 * 1000,
          };
          for (const ord of parsed.orders) {
            let itemMigrated = false;
            for (const oi of ord.items || []) {
              if (!oi.prepMode) {
                const menuDef = parsed.menu.find((m) => m.id === oi.menuItemId);
                oi.prepMode = menuDef?.prepMode || 'cook_to_order';
                if (
                  (ord.status === 'in_kitchen' || ord.status === 'ready' || ord.status === 'pending_staff') &&
                  oi.status !== 'served'
                ) {
                  if (oi.prepMode === 'pre_made' && oi.status !== 'ready') {
                    oi.status = 'ready';
                    oi.preparedByStaffId = oi.preparedByStaffId || menuDef?.chefId || 'st-chef-2';
                    oi.preparedByStaffName = oi.preparedByStaffName || menuDef?.chefName || 'Tariq Mehmood';
                    oi.preparedAt = oi.preparedAt || nowTs;
                  } else if (ord.id === 'ord-128' && oi.id === 'oi-3' && oi.status === 'ready') {
                    oi.status = 'preparing';
                  }
                }
                itemMigrated = true;
                migrated = true;
              }
            }
            if (
              itemMigrated &&
              demoOffsets[ord.id] !== undefined &&
              (ord.status === 'in_kitchen' || ord.status === 'pending_staff') &&
              nowTs - ord.createdAt > twoHrs
            ) {
              const off = demoOffsets[ord.id];
              ord.createdAt = nowTs - off - 30 * 1000;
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
          const newlyAddedIds = new Set<string>();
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
              if (['menu-french-fries', 'menu-spring-roll', 'menu-veg-pakora'].includes(m.id)) {
                m.chefId = 'st-chef-4';
                m.chefName = 'Zeeshan Haider';
              } else if (['menu-choco-lava', 'menu-mango-lassi'].includes(m.id)) {
                m.chefId = 'st-chef-5';
                m.chefName = 'Mahira Siddiqui';
              }
            }
          }
          for (const st of parsed.staff) {
            const seedMatch = seed.staff.find((s) => s.id === st.id);
            if (typeof st.baseSalary !== 'number' || st.baseSalary <= 0) {
              const fallbackByRole: Record<RoleId, number> = {
                owner: 150000,
                manager: 75000,
                chef: 65000,
                cashier: 45000,
                waiter: 35000,
              };
              st.baseSalary = seedMatch?.baseSalary ?? fallbackByRole[st.role] ?? 35000;
              st.advanceTaken = st.advanceTaken ?? seedMatch?.advanceTaken ?? 0;
              st.extraDeduction = st.extraDeduction ?? seedMatch?.extraDeduction ?? 0;
              migrated = true;
            }
            if (typeof st.advanceTaken !== 'number') {
              st.advanceTaken = seedMatch?.advanceTaken ?? 0;
              migrated = true;
            }
            if (typeof st.extraDeduction !== 'number') {
              st.extraDeduction = seedMatch?.extraDeduction ?? 0;
              migrated = true;
            }
            if (typeof st.reviewsCount !== 'number') {
              st.reviewsCount = seedMatch?.reviewsCount ?? 0;
              st.rewardsGiven = seedMatch?.rewardsGiven ?? 0;
              st.bonusTotal = seedMatch?.bonusTotal ?? 0;
              migrated = true;
            }
            if (!st.employeeCode) {
              const prefixMap: Record<RoleId, string> = {
                owner: 'OWN',
                manager: 'MGR',
                waiter: 'WTR',
                chef: 'CHF',
                cashier: 'CSH',
              };
              const idx = parsed.staff.indexOf(st) + 101;
              st.employeeCode = seedMatch?.employeeCode || `SG-${prefixMap[st.role] || 'STF'}-${idx}`;
              migrated = true;
            }
            if (!st.gender) {
              st.gender = seedMatch?.gender || 'male';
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
            if (st.photoUrl === undefined) {
              st.photoUrl = null;
              migrated = true;
            }
            if (!st.dutyInTime) {
              st.dutyInTime = seedMatch?.dutyInTime || '09:00';
              st.dutyOutTime = seedMatch?.dutyOutTime || '18:00';
              st.weeklyOffDay = seedMatch?.weeklyOffDay || 'Sunday';
              st.assignedDutyZone = seedMatch?.assignedDutyZone || 'Main Hall';
              st.assignedTableFrom = seedMatch?.assignedTableFrom ?? null;
              st.assignedTableTo = seedMatch?.assignedTableTo ?? null;
              st.assignedDutyNote = seedMatch?.assignedDutyNote || '';
              migrated = true;
            }
          }
        }
        if (!Array.isArray(parsed.attendanceRecords)) {
          parsed.attendanceRecords = seed.attendanceRecords;
          if (Array.isArray(parsed.staff)) {
            const todayKey = new Date().toISOString().slice(0, 10);
            for (const st of parsed.staff) {
              const openToday = parsed.attendanceRecords.some(
                (a) => a.staffId === st.id && a.date === todayKey && a.checkInAt && !a.checkOutAt
              );
              if (st.role === 'waiter') {
                st.shiftStatus = openToday ? 'on_duty' : 'off_duty';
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
        if (parsed.settings && typeof parsed.settings.strictDeviceLock !== 'boolean') {
          parsed.settings.strictDeviceLock = true;
          migrated = true;
        }
        if (parsed.settings && typeof parsed.settings.requireTableSessionLock !== 'boolean') {
          parsed.settings.requireTableSessionLock = true;
          migrated = true;
        }
        if (parsed.rolePermissions) {
          for (const rKey of ['manager', 'waiter', 'chef', 'cashier'] as RoleId[]) {
            if (
              Array.isArray(parsed.rolePermissions[rKey]) &&
              parsed.rolePermissions[rKey].includes('rbac:manage')
            ) {
              parsed.rolePermissions[rKey] = parsed.rolePermissions[rKey].filter(
                (p) => p !== 'rbac:manage'
              );
              migrated = true;
            }
          }
          if (
            Array.isArray(parsed.rolePermissions.owner) &&
            !parsed.rolePermissions.owner.includes('rbac:manage')
          ) {
            parsed.rolePermissions.owner.push('rbac:manage');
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
        if (typeof parsed.settings.gstPct !== 'number') {
          parsed.settings.gstPct = 5;
          migrated = true;
        }
        if (typeof parsed.settings.serviceChargePct !== 'number') {
          parsed.settings.serviceChargePct = 0;
          migrated = true;
        }
        if (!parsed.settings.activeBranchId) {
          parsed.settings.activeBranchId = parsed.branches[0]?.id || 'br-main';
          migrated = true;
        }
        if (typeof parsed.settings.shiftOpeningCash !== 'number') {
          parsed.settings.shiftOpeningCash = 10000;
          parsed.settings.shiftOpenedAt = Date.now() - 12 * 60 * 60 * 1000;
          migrated = true;
        }
        if (typeof parsed.nextTokenSeq !== 'number') {
          parsed.nextTokenSeq = 203;
          migrated = true;
        }
        if (!parsed.settings.proFeaturesSeededV1) {
          const existingIds2 = new Set(parsed.orders.map((o) => o.id));
          for (const extraOrd of seed.orders) {
            if ((extraOrd.id === 'ord-133' || extraOrd.id === 'ord-134') && !existingIds2.has(extraOrd.id)) {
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

export function loadAndMigrateState(): InternalRestaurantState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as InternalRestaurantState;
      if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.menu)) {
        return migrateParsedState(parsed, true);
      }
    }
  } catch (err) {
    console.error('Failed to load persisted state, initializing fresh:', err);
  }
  const fresh = createInitialState();
  persistStateSync(fresh);
  return fresh;
}
