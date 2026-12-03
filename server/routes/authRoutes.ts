import { Express } from 'express';
import { store } from '../store';
import { Permission, RoleId } from '../../src/types/restaurant';
import {
  AuthedRequest,
  BroadcastFn,
  clearDeviceCookie,
  DEVICE_COOKIE_NAME,
  extractBearerVerified,
  parseCookies,
  requirePrimaryOwner,
  requireStaffPermission,
  setDeviceCookie,
  verifySameOriginOrCustomHeader,
} from '../middleware/auth';

export function registerAuthAndStaffRoutes(app: Express, broadcastState: BroadcastFn) {
  const getHwMeta = (req: AuthedRequest) => {
    const hardwareId =
      (typeof req.body?.hardwareId === 'string' && req.body.hardwareId.trim()) ||
      String(req.headers['x-hardware-id'] || '').trim() ||
      undefined;
    const hardwareLabel =
      (typeof req.body?.hardwareLabel === 'string' && req.body.hardwareLabel.trim()) ||
      String(req.headers['x-hardware-label'] || '').trim() ||
      undefined;
    return { hardwareId, hardwareLabel };
  };

  app.get('/api/auth/status', (req, res) => {
    const cookies = parseCookies(req);
    const { hardwareId } = getHwMeta(req);
    const inspected = store.inspectDeviceCookie(cookies[DEVICE_COOKIE_NAME], hardwareId);
    const guestSafe = store.getGuestSafeState();
    res.json({
      adminPasscodeConfigured: store.isAdminPasscodeConfigured(),
      strictDeviceLock: guestSafe.settings.strictDeviceLock ?? true,
      deviceStatus: inspected.status,
      device: inspected.device,
      staffHasPin: inspected.staffHasPin,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const { passcode } = req.body || {};
    if (typeof passcode !== 'string') {
      res.status(400).json({ error: 'Master Passcode is required.' });
      return;
    }
    const result = store.claimPrimaryOwnerPasscode(passcode);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }
    broadcastState('security:admin_claimed', {});
    res.json({
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id),
    });
  });

  app.post('/api/auth/owner-login', (req, res) => {
    const { passcode } = req.body || {};
    if (typeof passcode !== 'string' || !passcode.trim()) {
      res.status(400).json({ error: 'Owner Master Passcode is required.' });
      return;
    }
    const result = store.authenticateStaff('st-owner', passcode.trim());
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id),
    });
  });

  app.post('/api/auth/device-session', verifySameOriginOrCustomHeader, (req, res) => {
    const cookies = parseCookies(req);
    const pin = typeof req.body?.pin === 'string' ? req.body.pin : undefined;
    const { hardwareId, hardwareLabel } = getHwMeta(req);
    const result = store.authenticateByDeviceCookie(
      cookies[DEVICE_COOKIE_NAME],
      pin,
      hardwareId,
      hardwareLabel
    );
    if (!result.ok) {
      const code =
        result.status === 'pin_required' || result.status === 'invalid_pin'
          ? 401
          : result.status === 'revoked' || result.status === 'pending'
          ? 403
          : 401;
      res.status(code).json({
        error: result.error,
        status: result.status,
        device: result.device || null,
      });
      return;
    }
    res.json({
      token: result.token,
      staff: result.staff,
      device: result.device,
      state: store.getScopedStateForStaff(result.staff.id),
    });
  });

  app.post('/api/auth/logout-device', verifySameOriginOrCustomHeader, (req, res) => {
    clearDeviceCookie(res, req);
    res.json({ ok: true });
  });

  app.post('/api/auth/session', (req, res) => {
    const { staffId, pin } = req.body || {};
    if (typeof staffId !== 'string') {
      res.status(400).json({ error: 'staffId is required.' });
      return;
    }

    const callerAuth = extractBearerVerified(req);
    const callerIsOwner = Boolean(callerAuth && store.isPrimaryOwner(callerAuth.staffId));
    const cookies = parseCookies(req);
    const { hardwareId } = getHwMeta(req);
    const deviceCheck = store.inspectDeviceCookie(cookies[DEVICE_COOKIE_NAME], hardwareId);
    const matchingApprovedDevice =
      deviceCheck.status === 'approved' && deviceCheck.device?.staffId === staffId;

    if (!callerIsOwner && staffId !== 'st-owner' && !matchingApprovedDevice) {
      res.status(403).json({
        error:
          'Unauthorized access blocked. Only Primary Owner or an Owner-approved mobile device can open a worker session.',
      });
      return;
    }

    if (callerIsOwner && staffId !== 'st-owner') {
      const target = store.getStaffById(staffId);
      if (!target) {
        res.status(404).json({ error: 'Staff member not found.' });
        return;
      }
      if (store.getGuestSafeState().settings.requirePinForSwitch && target.hasPin) {
        const result = store.authenticateStaff(staffId, typeof pin === 'string' ? pin : undefined);
        if (!result.ok) {
          res.status(401).json({ error: result.error });
          return;
        }
        res.json({
          token: result.token,
          staff: result.staff,
          state: store.getScopedStateForStaff(result.staff.id),
        });
        return;
      }
      const token = store.authenticateStaff(staffId, undefined);
      if (token.ok) {
        res.json({
          token: token.token,
          staff: token.staff,
          state: store.getScopedStateForStaff(token.staff.id),
        });
        return;
      }
    }

    const result = store.authenticateStaff(staffId, typeof pin === 'string' ? pin : undefined);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id),
    });
  });

  app.post('/api/devices/pair', verifySameOriginOrCustomHeader, (req, res) => {
    const { code, deviceName } = req.body || {};
    if (typeof code !== 'string' || !code.trim()) {
      res.status(400).json({ error: 'Pairing code is required.' });
      return;
    }
    const ua = String(req.headers['user-agent'] || '').slice(0, 80);
    const { hardwareId, hardwareLabel } = getHwMeta(req);
    const result = store.redeemPairingCode(
      code,
      typeof deviceName === 'string' ? deviceName : undefined,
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
      broadcastState('devices:revoked', { deviceId: oldId, replacedBy: result.device.id });
    }
    broadcastState('devices:updated', { deviceId: result.device.id, staffId: result.staff.id });
    res.json({
      ok: true,
      device: result.device,
      token: result.token,
      staff: result.staff,
      state: store.getScopedStateForStaff(result.staff.id),
    });
  });

  app.post('/api/devices/request', verifySameOriginOrCustomHeader, (req, res) => {
    const { staffIdentifier, deviceName } = req.body || {};
    if (typeof staffIdentifier !== 'string' || !staffIdentifier.trim()) {
      res.status(400).json({ error: 'Staff Card ID (e.g. SG-WTR-101 / SG-CHF-101) is required.' });
      return;
    }
    const ua = String(req.headers['user-agent'] || '').slice(0, 80);
    const { hardwareId, hardwareLabel } = getHwMeta(req);
    const result = store.requestDeviceApproval(
      staffIdentifier.trim(),
      typeof deviceName === 'string' ? deviceName : undefined,
      ua,
      hardwareId,
      hardwareLabel
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    setDeviceCookie(res, req, result.cookieToken);
    broadcastState('devices:updated', { deviceId: result.device.id, status: 'pending' });
    res.json({ ok: true, device: result.device });
  });

  app.post('/api/devices/pairing-ticket', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const { staffId, deviceName, replaceExisting } = req.body || {};
    if (typeof staffId !== 'string' || !staffId.trim()) {
      res.status(400).json({ error: 'Target staffId is required.' });
      return;
    }
    const result = store.createDevicePairingTicket(
      staffId.trim(),
      typeof deviceName === 'string' ? deviceName : '',
      Boolean(replaceExisting)
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('devices:updated', { ticketId: result.ticket.id });
    res.json({
      ok: true,
      ticket: result.ticket,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/devices/:id/approve', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const actor = store.getStaffById(req.staffId!)?.name || 'Owner';
    const result = store.approveDevice(req.params.id, actor);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    for (const oldId of result.replacedDeviceIds) {
      broadcastState('devices:revoked', { deviceId: oldId, replacedBy: result.device.id });
    }
    broadcastState('devices:updated', { deviceId: result.device.id, status: 'approved' });
    res.json({
      ok: true,
      device: result.device,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/devices/:id/revoke', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const result = store.revokeDevice(req.params.id);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    broadcastState('devices:revoked', { deviceId: result.device.id });
    res.json({
      ok: true,
      device: result.device,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/rbac/permissions', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const { role, permission, enabled } = req.body || {};
    const validRoles: RoleId[] = ['owner', 'manager', 'waiter', 'chef', 'cashier'];
    if (!validRoles.includes(role) || typeof permission !== 'string' || typeof enabled !== 'boolean') {
      res.status(400).json({ error: 'Invalid role or permission payload.' });
      return;
    }
    const ok = store.updateRolePermission(role, permission as Permission, enabled);
    if (!ok) {
      res.status(400).json({
        error: 'Only the single Primary Owner may hold staff & security management permission.',
      });
      return;
    }
    broadcastState('rbac:updated', { role, permission });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/rbac/staff', requirePrimaryOwner, (req: AuthedRequest, res) => {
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
      extraDeduction,
    } = req.body || {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Staff name is required.' });
      return;
    }
    if (role === 'owner') {
      res.status(403).json({
        error: 'Only one Primary Owner account is allowed to maintain exclusive admin control.',
      });
      return;
    }
    const validRoles: RoleId[] = ['manager', 'waiter', 'chef', 'cashier'];
    const safeRole: RoleId = validRoles.includes(role) ? role : 'waiter';
    const member = store.createStaffMember({
      name,
      role: safeRole,
      email: String(email || `${name.toLowerCase().replace(/\s+/g, '.')}@spicegarden.pk`),
      pin: typeof pin === 'string' ? pin : undefined,
      employeeCode: typeof employeeCode === 'string' ? employeeCode : undefined,
      fatherName: typeof fatherName === 'string' ? fatherName : undefined,
      gender: gender === 'female' ? 'female' : 'male',
      phone: typeof phone === 'string' ? phone : undefined,
      address: typeof address === 'string' ? address : undefined,
      emergencyContactName: typeof emergencyContactName === 'string' ? emergencyContactName : undefined,
      emergencyPhone: typeof emergencyPhone === 'string' ? emergencyPhone : undefined,
      cnic: typeof cnic === 'string' ? cnic : undefined,
      bloodGroup: typeof bloodGroup === 'string' ? bloodGroup : undefined,
      joiningDate: typeof joiningDate === 'string' ? joiningDate : undefined,
      photoUrl: photoUrl === null || typeof photoUrl === 'string' ? photoUrl : undefined,
      dutyInTime: typeof dutyInTime === 'string' ? dutyInTime : undefined,
      dutyOutTime: typeof dutyOutTime === 'string' ? dutyOutTime : undefined,
      weeklyOffDay: typeof weeklyOffDay === 'string' ? weeklyOffDay : undefined,
      assignedDutyZone: typeof assignedDutyZone === 'string' ? assignedDutyZone : undefined,
      assignedTableFrom: assignedTableFrom ? Number(assignedTableFrom) : null,
      assignedTableTo: assignedTableTo ? Number(assignedTableTo) : null,
      assignedDutyNote: typeof assignedDutyNote === 'string' ? assignedDutyNote : undefined,
      baseSalary: baseSalary !== undefined ? Number(baseSalary) : undefined,
      advanceTaken: advanceTaken !== undefined ? Number(advanceTaken) : undefined,
      extraDeduction: extraDeduction !== undefined ? Number(extraDeduction) : undefined,
    });
    broadcastState('staff:created', { staffId: member.id });
    res.json({ member, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.patch('/api/rbac/staff/:id', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const body = { ...(req.body || {}) };
    if (req.params.id !== 'st-owner' && body.role === 'owner') {
      res.status(403).json({ error: 'Cannot promote another account to Primary Owner.' });
      return;
    }
    if (req.params.id === 'st-owner' && body.role && body.role !== 'owner') {
      res.status(400).json({ error: 'Primary Owner role cannot be downgraded.' });
      return;
    }
    const ok = store.updateStaffMember(req.params.id, body);
    if (!ok) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    broadcastState('staff:updated', { staffId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/payroll/rules', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const rules = store.updatePayrollRules(req.body || {});
    broadcastState('payroll:rules_updated', {});
    res.json({ rules, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/payroll/staff/:id/transaction', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const { type, amount, note } = req.body || {};
    const validTypes = ['advance', 'advance_repay', 'deduction', 'reward', 'salary_update'];
    if (!validTypes.includes(type)) {
      res.status(400).json({ error: 'Invalid payroll transaction type.' });
      return;
    }
    const actor = store.getStaffById(req.staffId!)?.name || 'Owner';
    const result = store.recordSalaryTransaction(req.params.id, {
      type,
      amount: Number(amount || 0),
      note: typeof note === 'string' ? note : '',
      actorName: actor,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('payroll:transaction', { staffId: req.params.id, type });
    res.json({
      staff: result.staff,
      transaction: result.transaction,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/attendance/scan', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canRecordAttendance =
      store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    if (!canRecordAttendance) {
      res.status(403).json({
        error: 'Attendance (Hazri) must be recorded on the Main System by Owner or Manager.',
      });
      return;
    }
    const { identifier, mode, method } = req.body || {};
    if (typeof identifier !== 'string' || !identifier.trim()) {
      res.status(400).json({ error: 'Staff ID, Employee Code, or QR value is required.' });
      return;
    }
    const safeMode = mode === 'in' || mode === 'out' ? mode : 'toggle';
    const safeMethod = method === 'manual' ? 'manual' : 'qr_scan';
    const result = store.clockInOutByCodeOrId(identifier, safeMode, safeMethod);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('attendance:updated', {
      staffId: result.staff.id,
      action: result.action,
    });
    res.json({
      action: result.action,
      staff: result.staff,
      record: result.record,
      assignedTablesCount: result.assignedTablesCount,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/attendance/leave', requireStaffPermission(), (req: AuthedRequest, res) => {
    const canRecordAttendance =
      store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    if (!canRecordAttendance) {
      res.status(403).json({
        error: 'Only Owner or Manager can mark staff leave (Chutti).',
      });
      return;
    }
    const { staffId, date, reason } = req.body || {};
    if (typeof staffId !== 'string' || !staffId.trim()) {
      res.status(400).json({ error: 'staffId is required.' });
      return;
    }
    const result = store.markStaffLeave(
      staffId,
      typeof date === 'string' ? date : undefined,
      typeof reason === 'string' ? reason : undefined
    );
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    broadcastState('attendance:updated', { staffId, action: 'leave' });
    res.json({ record: result.record, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/staff/self-attendance', requireStaffPermission(), (req: AuthedRequest, res) => {
    const { action, staffId: requestedStaffId } = req.body || {};
    if (action !== 'in' && action !== 'out') {
      res.status(400).json({ error: 'Valid action ("in" or "out") is required.' });
      return;
    }
    const isOwner = store.isPrimaryOwner(req.staffId!);
    const { hardwareId } = getHwMeta(req);
    let targetStaffId = req.staffId!;

    if (isOwner) {
      if (typeof requestedStaffId === 'string' && requestedStaffId.trim()) {
        targetStaffId = requestedStaffId.trim();
      }
    } else {
      if (typeof requestedStaffId === 'string' && requestedStaffId.trim() && requestedStaffId.trim() !== req.staffId) {
        res.status(403).json({
          error: 'Security Alert: Aap kisi doosre staff member ki Hazri ya Chutti nahi laga sakte.',
        });
        return;
      }
      const hwCheck = store.verifyBoundDeviceHardware(req.deviceId, req.staffId!, hardwareId);
      if (!hwCheck.ok) {
        res.status(403).json({ error: hwCheck.error });
        return;
      }
      const cookies = parseCookies(req);
      const cookieInspect = store.inspectDeviceCookie(cookies[DEVICE_COOKIE_NAME], hardwareId);
      if (
        cookieInspect.status !== 'approved' ||
        cookieInspect.device?.id !== req.deviceId ||
        cookieInspect.device?.staffId !== req.staffId
      ) {
        res.status(403).json({
          error: 'Hardware Device Session invalid. Apne registered mobile par dubara unlock karein.',
        });
        return;
      }
    }

    const result = store.clockInOutByCodeOrId(targetStaffId, action, 'qr_scan');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('attendance:updated', {
      staffId: result.staff.id,
      action: result.action,
    });
    res.json({
      ok: true,
      action: result.action,
      staff: result.staff,
      record: result.record,
      assignedTablesCount: result.assignedTablesCount,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/chef/scan-card', requireStaffPermission(), (req: AuthedRequest, res) => {
    const { identifier, chefId, mode } = req.body || {};
    if (typeof identifier !== 'string' || !identifier.trim()) {
      res.status(400).json({ error: 'Chef ID Card number or QR code is required.' });
      return;
    }
    const isAdmin =
      store.isPrimaryOwner(req.staffId!) || store.hasPermission(req.staffId!, 'menu:edit');
    const actingChef =
      isAdmin && typeof chefId === 'string' && store.getStaffById(chefId)
        ? store.getStaffById(chefId)!
        : store.getStaffById(req.staffId!)!;

    if (!actingChef) {
      res.status(404).json({ error: 'Chef profile not found.' });
      return;
    }

    if (!isAdmin) {
      const { hardwareId } = getHwMeta(req);
      if (req.deviceId) {
        const hwCheck = store.verifyBoundDeviceHardware(req.deviceId, req.staffId!, hardwareId);
        if (!hwCheck.ok) {
          res.status(403).json({ error: hwCheck.error });
          return;
        }
      }
      const cleanId = identifier.trim().toLowerCase();
      const matchesOwn =
        actingChef.id.toLowerCase() === cleanId ||
        (actingChef.employeeCode || '').toLowerCase() === cleanId;
      if (!matchesOwn) {
        res.status(403).json({
          error: `You can only scan your own Duty Card (${actingChef.employeeCode || actingChef.id}).`,
        });
        return;
      }
    }

    const safeMode = mode === 'in' || mode === 'out' ? mode : 'in';
    const result = store.clockInOutByCodeOrId(identifier.trim(), safeMode, 'qr_scan');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    broadcastState('attendance:updated', {
      staffId: result.staff.id,
      action: result.action,
    });
    res.json({
      action: result.action,
      staff: result.staff,
      record: result.record,
      state: store.getScopedStateForStaff(req.staffId!),
    });
  });

  app.post('/api/staff/self-photo', requireStaffPermission(), (req: AuthedRequest, res) => {
    const isOwner = store.isPrimaryOwner(req.staffId!);
    const requestedTarget =
      typeof req.body?.waiterId === 'string' && req.body.waiterId.trim()
        ? req.body.waiterId.trim()
        : req.staffId!;
    const targetId = isOwner ? requestedTarget : req.staffId!;
    if (!isOwner && requestedTarget !== req.staffId) {
      res.status(403).json({ error: 'Only Primary Owner can update another staff member photo.' });
      return;
    }
    const photoUrl = req.body?.photoUrl;
    if (photoUrl !== null && typeof photoUrl !== 'string') {
      res.status(400).json({ error: 'Valid photo data URL is required.' });
      return;
    }
    const ok = store.updateStaffMember(targetId, { photoUrl });
    if (!ok) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    broadcastState('staff:updated', { staffId: targetId });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/rbac/staff/:id/pin', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const pin = String(req.body?.pin || '');
    const ok = store.setStaffPin(req.params.id, pin);
    if (!ok) {
      res.status(400).json({
        error: 'Unable to update PIN (Primary Owner passcode cannot be cleared).',
      });
      return;
    }
    broadcastState('staff:pin_updated', { staffId: req.params.id });
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/rbac/pin-mode', requirePrimaryOwner, (req: AuthedRequest, res) => {
    store.toggleRequirePin(Boolean(req.body?.requirePin));
    broadcastState('rbac:pin_mode_updated', {});
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/rbac/strict-device-lock', requirePrimaryOwner, (req: AuthedRequest, res) => {
    store.toggleStrictDeviceLock(Boolean(req.body?.strict));
    broadcastState('rbac:device_lock_updated', {});
    res.json({ ok: true, state: store.getScopedStateForStaff(req.staffId!) });
  });

  app.post('/api/staff/:id/reward', requirePrimaryOwner, (req: AuthedRequest, res) => {
    const amount = Number(req.body?.amount || 500);
    const result = store.awardWaiterBonus(req.params.id, amount);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    broadcastState('staff:rewarded', { staffId: req.params.id, amount });
    res.json({ staff: result.staff, state: store.getScopedStateForStaff(req.staffId!) });
  });
}
