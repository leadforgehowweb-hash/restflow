import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Plus,
  ScanLine,
  Search,
  ShieldCheck,
  Smartphone,
  Unlock,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AttendanceRecord,
  DEFAULT_PAYROLL_RULES,
  PayrollRuleSettings,
  Permission,
  PublicRestaurantState,
  ROLE_LABELS,
  RoleId,
  SalaryTransaction,
  StaffGender,
  StaffMember,
} from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { StaffPerformanceModal } from './StaffPerformanceModal';
import {
  AttendanceStaffStats,
  BioFormState,
  ROLES,
  ROLE_URDU,
  getLocalDateKey,
} from './staff/staffHelpers';
import { StaffDirectoryTab } from './staff/StaffDirectoryTab';
import { AttendanceTerminalTab } from './staff/AttendanceTerminalTab';
import { PayrollManagementTab } from './staff/PayrollManagementTab';
import { MobileSecurityTab } from './staff/MobileSecurityTab';
import { StaffBioModal } from './staff/StaffBioModal';
import { StaffIdCardModal } from './staff/StaffIdCardModal';
import {
  StaffAttendanceHistoryModal,
  StaffLeaveModal,
  StaffSalaryTxModal,
  StaffSetPinModal,
} from './staff/StaffExtraModals';

interface StaffRolesViewProps {
  state: PublicRestaurantState;
  activeStaff: StaffMember | null;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  onRequestSwitchStaff: (staff: StaffMember) => void;
}

export const StaffRolesView: React.FC<StaffRolesViewProps> = ({
  state,
  activeStaff,
  hasPermission,
  apiCall,
  onRequestSwitchStaff,
}) => {
  const [subTab, setSubTab] = useState<'directory' | 'attendance' | 'payroll' | 'security'>(
    'directory'
  );
  const [roleFilter, setRoleFilter] = useState<RoleId | 'all'>('all');
  const [genderFilter, setGenderFilter] = useState<StaffGender | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [nowTick, setNowTick] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const [ruleForm, setRuleForm] = useState<PayrollRuleSettings>({
    ...DEFAULT_PAYROLL_RULES,
    ...(state.settings.payrollRules || {}),
  });
  useEffect(() => {
    setRuleForm({
      ...DEFAULT_PAYROLL_RULES,
      ...(state.settings.payrollRules || {}),
    });
  }, [state.settings.payrollRules]);

  const [txModal, setTxModal] = useState<{
    staff: StaffMember;
    type: SalaryTransaction['type'];
    amount: string;
    note: string;
  } | null>(null);

  const [bioModalMode, setBioModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [bioForm, setBioForm] = useState<BioFormState>({
    employeeCode: '',
    name: '',
    fatherName: '',
    gender: 'male',
    role: 'waiter',
    email: '',
    phone: '',
    address: '',
    emergencyContactName: '',
    emergencyPhone: '',
    cnic: '',
    bloodGroup: 'O+',
    joiningDate: new Date().toISOString().slice(0, 10),
    dutyInTime: '09:00',
    dutyOutTime: '18:00',
    weeklyOffDay: 'Sunday',
    assignedDutyZone: 'Main Hall',
    assignedTableFrom: '',
    assignedTableTo: '',
    assignedDutyNote: '',
    baseSalary: '35000',
    advanceTaken: '0',
    pin: '',
    photoUrl: null,
  });

  const [lastScanResult, setLastScanResult] = useState<{
    action: 'in' | 'out';
    staffName: string;
    code: string;
    assignedTablesCount: number;
    timeLabel: string;
  } | null>(null);

  const [leaveTarget, setLeaveTarget] = useState<StaffMember | null>(null);
  const [leaveDate, setLeaveDate] = useState(getLocalDateKey());
  const [leaveReason, setLeaveReason] = useState('Casual Leave');
  const [historyTarget, setHistoryTarget] = useState<StaffMember | null>(null);
  const [pinTarget, setPinTarget] = useState<StaffMember | null>(null);
  const [pinValue, setPinValue] = useState('');
  const [cardTarget, setCardTarget] = useState<StaffMember | null>(null);
  const [perfTarget, setPerfTarget] = useState<StaffMember | null>(null);

  const canManageRbac = hasPermission('rbac:manage');
  const canRecordAttendance = canManageRbac || hasPermission('menu:edit');

  const handleAttendanceAction = async (
    identifier: string,
    mode: 'toggle' | 'in' | 'out' = 'toggle',
    method: 'qr_scan' | 'manual' = 'qr_scan'
  ) => {
    const clean = identifier.trim();
    if (!clean) return;
    const res = await apiCall<{
      action: 'in' | 'out';
      staff: StaffMember;
      record: AttendanceRecord;
      assignedTablesCount: number;
    }>('/api/attendance/scan', 'POST', { identifier: clean, mode, method });

    if (res.ok && res.data) {
      setLastScanResult({
        action: res.data.action,
        staffName: res.data.staff.name,
        code: res.data.staff.employeeCode || res.data.staff.id,
        assignedTablesCount: res.data.assignedTablesCount || 0,
        timeLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }
  };

  const openAddModal = () => {
    setEditingStaff(null);
    const defaultRole: RoleId = roleFilter === 'all' ? 'waiter' : roleFilter;
    const defaultGender: StaffGender = genderFilter === 'all' ? 'male' : genderFilter;
    setBioForm({
      employeeCode: '',
      name: '',
      fatherName: '',
      gender: defaultGender,
      role: defaultRole,
      email: '',
      phone: '',
      address: '',
      emergencyContactName: '',
      emergencyPhone: '',
      cnic: '',
      bloodGroup: 'O+',
      joiningDate: new Date().toISOString().slice(0, 10),
      dutyInTime: '09:00',
      dutyOutTime: '18:00',
      weeklyOffDay: 'Sunday',
      assignedDutyZone: state.tableZones[0] || 'Main Hall',
      assignedTableFrom: '',
      assignedTableTo: '',
      assignedDutyNote: '',
      baseSalary:
        defaultRole === 'owner'
          ? '150000'
          : defaultRole === 'manager'
          ? '75000'
          : defaultRole === 'chef'
          ? '65000'
          : defaultRole === 'cashier'
          ? '45000'
          : '35000',
      advanceTaken: '0',
      pin: '',
      photoUrl: null,
    });
    setBioModalMode('add');
  };

  const openEditModal = (st: StaffMember) => {
    setEditingStaff(st);
    setBioForm({
      employeeCode: st.employeeCode || '',
      name: st.name || '',
      fatherName: st.fatherName || '',
      gender: st.gender === 'female' ? 'female' : 'male',
      role: st.role,
      email: st.email || '',
      phone: st.phone || '',
      address: st.address || '',
      emergencyContactName: st.emergencyContactName || '',
      emergencyPhone: st.emergencyPhone || '',
      cnic: st.cnic || '',
      bloodGroup: st.bloodGroup || 'O+',
      joiningDate: st.joiningDate || new Date().toISOString().slice(0, 10),
      dutyInTime: st.dutyInTime || '09:00',
      dutyOutTime: st.dutyOutTime || '18:00',
      weeklyOffDay: st.weeklyOffDay || 'Sunday',
      assignedDutyZone: st.assignedDutyZone || state.tableZones[0] || 'Main Hall',
      assignedTableFrom: st.assignedTableFrom ? String(st.assignedTableFrom) : '',
      assignedTableTo: st.assignedTableTo ? String(st.assignedTableTo) : '',
      assignedDutyNote: st.assignedDutyNote || '',
      baseSalary: String(st.baseSalary || 35000),
      advanceTaken: String(st.advanceTaken || 0),
      pin: '',
      photoUrl: st.photoUrl || null,
    });
    setBioModalMode('edit');
  };

  const closeBioModal = () => {
    setBioModalMode(null);
    setEditingStaff(null);
  };

  const handleSaveBioForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bioForm.name.trim()) return;

    const tblFrom = Number(bioForm.assignedTableFrom) || null;
    const tblTo = Number(bioForm.assignedTableTo) || null;
    const baseSal = Math.max(0, Number(bioForm.baseSalary) || 35000);
    const advTaken = Math.max(0, Number(bioForm.advanceTaken) || 0);

    if (bioModalMode === 'add') {
      const autoEmail =
        bioForm.email.trim() ||
        `${bioForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.')}@spicegarden.pk`;
      const res = await apiCall<{ member: StaffMember }>(
        '/api/rbac/staff',
        'POST',
        {
          employeeCode: bioForm.employeeCode.trim() || undefined,
          name: bioForm.name.trim(),
          fatherName: bioForm.fatherName.trim(),
          gender: bioForm.gender,
          role: bioForm.role,
          email: autoEmail,
          phone: bioForm.phone.trim(),
          address: bioForm.address.trim(),
          emergencyContactName: bioForm.emergencyContactName.trim(),
          emergencyPhone: bioForm.emergencyPhone.trim(),
          cnic: bioForm.cnic.trim(),
          bloodGroup: bioForm.bloodGroup.trim(),
          joiningDate: bioForm.joiningDate,
          dutyInTime: bioForm.dutyInTime,
          dutyOutTime: bioForm.dutyOutTime,
          weeklyOffDay: bioForm.weeklyOffDay,
          assignedDutyZone: bioForm.assignedDutyZone,
          assignedTableFrom: tblFrom,
          assignedTableTo: tblTo,
          assignedDutyNote: bioForm.assignedDutyNote.trim(),
          baseSalary: baseSal,
          advanceTaken: advTaken,
          pin: bioForm.pin.trim() || undefined,
          photoUrl: bioForm.photoUrl,
        },
        `${bioForm.name.trim()} (${ROLE_LABELS[bioForm.role]}) added! Ab neeche se unka mobile connect karein.`
      );
      if (res.ok) {
        closeBioModal();
        if (res.data?.member && res.data.member.role !== 'owner') {
          setPerfTarget(res.data.member);
        }
      }
    } else if (bioModalMode === 'edit' && editingStaff) {
      const res = await apiCall(
        `/api/rbac/staff/${editingStaff.id}`,
        'PATCH',
        {
          employeeCode: bioForm.employeeCode.trim(),
          name: bioForm.name.trim(),
          fatherName: bioForm.fatherName.trim(),
          gender: bioForm.gender,
          role: bioForm.role,
          email: bioForm.email.trim(),
          phone: bioForm.phone.trim(),
          address: bioForm.address.trim(),
          emergencyContactName: bioForm.emergencyContactName.trim(),
          emergencyPhone: bioForm.emergencyPhone.trim(),
          cnic: bioForm.cnic.trim(),
          bloodGroup: bioForm.bloodGroup.trim(),
          joiningDate: bioForm.joiningDate,
          dutyInTime: bioForm.dutyInTime,
          dutyOutTime: bioForm.dutyOutTime,
          weeklyOffDay: bioForm.weeklyOffDay,
          assignedDutyZone: bioForm.assignedDutyZone,
          assignedTableFrom: tblFrom,
          assignedTableTo: tblTo,
          assignedDutyNote: bioForm.assignedDutyNote.trim(),
          baseSalary: baseSal,
          advanceTaken: advTaken,
          photoUrl: bioForm.photoUrl,
        },
        `Updated Bio-Data & Duty Schedule for ${bioForm.name.trim()}.`
      );
      if (res.ok) closeBioModal();
    }
  };

  const handleSavePayrollRules = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiCall(
      '/api/payroll/rules',
      'POST',
      ruleForm,
      'Payroll percentages, reward & katoti rules updated!'
    );
  };

  const handleResetPayrollRules = async () => {
    setRuleForm({ ...DEFAULT_PAYROLL_RULES });
    await apiCall(
      '/api/payroll/rules',
      'POST',
      DEFAULT_PAYROLL_RULES,
      'Payroll rules reset to default percentages.'
    );
  };

  const handleSaveSalaryTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txModal) return;
    const amt = Math.max(0, Math.round(Number(txModal.amount) || 0));
    if (amt <= 0 && txModal.type !== 'salary_update') return;
    const res = await apiCall(
      `/api/payroll/staff/${txModal.staff.id}/transaction`,
      'POST',
      {
        type: txModal.type,
        amount: amt,
        note: txModal.note.trim(),
        actorName: activeStaff?.name || 'Admin',
      },
      `Updated payroll for ${txModal.staff.name}.`
    );
    if (res.ok) setTxModal(null);
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTarget) return;
    const res = await apiCall(
      `/api/rbac/staff/${pinTarget.id}/pin`,
      'POST',
      { pin: pinValue },
      pinValue.trim()
        ? `PIN updated and hashed for ${pinTarget.name}.`
        : `PIN cleared for ${pinTarget.name}.`
    );
    if (res.ok) {
      setPinTarget(null);
      setPinValue('');
    }
  };

  const handleConfirmLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveTarget) return;
    const res = await apiCall(
      '/api/attendance/leave',
      'POST',
      { staffId: leaveTarget.id, date: leaveDate, reason: leaveReason },
      `Marked leave (Chutti) for ${leaveTarget.name} on ${leaveDate}.`
    );
    if (res.ok) setLeaveTarget(null);
  };

  const todayKey = getLocalDateKey(nowTick);

  const attendanceStatsByStaff = useMemo(() => {
    const nowDate = new Date(nowTick);
    const weekStartTs = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate() - 6
    ).getTime();
    const monthStartStr = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(
      2,
      '0'
    )}-01`;
    const yearPrefix = `${nowDate.getFullYear()}-`;

    const map = new Map<string, AttendanceStaffStats>();

    for (const st of state.staff) {
      const records = (state.attendanceRecords || []).filter((r) => r.staffId === st.id);
      const todayRecords = records.filter((r) => r.date === todayKey);
      const todayOpen =
        todayRecords.find((r) => r.checkInAt !== null && r.checkOutAt === null) || null;
      const todayLatest = todayRecords[0] || null;

      let weeklyMinutes = 0;
      let monthlyMinutes = 0;
      let yearlyMinutes = 0;
      let leaveCountYear = 0;
      let leaveCountMonth = 0;
      let presentDaysMonth = 0;

      for (const r of records) {
        const liveMins =
          r.checkInAt && !r.checkOutAt
            ? Math.max(0, Math.round((nowTick - r.checkInAt) / 60000))
            : r.workedMinutes || 0;

        if (r.status === 'leave') {
          if (r.date.startsWith(yearPrefix)) leaveCountYear += 1;
          if (r.date >= monthStartStr) leaveCountMonth += 1;
          continue;
        }

        const recDateTs = new Date(`${r.date}T12:00:00`).getTime();
        if (recDateTs >= weekStartTs) weeklyMinutes += liveMins;
        if (r.date >= monthStartStr) {
          monthlyMinutes += liveMins;
          presentDaysMonth += 1;
        }
        if (r.date.startsWith(yearPrefix)) yearlyMinutes += liveMins;
      }

      map.set(st.id, {
        todayOpen,
        todayLatest,
        weeklyMinutes,
        monthlyMinutes,
        yearlyMinutes,
        leaveCountYear,
        leaveCountMonth,
        presentDaysMonth,
      });
    }

    return map;
  }, [state.staff, state.attendanceRecords, todayKey, nowTick]);

  const todaySummary = useMemo(() => {
    let presentNow = 0;
    let checkedOut = 0;
    let onLeave = 0;
    let absentNotIn = 0;
    for (const st of state.staff) {
      const info = attendanceStatsByStaff.get(st.id);
      if (info?.todayOpen) presentNow += 1;
      else if (info?.todayLatest?.status === 'leave') onLeave += 1;
      else if (info?.todayLatest?.checkOutAt) checkedOut += 1;
      else absentNotIn += 1;
    }
    return { presentNow, checkedOut, onLeave, absentNotIn };
  }, [state.staff, attendanceStatsByStaff]);

  const roleCounts = useMemo(() => {
    const counts: Record<RoleId | 'all', number> = {
      all: state.staff.length,
      owner: 0,
      manager: 0,
      waiter: 0,
      chef: 0,
      cashier: 0,
    };
    for (const s of state.staff) {
      counts[s.role] = (counts[s.role] || 0) + 1;
    }
    return counts;
  }, [state.staff]);

  const roleMatchedStaff = useMemo(() => {
    if (roleFilter === 'all') return state.staff;
    return state.staff.filter((s) => s.role === roleFilter);
  }, [state.staff, roleFilter]);

  const genderCountsForRole = useMemo(() => {
    let male = 0;
    let female = 0;
    for (const s of roleMatchedStaff) {
      if ((s.gender || 'male') === 'female') female += 1;
      else male += 1;
    }
    return { all: roleMatchedStaff.length, male, female };
  }, [roleMatchedStaff]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleMatchedStaff.filter((s) => {
      const g: StaffGender = s.gender === 'female' ? 'female' : 'male';
      if (genderFilter !== 'all' && g !== genderFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.employeeCode || '').toLowerCase().includes(q) ||
        (s.fatherName || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.emergencyPhone || '').toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [roleMatchedStaff, genderFilter, searchQuery]);

  const pendingDevices = (state.authorizedDevices || []).filter((d) => d.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Header & Security Mode */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#8B1E3F]" />
            <span>Staff Bio-Data, ID Cards &amp; Attendance (عملہ، حاضری اور ڈیوٹی ٹائم)</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Role/Gender filter buttons, full bio-data, camera photo, printable ID card, aur Card Scan / Manual Hazri system.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => setSubTab('directory')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                subTab === 'directory'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Bio-Data &amp; ID Cards ({state.staff.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('attendance')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                subTab === 'attendance'
                  ? 'bg-[#8B1E3F] text-white shadow-xs'
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>Hazri &amp; Duty Terminal ({todaySummary.presentNow} In)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('payroll')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                subTab === 'payroll'
                  ? 'bg-[#8B1E3F] text-white shadow-xs'
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Salary, Advance &amp; Rules · تنخواہ</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('security')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                subTab === 'security'
                  ? 'bg-gray-900 text-white shadow-xs'
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>
                Mobile Security (
                {pendingDevices.length > 0
                  ? `${pendingDevices.length} Pending`
                  : (state.authorizedDevices || []).filter((d) => d.status === 'approved').length}
                )
              </span>
            </button>
          </div>

          <button
            disabled={!canManageRbac}
            onClick={() =>
              apiCall(
                '/api/rbac/pin-mode',
                'POST',
                { requirePin: !state.settings.requirePinForSwitch },
                !state.settings.requirePinForSwitch
                  ? 'PIN verification enabled for role switching.'
                  : 'Quick role switching enabled.'
              )
            }
            className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
              state.settings.requirePinForSwitch
                ? 'border-[#8B1E3F] bg-[#8B1E3F]/5 text-[#8B1E3F]'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {state.settings.requirePinForSwitch ? (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>PIN: ON</span>
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>PIN: OFF</span>
              </>
            )}
          </button>

          <button
            disabled={!canManageRbac}
            onClick={openAddModal}
            className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#731834] disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Staff &amp; Bio-Data</span>
          </button>
        </div>
      </div>

      {/* Live Pending Mobile Approval Alert for Primary Owner */}
      {canManageRbac && pendingDevices.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-amber-700" />
              <span>
                {pendingDevices.length} Worker / Chef Mobile Approval Request(s) Pending!
              </span>
            </div>
            <p className="text-[11px] text-amber-900">
              Sirf Primary Owner unki mobile device ko approve ya block kar sakta hai.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pendingDevices.slice(0, 3).map((reqDev) => (
              <div
                key={reqDev.id}
                className="bg-white border border-amber-300 rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs"
              >
                <span className="font-bold text-gray-900">
                  {reqDev.staffName} ({ROLE_LABELS[reqDev.role]}) · {reqDev.deviceName}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    apiCall(
                      `/api/devices/${reqDev.id}/approve`,
                      'POST',
                      {},
                      `${reqDev.staffName} mobile approved!`
                    )
                  }
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px]"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() =>
                    apiCall(
                      `/api/devices/${reqDev.id}/revoke`,
                      'POST',
                      {},
                      `${reqDev.deviceName} blocked.`
                    )
                  }
                  className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px]"
                >
                  Block
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Role + Gender Filter Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mr-1">
              Role Filter:
            </span>
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                roleFilter === 'all'
                  ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
              }`}
            >
              All Staff · کل ({roleCounts.all})
            </button>
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  roleFilter === r
                    ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {ROLE_LABELS[r]} · {ROLE_URDU[r]} ({roleCounts[r]})
              </button>
            ))}
          </div>

          <div className="relative min-w-[230px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Name, ID (SG-WTR...), Phone..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#8B1E3F]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mr-1 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              Gender / جنس:
            </span>
            <button
              type="button"
              onClick={() => setGenderFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                genderFilter === 'all'
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              All ({genderCountsForRole.all})
            </button>
            <button
              type="button"
              onClick={() => setGenderFilter('male')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                genderFilter === 'male'
                  ? 'bg-sky-700 text-white border-sky-700'
                  : 'bg-sky-50/70 text-sky-900 border-sky-200 hover:bg-sky-100'
              }`}
            >
              Gents · مرد ({genderCountsForRole.male})
            </button>
            <button
              type="button"
              onClick={() => setGenderFilter('female')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                genderFilter === 'female'
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-rose-50/70 text-rose-900 border-rose-200 hover:bg-rose-100'
              }`}
            >
              Female · خواتین ({genderCountsForRole.female})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
            <button
              type="button"
              onClick={() => {
                setRoleFilter('waiter');
                setGenderFilter('male');
              }}
              className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold"
            >
              Gents Waiters (
              {state.staff.filter((s) => s.role === 'waiter' && (s.gender || 'male') === 'male').length}
              )
            </button>
            <button
              type="button"
              onClick={() => {
                setRoleFilter('waiter');
                setGenderFilter('female');
              }}
              className="px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold border border-rose-200"
            >
              Female Waiters (
              {state.staff.filter((s) => s.role === 'waiter' && s.gender === 'female').length})
            </button>
          </div>
        </div>
      </div>

      {subTab === 'directory' && (
        <StaffDirectoryTab
          state={state}
          filteredStaff={filteredStaff}
          activeStaff={activeStaff}
          roleFilter={roleFilter}
          genderFilter={genderFilter}
          nowTick={nowTick}
          canManageRbac={canManageRbac}
          canRecordAttendance={canRecordAttendance}
          attendanceStatsByStaff={attendanceStatsByStaff}
          apiCall={apiCall}
          onSetPerfTarget={setPerfTarget}
          onOpenEditModal={openEditModal}
          onSetCardTarget={setCardTarget}
          onSetPinTarget={(st) => {
            setPinTarget(st);
            setPinValue('');
          }}
          onRequestSwitchStaff={onRequestSwitchStaff}
          onAttendanceAction={handleAttendanceAction}
        />
      )}

      {subTab === 'security' && (
        <MobileSecurityTab
          state={state}
          canManageRbac={canManageRbac}
          apiCall={apiCall}
        />
      )}

      {subTab === 'attendance' && (
        <AttendanceTerminalTab
          state={state}
          filteredStaff={filteredStaff}
          nowTick={nowTick}
          todayKey={todayKey}
          canRecordAttendance={canRecordAttendance}
          attendanceStatsByStaff={attendanceStatsByStaff}
          todaySummary={todaySummary}
          lastScanResult={lastScanResult}
          onDismissScanResult={() => setLastScanResult(null)}
          onAttendanceAction={handleAttendanceAction}
          onOpenLeaveModal={(st) => {
            setLeaveTarget(st);
            setLeaveDate(todayKey);
            setLeaveReason('Casual Leave');
          }}
          onOpenHistoryModal={setHistoryTarget}
          onSetPerfTarget={setPerfTarget}
        />
      )}

      {subTab === 'payroll' && (
        <PayrollManagementTab
          state={state}
          filteredStaff={filteredStaff}
          nowTick={nowTick}
          canManageRbac={canManageRbac}
          ruleForm={ruleForm}
          setRuleForm={setRuleForm}
          onSavePayrollRules={handleSavePayrollRules}
          onResetPayrollRules={handleResetPayrollRules}
          onOpenTxModal={setTxModal}
          onSetPerfTarget={setPerfTarget}
        />
      )}

      {bioModalMode && (
        <StaffBioModal
          mode={bioModalMode}
          editingStaff={editingStaff}
          bioForm={bioForm}
          setBioForm={setBioForm}
          tableZones={state.tableZones}
          currency={state.settings.currency}
          onClose={closeBioModal}
          onSubmit={handleSaveBioForm}
        />
      )}

      {cardTarget && (
        <StaffIdCardModal
          cardTarget={cardTarget}
          restaurantName={state.settings.restaurantName}
          brandName={state.settings.brandName}
          onClose={() => setCardTarget(null)}
          onEditBio={openEditModal}
        />
      )}

      {leaveTarget && (
        <StaffLeaveModal
          leaveTarget={leaveTarget}
          leaveDate={leaveDate}
          setLeaveDate={setLeaveDate}
          leaveReason={leaveReason}
          setLeaveReason={setLeaveReason}
          onClose={() => setLeaveTarget(null)}
          onSubmit={handleConfirmLeave}
        />
      )}

      {historyTarget && (
        <StaffAttendanceHistoryModal
          historyTarget={historyTarget}
          attendanceRecords={state.attendanceRecords || []}
          nowTick={nowTick}
          onClose={() => setHistoryTarget(null)}
        />
      )}

      {pinTarget && (
        <StaffSetPinModal
          pinTarget={pinTarget}
          pinValue={pinValue}
          setPinValue={setPinValue}
          onClose={() => setPinTarget(null)}
          onSubmit={handleSavePin}
        />
      )}

      {txModal && (
        <StaffSalaryTxModal
          txModal={txModal}
          setTxModal={setTxModal}
          currency={state.settings.currency}
          onSubmit={handleSaveSalaryTx}
        />
      )}

      {perfTarget && (
        <StaffPerformanceModal
          key={perfTarget.id}
          staff={state.staff.find((s) => s.id === perfTarget.id) || perfTarget}
          state={state}
          nowTick={nowTick}
          canManageRbac={canManageRbac}
          apiCall={apiCall}
          onClose={() => setPerfTarget(null)}
          onOpenIdCard={(s) => setCardTarget(s)}
          onOpenEditBio={canManageRbac ? (s) => openEditModal(s) : undefined}
        />
      )}
    </div>
  );
};
