import React from 'react';
import {
  CalendarOff,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  KeyRound,
  Lock,
  MapPin,
  Phone,
  PhoneCall,
  Smartphone,
} from 'lucide-react';
import {
  ALL_PERMISSIONS,
  PublicRestaurantState,
  ROLE_LABELS,
  RoleId,
  StaffGender,
  StaffMember,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { computeStaffPerformance } from '../../utils/staffPerformance';
import { AttendanceStaffStats, ROLES, ROLE_URDU, getInitials } from './staffHelpers';

interface StaffDirectoryTabProps {
  state: PublicRestaurantState;
  filteredStaff: StaffMember[];
  activeStaff: StaffMember | null;
  roleFilter: RoleId | 'all';
  genderFilter: StaffGender | 'all';
  nowTick: number;
  canManageRbac: boolean;
  canRecordAttendance: boolean;
  attendanceStatsByStaff: Map<string, AttendanceStaffStats>;
  apiCall: ApiCallFn;
  onSetPerfTarget: (s: StaffMember) => void;
  onOpenEditModal: (s: StaffMember) => void;
  onSetCardTarget: (s: StaffMember) => void;
  onSetPinTarget: (s: StaffMember) => void;
  onRequestSwitchStaff: (s: StaffMember) => void;
  onAttendanceAction: (
    identifier: string,
    mode?: 'toggle' | 'in' | 'out',
    method?: 'qr_scan' | 'manual'
  ) => void;
}

export const StaffDirectoryTab: React.FC<StaffDirectoryTabProps> = ({
  state,
  filteredStaff,
  activeStaff,
  roleFilter,
  genderFilter,
  nowTick,
  canManageRbac,
  canRecordAttendance,
  attendanceStatsByStaff,
  apiCall,
  onSetPerfTarget,
  onOpenEditModal,
  onSetCardTarget,
  onSetPinTarget,
  onRequestSwitchStaff,
  onAttendanceAction,
}) => {
  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl p-5 overflow-x-auto space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-gray-900">
            Showing {filteredStaff.length}{' '}
            {roleFilter === 'all' ? 'Staff Members' : `${ROLE_LABELS[roleFilter]}s`}
            {genderFilter !== 'all'
              ? ` (${genderFilter === 'female' ? 'Female · خواتین' : 'Gents · مرد'})`
              : ''}
          </h3>
          <span className="text-xs text-gray-500">
            Active session:{' '}
            <strong className="text-gray-900">
              {activeStaff?.name} ({activeStaff?.role})
            </strong>
          </span>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2.5 pr-4">Photo &amp; Unique ID</th>
              <th className="py-2.5 px-3">Name, Father &amp; Address</th>
              <th className="py-2.5 px-3">Role &amp; Duty Schedule</th>
              <th className="py-2.5 px-3">Phone &amp; Emergency Contact</th>
              <th className="py-2.5 px-3">Today&apos;s Hazri / App Lock</th>
              <th className="py-2.5 pl-3 text-right">Actions &amp; ID Card</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredStaff.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-500">
                  Is filter ke mutabiq koi staff member nahi mila.
                </td>
              </tr>
            ) : (
              filteredStaff.map((st) => {
                const isCurrent = activeStaff?.id === st.id;
                const isFemale = st.gender === 'female';
                const att = attendanceStatsByStaff.get(st.id);
                const isCheckedIn = Boolean(att?.todayOpen);
                const isOnLeave = !isCheckedIn && att?.todayLatest?.status === 'leave';
                const perf = computeStaffPerformance(st, state, nowTick);
                const linkedDevice = (state.authorizedDevices || []).find(
                  (d) => d.staffId === st.id && d.status === 'approved'
                );

                return (
                  <tr
                    key={st.id}
                    onClick={() => onSetPerfTarget(st)}
                    className="hover:bg-[#8B1E3F]/[0.04] cursor-pointer align-top transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        {st.photoUrl ? (
                          <img
                            src={st.photoUrl}
                            alt={st.name}
                            className="w-11 h-11 rounded-xl object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border ${
                              isFemale
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-slate-100 text-slate-800 border-slate-200'
                            }`}
                          >
                            {getInitials(st.name)}
                          </div>
                        )}
                        <div>
                          <div className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-gray-900 text-white inline-block">
                            {st.employeeCode || st.id.toUpperCase()}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono border ${
                                perf.tier === 'best'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : perf.tier === 'good'
                                  ? 'bg-sky-50 text-sky-800 border-sky-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              Total {perf.totalPct}%
                            </span>
                            <span className="text-[10px] text-[#8B1E3F] font-semibold">
                              Click %
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-gray-900 text-[13px]">{st.name}</div>
                      <div className="text-[11px] text-gray-600">
                        {isFemale ? 'D/O' : 'S/O'}: {st.fatherName || '—'}
                      </div>
                      {st.address && (
                        <div className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1 max-w-[220px] truncate">
                          <MapPin className="w-3 h-3 shrink-0 text-gray-400" />
                          <span className="truncate">{st.address}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          disabled={!canManageRbac}
                          value={st.role}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            apiCall(
                              `/api/rbac/staff/${st.id}`,
                              'PATCH',
                              { role: e.target.value },
                              `Updated ${st.name}'s role.`
                            )
                          }
                          className="border border-gray-200 rounded-lg px-2 py-1 text-xs bg-white disabled:bg-gray-50 font-semibold"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]} ({ROLE_URDU[r]})
                            </option>
                          ))}
                        </select>
                        <span
                          className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            isFemale
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}
                        >
                          {isFemale ? 'Female' : 'Gents'}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-600 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-gray-400" />
                        <span>
                          {st.dutyInTime || '09:00'} – {st.dutyOutTime || '18:00'} · Off:{' '}
                          {st.weeklyOffDay || 'Sun'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8B1E3F] font-semibold">
                        Duty: {st.assignedDutyZone || 'Main Hall'}
                        {st.assignedTableFrom && st.assignedTableTo
                          ? ` (T${st.assignedTableFrom}–T${st.assignedTableTo})`
                          : ''}
                      </div>
                    </td>

                    <td className="py-3 px-3 space-y-1">
                      <div className="flex items-center gap-1.5 font-mono text-gray-900 font-semibold">
                        <Phone className="w-3 h-3 text-gray-400" />
                        <span>{st.phone || 'No mobile'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded px-2 py-0.5">
                        <PhoneCall className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[190px]">
                          Emergency: {st.emergencyPhone || 'Not added'}
                          {st.emergencyContactName ? ` (${st.emergencyContactName})` : ''}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 space-y-1.5">
                      {isCheckedIn ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Hazir · App Active</span>
                        </span>
                      ) : isOnLeave ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                          <CalendarOff className="w-3 h-3" />
                          <span>Chutti / Leave</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-700 border border-gray-200 font-semibold text-[11px]">
                          <Lock className="w-3 h-3" />
                          <span>Not In · App Locked</span>
                        </span>
                      )}
                      {canRecordAttendance && (
                        <div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAttendanceAction(
                                st.employeeCode || st.id,
                                isCheckedIn ? 'out' : 'in',
                                'manual'
                              );
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                              isCheckedIn
                                ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                            }`}
                          >
                            {isCheckedIn ? 'Mark Out (Chutti)' : 'Mark Hazri (In)'}
                          </button>
                        </div>
                      )}
                      {st.role !== 'owner' && (
                        <div>
                          {linkedDevice ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 text-sky-900 border border-sky-200 text-[10px] font-bold">
                              <Smartphone className="w-3 h-3" />
                              <span className="truncate max-w-[140px]">
                                Locked: {linkedDevice.deviceName}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                              <Smartphone className="w-3 h-3" />
                              <span>No Phone Connected</span>
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-3 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {canManageRbac && st.role !== 'owner' && (
                          <button
                            type="button"
                            onClick={() => onSetPerfTarget(st)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 ${
                              linkedDevice
                                ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                                : 'border-[#8B1E3F]/40 bg-[#8B1E3F] text-white hover:bg-[#731834]'
                            }`}
                          >
                            <Smartphone className="w-3 h-3" />
                            <span>{linkedDevice ? 'Phone Lock' : 'Connect Phone'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSetPerfTarget(st)}
                          className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          {perf.totalPct}% Data
                        </button>
                        {canManageRbac && (
                          <button
                            type="button"
                            onClick={() => onOpenEditModal(st)}
                            className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-800 hover:bg-gray-100 inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3 text-[#8B1E3F]" />
                            <span>Bio &amp; Duty</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSetCardTarget(st)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#8B1E3F]/30 bg-[#8B1E3F]/5 text-xs font-semibold text-[#8B1E3F] hover:bg-[#8B1E3F]/10 inline-flex items-center gap-1"
                        >
                          <CreditCard className="w-3 h-3" />
                          <span>ID Card</span>
                        </button>
                        {canManageRbac && (
                          <button
                            type="button"
                            onClick={() => onSetPinTarget(st)}
                            className="px-2 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>PIN</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRequestSwitchStaff(st)}
                          disabled={isCurrent}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                            isCurrent
                              ? 'bg-gray-100 text-gray-500 cursor-default'
                              : 'bg-gray-900 text-white hover:bg-gray-800'
                          }`}
                        >
                          {isCurrent ? 'Active' : 'Switch'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Chefs & Their Prepared Dishes Directory */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Chefs &amp; Their Prepared Dishes · تمام شیفس اور ان کی ڈشز کی لسٹ
            </h3>
            <p className="text-xs text-gray-500">
              Click any Chef to open their full performance percentages, dish ratings &amp; bio-data popup.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-[#8B1E3F] bg-[#8B1E3F]/5 border border-[#8B1E3F]/20 px-2.5 py-1 rounded-lg">
            {state.staff.filter((s) => s.role === 'chef').length} Chefs · {state.menu.length} Dishes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.staff
            .filter((s) => s.role === 'chef')
            .map((chef) => {
              const perf = computeStaffPerformance(chef, state, nowTick);
              const dishes = state.menu.filter((m) => m.chefId === chef.id);
              return (
                <div
                  key={chef.id}
                  onClick={() => onSetPerfTarget(chef)}
                  className="border border-gray-200 hover:border-[#8B1E3F]/50 rounded-xl p-4 space-y-3 cursor-pointer transition-colors bg-gray-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {chef.photoUrl ? (
                        <img
                          src={chef.photoUrl}
                          alt={chef.name}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(chef.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 text-xs truncate">
                          {chef.name}
                        </div>
                        <div className="text-[11px] font-mono text-gray-500 truncate">
                          {chef.employeeCode} · {chef.assignedDutyZone || 'Kitchen'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold font-mono text-[#8B1E3F]">
                        {perf.totalPct}%
                      </div>
                      <div className="text-[10px] text-amber-700 font-semibold">
                        {perf.avgStars}★ ({perf.reviewsCount})
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                      Dishes Prepared ({dishes.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {dishes.length === 0 ? (
                        <span className="text-[11px] text-gray-400">
                          Assign dishes from Menu Builder
                        </span>
                      ) : (
                        dishes.map((dish) => (
                          <span
                            key={dish.id}
                            className="px-2 py-0.5 rounded bg-white border border-gray-200 text-[11px] font-medium text-gray-800"
                          >
                            {dish.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Granular Role Permission Matrix */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 overflow-x-auto space-y-3">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Role Permission Matrix</h3>
          <p className="text-xs text-gray-500">
            Owner can customize granular module &amp; action permissions per role in real time.
          </p>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2.5 pr-4">Capability / Action</th>
              <th className="py-2.5 px-3">Module</th>
              {ROLES.map((r) => (
                <th key={r} className="py-2.5 px-3 text-center">
                  {ROLE_LABELS[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ALL_PERMISSIONS.map((perm) => (
              <tr key={perm.id} className="hover:bg-gray-50/70">
                <td className="py-2.5 pr-4 font-medium text-gray-900">{perm.label}</td>
                <td className="py-2.5 px-3 text-gray-500">{perm.group}</td>
                {ROLES.map((role) => {
                  const enabled = (state.rolePermissions[role] || []).includes(perm.id);
                  const lockedOwner = perm.id === 'rbac:manage';
                  return (
                    <td key={role} className="py-2.5 px-3 text-center">
                      <button
                        disabled={!canManageRbac || lockedOwner}
                        onClick={() =>
                          apiCall('/api/rbac/permissions', 'POST', {
                            role,
                            permission: perm.id,
                            enabled: !enabled,
                          })
                        }
                        aria-label={`${ROLE_LABELS[role]} ${perm.label}`}
                        className={`w-7 h-7 rounded-md inline-flex items-center justify-center border transition-colors disabled:opacity-50 ${
                          enabled
                            ? 'bg-[#8B1E3F] border-[#8B1E3F] text-white'
                            : 'bg-white border-gray-200 text-transparent hover:border-gray-300'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};
