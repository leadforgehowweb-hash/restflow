import React from 'react';
import { Lock } from 'lucide-react';
import { AttendanceRecord, StaffMember } from '../../types/restaurant';
import { QrCodeSvg } from '../QrCodeSvg';

interface WaiterLockScreenProps {
  selectedWaiter: StaffMember | undefined;
  latestAttendanceToday: AttendanceRecord | null;
  waiterAppUrl: string;
}

export const WaiterLockScreen: React.FC<WaiterLockScreenProps> = ({
  selectedWaiter,
  latestAttendanceToday,
  waiterAppUrl,
}) => {
  return (
    <div className="bg-white border-2 border-amber-300 rounded-2xl p-6 sm:p-8 space-y-5 text-center max-w-2xl mx-auto shadow-xs">
      <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center border border-amber-300">
        <Lock className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <div className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
          {latestAttendanceToday?.status === 'leave'
            ? 'ON LEAVE TODAY · آج آپ کی چھٹی درج ہے'
            : latestAttendanceToday?.checkOutAt
            ? 'SHIFT COMPLETED (OUT) · آپ کی چھٹی لگ چکی ہے'
            : 'HAZRI REQUIRED · پہلے مین سسٹم پر حاضری لگوائیں'}
        </div>
        <h3 className="text-lg font-extrabold text-gray-900">
          {selectedWaiter?.name} — Waiter Mobile App is Currently Locked
        </h3>
        <p className="text-xs text-gray-600 max-w-lg mx-auto leading-relaxed">
          Aap ki mobile app aur live table alerts tab hi active honge jab aap{' '}
          <strong>Main System (Staff &amp; Roles → Hazri Terminal)</strong> par apna ID Card QR
          scan karwa kar Check-In (Hazri) lagwayein ge. Hazri lagte hi aap ki aaj ki duty aur
          assigned tables khud-ba-khud app mein on ho jayein gi.
        </p>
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
            Show this QR at Main System Desk for Hazri
          </div>
          <div className="text-[10px] font-mono text-gray-500">
            ID: {selectedWaiter?.employeeCode || selectedWaiter?.id}
          </div>
        </div>
      </div>
    </div>
  );
};
