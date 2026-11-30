import React from 'react';
import { Scissors, X } from 'lucide-react';
import { AttendanceRecord, SalaryTransaction, StaffMember } from '../../types/restaurant';
import { formatDurationMinutes, formatTimeShort } from './staffHelpers';

interface LeaveModalProps {
  leaveTarget: StaffMember;
  leaveDate: string;
  setLeaveDate: (d: string) => void;
  leaveReason: string;
  setLeaveReason: (r: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StaffLeaveModal: React.FC<LeaveModalProps> = ({
  leaveTarget,
  leaveDate,
  setLeaveDate,
  leaveReason,
  setLeaveReason,
  onClose,
  onSubmit,
}) => (
  <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
    <form
      onSubmit={onSubmit}
      className="bg-white w-full max-w-sm rounded-2xl border border-gray-200 p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-gray-900">
          Mark Leave (چھٹی) · {leaveTarget.name}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-3 text-xs">
        <div>
          <label className="font-semibold text-gray-700 block mb-1">Leave Date</label>
          <input
            type="date"
            required
            value={leaveDate}
            onChange={(e) => setLeaveDate(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="font-semibold text-gray-700 block mb-1">Reason · وجہ</label>
          <select
            value={leaveReason}
            onChange={(e) => setLeaveReason(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 bg-white"
          >
            <option value="Weekly Off">Weekly Off · ہفتہ وار چھٹی</option>
            <option value="Casual Leave">Casual Leave · ضروری کام</option>
            <option value="Medical / Sick Leave">Medical / Sick Leave · بیماری</option>
            <option value="Family Emergency">Family Emergency · گھریلو ایمرجنسی</option>
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500"
        >
          Confirm Chutti
        </button>
      </div>
    </form>
  </div>
);

interface AttendanceHistoryModalProps {
  historyTarget: StaffMember;
  attendanceRecords: AttendanceRecord[];
  nowTick: number;
  onClose: () => void;
}

export const StaffAttendanceHistoryModal: React.FC<AttendanceHistoryModalProps> = ({
  historyTarget,
  attendanceRecords,
  nowTick,
  onClose,
}) => (
  <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
    <div className="bg-white w-full max-w-2xl rounded-2xl border border-gray-200 p-6 space-y-4 max-h-[88vh] flex flex-col">
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">
            Attendance &amp; Leave History · {historyTarget.name} (
            {historyTarget.employeeCode || historyTarget.id})
          </h3>
          <p className="text-xs text-gray-500">
            Schedule: In {historyTarget.dutyInTime || '09:00'} – Out{' '}
            {historyTarget.dutyOutTime || '18:00'} · Weekly Off:{' '}
            {historyTarget.weeklyOffDay || 'Sunday'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto flex-1">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 px-3">Status</th>
              <th className="py-2 px-3">In Time</th>
              <th className="py-2 px-3">Out / Chutti</th>
              <th className="py-2 px-3 text-right">Duration</th>
              <th className="py-2 pl-3">Method / Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {attendanceRecords
              .filter((r) => r.staffId === historyTarget.id)
              .map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3 font-mono font-semibold text-gray-800">{r.date}</td>
                  <td className="py-2 px-3">
                    {r.status === 'leave' ? (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                        Leave · چھٹی
                      </span>
                    ) : r.status === 'late' ? (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
                        Late In
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        Present
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 font-mono">{formatTimeShort(r.checkInAt)}</td>
                  <td className="py-2 px-3 font-mono">
                    {r.checkInAt && !r.checkOutAt ? 'Active Now' : formatTimeShort(r.checkOutAt)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-bold">
                    {r.status === 'leave'
                      ? '—'
                      : r.checkInAt && !r.checkOutAt
                      ? formatDurationMinutes(Math.round((nowTick - r.checkInAt) / 60000))
                      : formatDurationMinutes(r.workedMinutes)}
                  </td>
                  <td className="py-2 pl-3 text-gray-600">
                    {r.status === 'leave'
                      ? r.leaveReason || 'Leave'
                      : r.method === 'qr_scan'
                      ? 'Card QR Scan'
                      : 'Manual'}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

interface SetPinModalProps {
  pinTarget: StaffMember;
  pinValue: string;
  setPinValue: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StaffSetPinModal: React.FC<SetPinModalProps> = ({
  pinTarget,
  pinValue,
  setPinValue,
  onClose,
  onSubmit,
}) => (
  <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
    <form
      onSubmit={onSubmit}
      className="bg-white w-full max-w-sm rounded-2xl border border-gray-200 p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-gray-900">Set PIN · {pinTarget.name}</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="text-xs text-gray-500">
        PINs are hashed on the server using scrypt. Leave blank to remove PIN.
      </p>
      <input
        type="password"
        value={pinValue}
        onChange={(e) => setPinValue(e.target.value)}
        placeholder="Enter new 4–6 digit PIN"
        className="w-full text-sm font-mono border border-gray-200 rounded-lg px-3 py-2"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold"
        >
          Save PIN
        </button>
      </div>
    </form>
  </div>
);

interface SalaryTxModalProps {
  txModal: {
    staff: StaffMember;
    type: SalaryTransaction['type'];
    amount: string;
    note: string;
  };
  setTxModal: React.Dispatch<
    React.SetStateAction<{
      staff: StaffMember;
      type: SalaryTransaction['type'];
      amount: string;
      note: string;
    } | null>
  >;
  currency: string;
  onSubmit: (e: React.FormEvent) => void;
}

export const StaffSalaryTxModal: React.FC<SalaryTxModalProps> = ({
  txModal,
  setTxModal,
  currency,
  onSubmit,
}) => (
  <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
    <form
      onSubmit={onSubmit}
      className="bg-white w-full max-w-md rounded-2xl border border-gray-200 p-6 space-y-4 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Scissors className="w-4 h-4 text-[#8B1E3F]" />
            <span>Manage Payroll · {txModal.staff.name}</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Advance, Katoti, Reward, ya Base Salary update karein.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTxModal(null)}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-3 text-xs">
        <div>
          <label className="font-semibold text-gray-700 block mb-1">Action Type</label>
          <select
            value={txModal.type}
            onChange={(e) =>
              setTxModal((p) =>
                p ? { ...p, type: e.target.value as SalaryTransaction['type'] } : p
              )
            }
            className="w-full border border-gray-200 rounded-lg px-3 py-2 bg-white font-semibold"
          >
            <option value="advance">Issue Advance (+Advance Taken)</option>
            <option value="advance_repay">Return / Repay Advance (-Advance)</option>
            <option value="deduction">Add Katoti / Fine (+Deduction)</option>
            <option value="reward">Give Cash Reward / Bonus</option>
            <option value="salary_update">Set Monthly Base Salary</option>
          </select>
        </div>

        <div>
          <label className="font-semibold text-gray-700 block mb-1">
            Amount ({currency})
          </label>
          <input
            type="number"
            min={0}
            required
            value={txModal.amount}
            onChange={(e) =>
              setTxModal((p) => (p ? { ...p, amount: e.target.value } : p))
            }
            className="w-full border border-gray-200 rounded-lg px-3 py-2 font-mono text-sm font-bold"
          />
        </div>

        <div>
          <label className="font-semibold text-gray-700 block mb-1">Note / Reason</label>
          <input
            value={txModal.note}
            onChange={(e) =>
              setTxModal((p) => (p ? { ...p, note: e.target.value } : p))
            }
            placeholder="e.g. Eid advance, uniform cut, best service bonus"
            className="w-full border border-gray-200 rounded-lg px-3 py-2"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
        <button
          type="button"
          onClick={() => setTxModal(null)}
          className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-semibold"
        >
          Save Transaction
        </button>
      </div>
    </form>
  </div>
);
