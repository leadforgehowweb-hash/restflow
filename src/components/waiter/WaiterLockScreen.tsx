import React from 'react';
import { CheckCircle2, Clock, Lock, ShieldCheck } from 'lucide-react';
import { AttendanceRecord, StaffMember } from '../../types/restaurant';
import { QrCodeSvg } from '../QrCodeSvg';

interface WaiterLockScreenProps {
  selectedWaiter: StaffMember | undefined;
  latestAttendanceToday: AttendanceRecord | null;
  waiterAppUrl: string;
  isOwnerPreview?: boolean;
  isHardwareBound?: boolean;
  busyHazri?: boolean;
  onSelfHazriIn: () => void;
}

export const WaiterLockScreen: React.FC<WaiterLockScreenProps> = ({
  selectedWaiter,
  latestAttendanceToday,
  waiterAppUrl,
  isOwnerPreview = false,
  isHardwareBound = false,
  busyHazri = false,
  onSelfHazriIn,
}) => {
  const isCompletedToday = Boolean(latestAttendanceToday?.checkOutAt);
  const isOnLeaveToday = latestAttendanceToday?.status === 'leave';

  return (
    <div className="bg-white border-2 border-amber-300 rounded-2xl p-6 sm:p-8 space-y-5 text-center max-w-2xl mx-auto shadow-xs">
      <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center border border-amber-300">
        <Lock className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="inline-block px-3 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">
            {isOnLeaveToday
              ? 'ON LEAVE TODAY · آج آپ کی چھٹی درج ہے'
              : isCompletedToday
              ? 'SHIFT COMPLETED (OUT) · آپ کی چھٹی لگ چکی ہے'
              : 'DAILY HAZRI REQUIRED · آج کی حاضری لگائیں'}
          </div>
          {isHardwareBound && (
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-extrabold border border-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Hardware Verified · آپ کا رجسٹرڈ موبائل</span>
            </div>
          )}
        </div>

        <h3 className="text-lg font-extrabold text-gray-900">
          {selectedWaiter?.name} — Duty Starts After Daily Hazri (IN)
        </h3>
        <p className="text-xs text-gray-600 max-w-lg mx-auto leading-relaxed">
          {isCompletedToday
            ? 'Aap ki aaj ki Chutti (Duty OUT) record ho chuki hai. Dobara shift shuru karne ke liye neeche button dabayein.'
            : 'Yeh mobile aap ke hardware ke sath lock hai. Rozana sirf neeche 1-Tap Hazri button dabayein — aap ki attendance, duty schedule aur assigned tables khud active ho jayein gi.'}
        </p>
      </div>

      {/* Primary 1-Tap Self Hazri IN Action */}
      <div className="max-w-md mx-auto space-y-2">
        <button
          type="button"
          disabled={busyHazri || !selectedWaiter}
          onClick={onSelfHazriIn}
          className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold shadow-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>
            {busyHazri
              ? 'Marking Hazri...'
              : isCompletedToday
              ? 'Start Duty Again (Hazri IN) · دوبارہ حاضری لگائیں'
              : 'Mark My Daily Hazri (Duty IN) · آج کی حاضری لگائیں'}
          </span>
        </button>

        {isCompletedToday && latestAttendanceToday && (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-gray-600 bg-gray-100 px-3 py-1 rounded-lg">
            <Clock className="w-3.5 h-3.5" />
            <span>
              In:{' '}
              {latestAttendanceToday.checkInAt
                ? new Date(latestAttendanceToday.checkInAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '—'}{' '}
              · Out:{' '}
              {latestAttendanceToday.checkOutAt
                ? new Date(latestAttendanceToday.checkOutAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '—'}{' '}
              ({latestAttendanceToday.workedMinutes} mins)
            </span>
          </div>
        )}

        {isOwnerPreview && (
          <div className="text-[11px] text-[#8B1E3F] font-semibold">
            Owner Preview Mode: Testing self-hazri for {selectedWaiter?.name}
          </div>
        )}
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left items-center">
        <div className="space-y-1.5 text-xs">
          <div className="font-bold text-gray-900 text-sm">
            Today&apos;s Scheduled Duty · آج کی ڈیوٹی
          </div>
          <div className="text-gray-700">
            Unique ID:{' '}
            <strong className="font-mono text-gray-900">
              {selectedWaiter?.employeeCode || selectedWaiter?.id}
            </strong>
          </div>
          <div className="text-gray-700">
            Duty Time:{' '}
            <strong className="font-mono">
              In {selectedWaiter?.dutyInTime || '09:00'} – Out (Chutti){' '}
              {selectedWaiter?.dutyOutTime || '18:00'}
            </strong>
          </div>
          <div className="text-gray-700">
            Assigned Section / Tables:{' '}
            <strong className="text-[#8B1E3F]">
              {selectedWaiter?.assignedDutyZone || 'Main Hall'}
              {selectedWaiter?.assignedTableFrom && selectedWaiter?.assignedTableTo
                ? ` (T${selectedWaiter.assignedTableFrom}–T${selectedWaiter.assignedTableTo})`
                : ''}
            </strong>
          </div>
          {selectedWaiter?.assignedDutyNote && (
            <div className="text-gray-600">
              Responsibility: <strong>{selectedWaiter.assignedDutyNote}</strong>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center justify-center bg-white border border-gray-200 rounded-xl p-3">
          <QrCodeSvg value={waiterAppUrl} size={108} />
          <div className="text-[11px] font-bold text-gray-700 mt-2">
            Staff Card QR ({selectedWaiter?.employeeCode || selectedWaiter?.id})
          </div>
          <div className="text-[10px] font-mono text-gray-500">
            Also valid at Main System Desk
          </div>
        </div>
      </div>
    </div>
  );
};
