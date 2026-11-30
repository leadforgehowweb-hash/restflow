import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarOff,
  Camera,
  History,
  LogIn,
  LogOut,
  QrCode,
  ScanLine,
  X,
} from 'lucide-react';
import {
  PublicRestaurantState,
  ROLE_LABELS,
  StaffMember,
} from '../../types/restaurant';
import { computeStaffPerformance } from '../../utils/staffPerformance';
import {
  AttendanceStaffStats,
  formatDurationMinutes,
  formatTimeShort,
  getInitials,
} from './staffHelpers';

interface LastScanResult {
  action: 'in' | 'out';
  staffName: string;
  code: string;
  assignedTablesCount: number;
  timeLabel: string;
}

interface AttendanceTerminalTabProps {
  state: PublicRestaurantState;
  filteredStaff: StaffMember[];
  nowTick: number;
  todayKey: string;
  canRecordAttendance: boolean;
  attendanceStatsByStaff: Map<string, AttendanceStaffStats>;
  todaySummary: {
    presentNow: number;
    checkedOut: number;
    onLeave: number;
    absentNotIn: number;
  };
  lastScanResult: LastScanResult | null;
  onDismissScanResult: () => void;
  onAttendanceAction: (
    identifier: string,
    mode?: 'toggle' | 'in' | 'out',
    method?: 'qr_scan' | 'manual'
  ) => Promise<void> | void;
  onOpenLeaveModal: (s: StaffMember) => void;
  onOpenHistoryModal: (s: StaffMember) => void;
  onSetPerfTarget: (s: StaffMember) => void;
}

export const AttendanceTerminalTab: React.FC<AttendanceTerminalTabProps> = ({
  state,
  filteredStaff,
  nowTick,
  todayKey,
  canRecordAttendance,
  attendanceStatsByStaff,
  todaySummary,
  lastScanResult,
  onDismissScanResult,
  onAttendanceAction,
  onOpenLeaveModal,
  onOpenHistoryModal,
  onSetPerfTarget,
}) => {
  const [scanInput, setScanInput] = useState('');
  const [scanCameraOpen, setScanCameraOpen] = useState(false);
  const [scanCameraError, setScanCameraError] = useState<string | null>(null);
  const scanVideoRef = useRef<HTMLVideoElement | null>(null);
  const scanStreamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);

  const stopScanCamera = () => {
    if (scanRafRef.current) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (scanStreamRef.current) {
      scanStreamRef.current.getTracks().forEach((t) => t.stop());
      scanStreamRef.current = null;
    }
    setScanCameraOpen(false);
  };

  useEffect(() => {
    return () => stopScanCamera();
  }, []);

  const startAttendanceQrScanner = async () => {
    setScanCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setScanCameraError('Camera available nahi hai — neeche ID Code type kar ke Scan karein.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      scanStreamRef.current = stream;
      setScanCameraOpen(true);

      setTimeout(() => {
        if (scanVideoRef.current) {
          scanVideoRef.current.srcObject = stream;
          scanVideoRef.current.play().catch(() => undefined);
        }

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => {
              detect: (src: HTMLVideoElement) => Promise<{ rawValue?: string }[]>;
            };
          }
        ).BarcodeDetector;

        if (BarcodeDetectorCtor && scanVideoRef.current) {
          const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
          const scanLoop = async () => {
            if (!scanVideoRef.current || !scanStreamRef.current) return;
            try {
              if (scanVideoRef.current.readyState >= 2) {
                const codes = await detector.detect(scanVideoRef.current);
                if (codes.length > 0 && codes[0].rawValue) {
                  const val = codes[0].rawValue;
                  stopScanCamera();
                  await onAttendanceAction(val, 'toggle', 'qr_scan');
                  return;
                }
              }
            } catch {
              // ignore per-frame decode error
            }
            scanRafRef.current = requestAnimationFrame(scanLoop);
          };
          scanRafRef.current = requestAnimationFrame(scanLoop);
        } else {
          setScanCameraError(
            'Camera active hai (Browser BarcodeDetector support nahi karta). Manual ID code enter karein.'
          );
        }
      }, 100);
    } catch {
      setScanCameraError(
        'Camera access nahi mila — ID Code (e.g. SG-WTR-101) enter kar ke Scan dabayein.'
      );
      stopScanCamera();
    }
  };

  return (
    <div className="space-y-5">
      {/* Card QR Scan Terminal + Today KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#8B1E3F]" />
                <span>Card Scan Check-In / Out Terminal (کارڈ اسکین حاضری / چھٹی)</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Waiter apna ID Card scan kare to automatic IN (Hazri + Mobile App ON + Aaj ki Tables Duty) ya OUT (Chutti + App Lock) lag jati hai.
              </p>
            </div>

            <button
              type="button"
              disabled={!canRecordAttendance}
              onClick={scanCameraOpen ? stopScanCamera : startAttendanceQrScanner}
              className="px-3.5 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#731834] disabled:opacity-40"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{scanCameraOpen ? 'Stop Camera' : 'Camera Card Scan'}</span>
            </button>
          </div>

          {scanCameraOpen && (
            <div className="bg-black rounded-xl p-3 space-y-2">
              <video
                ref={scanVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-56 rounded-lg object-cover mx-auto"
              />
              <div className="text-center text-[11px] text-gray-300">
                Point Staff ID Card QR code toward camera...
              </div>
            </div>
          )}

          {scanCameraError && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {scanCameraError}
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onAttendanceAction(scanInput, 'toggle', 'qr_scan');
              setScanInput('');
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan QR URL or enter Staff ID Code (e.g. SG-WTR-102)..."
              className="flex-1 min-w-[210px] border border-gray-200 rounded-lg px-3 py-2 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={!canRecordAttendance || !scanInput.trim()}
              className="px-4 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>Scan Card (IN / OUT)</span>
            </button>
          </form>

          {lastScanResult && (
            <div
              className={`rounded-xl border p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                lastScanResult.action === 'in'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <div>
                <div className="font-bold text-sm">
                  {lastScanResult.action === 'in'
                    ? `HAZRI LAG GAYI (CHECKED IN) · ${lastScanResult.staffName} (${lastScanResult.code})`
                    : `CHUTTI / CHECKED OUT · ${lastScanResult.staffName} (${lastScanResult.code})`}
                </div>
                <div className="mt-0.5">
                  {lastScanResult.action === 'in'
                    ? `Time: ${lastScanResult.timeLabel} · Mobile App ACTIVE${
                        lastScanResult.assignedTablesCount > 0
                          ? ` · ${lastScanResult.assignedTablesCount} assigned tables activated`
                          : ''
                      }`
                    : `Out Time: ${lastScanResult.timeLabel} · Waiter Mobile App is now LOCKED`}
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissScanResult}
                className="p-1 rounded hover:bg-black/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!canRecordAttendance && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              Current role cannot mark Main System Hazri. Switch to Owner or Manager to scan/mark attendance.
            </div>
          )}
        </div>

        {/* Today's Live Attendance Summary */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col justify-between">
            <div className="text-xs font-semibold text-emerald-800">Present Today · آج حاضر</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-emerald-900 mt-1">
              {todaySummary.presentNow}
            </div>
            <div className="text-[11px] text-emerald-700 mt-1">Mobile App Active &amp; On Duty</div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between">
            <div className="text-xs font-semibold text-gray-600">Not In Yet · غیر حاضر</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-gray-900 mt-1">
              {todaySummary.absentNotIn}
            </div>
            <div className="text-[11px] text-gray-500 mt-1">Waiter App Locked Until Scan</div>
          </div>

          <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex flex-col justify-between">
            <div className="text-xs font-semibold text-sky-900">Checked Out · چھٹی وقت</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-sky-950 mt-1">
              {todaySummary.checkedOut}
            </div>
            <div className="text-[11px] text-sky-800 mt-1">Shift Completed Today</div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col justify-between">
            <div className="text-xs font-semibold text-amber-900">On Leave · آج چھٹی پر</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-amber-950 mt-1">
              {todaySummary.onLeave}
            </div>
            <div className="text-[11px] text-amber-800 mt-1">Scheduled / Casual Chutti</div>
          </div>
        </div>
      </div>

      {/* Weekly / Monthly / Yearly Duty Hours + Manual Attendance Table */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 overflow-x-auto space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Staff Attendance, Duty Timings &amp; Time Totals (حاضری، چھٹیاں، ہفتہ وار / ماہانہ / سالانہ ٹائم)
            </h3>
            <p className="text-xs text-gray-500">
              Manual Hazri, Chutti (Out), Leave entry, aur har staff ka Weekly, Monthly, aur Yearly total duty time.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md">
            Date: {todayKey}
          </span>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2.5 pr-3">Staff &amp; Card ID</th>
              <th className="py-2.5 px-3">Duty Time &amp; Today&apos;s Tables</th>
              <th className="py-2.5 px-3">Today In / Out</th>
              <th className="py-2.5 px-3 text-right">Weekly Time</th>
              <th className="py-2.5 px-3 text-right">Monthly Time</th>
              <th className="py-2.5 px-3 text-right">Yearly Time</th>
              <th className="py-2.5 px-3 text-center">Leaves · چھٹیاں</th>
              <th className="py-2.5 pl-3 text-right">Manual / Card Scan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredStaff.map((st) => {
              const stats = attendanceStatsByStaff.get(st.id);
              const openRec = stats?.todayOpen;
              const latestRec = stats?.todayLatest;
              const isIn = Boolean(openRec);
              const isLeave = !isIn && latestRec?.status === 'leave';
              const perf = computeStaffPerformance(st, state, nowTick);

              return (
                <tr
                  key={st.id}
                  onClick={() => onSetPerfTarget(st)}
                  title="Click for full worker bio-data, individual percentages & total %"
                  className="hover:bg-[#8B1E3F]/[0.04] cursor-pointer align-middle transition-colors"
                >
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      {st.photoUrl ? (
                        <img
                          src={st.photoUrl}
                          alt={st.name}
                          className="w-9 h-9 rounded-lg object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold flex items-center justify-center text-xs">
                          {getInitials(st.name)}
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-gray-900 flex items-center gap-1.5">
                          <span>{st.name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold font-mono border ${
                              perf.tier === 'best'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : perf.tier === 'good'
                                ? 'bg-sky-50 text-sky-800 border-sky-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {perf.totalPct}%
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-gray-500">
                          {st.employeeCode || st.id} · {ROLE_LABELS[st.role]} ·{' '}
                          <span className="text-[#8B1E3F] font-sans font-semibold">
                            Click for % &amp; Data
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <div className="font-semibold text-gray-800">
                      In {st.dutyInTime || '09:00'} – Out {st.dutyOutTime || '18:00'}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      Off: {st.weeklyOffDay || 'Sunday'} ·{' '}
                      <span className="text-[#8B1E3F] font-semibold">
                        {st.assignedDutyZone || 'Main Hall'}
                        {st.assignedTableFrom && st.assignedTableTo
                          ? ` (T${st.assignedTableFrom}–T${st.assignedTableTo})`
                          : ''}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    {isIn && openRec ? (
                      <div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                          IN {formatTimeShort(openRec.checkInAt)}
                        </span>
                        <div className="text-[11px] text-emerald-700 font-mono mt-0.5">
                          Live:{' '}
                          {formatDurationMinutes(
                            Math.round((nowTick - (openRec.checkInAt || nowTick)) / 60000)
                          )}
                        </div>
                      </div>
                    ) : isLeave ? (
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                          Leave · چھٹی
                        </span>
                        <div className="text-[11px] text-gray-500 mt-0.5 truncate max-w-[140px]">
                          {latestRec?.leaveReason || 'Leave'}
                        </div>
                      </div>
                    ) : latestRec?.checkOutAt ? (
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded bg-sky-50 text-sky-900 border border-sky-200 font-bold text-[11px]">
                          OUT {formatTimeShort(latestRec.checkOutAt)}
                        </span>
                        <div className="text-[11px] text-gray-600 font-mono mt-0.5">
                          In {formatTimeShort(latestRec.checkInAt)} ·{' '}
                          {formatDurationMinutes(latestRec.workedMinutes)}
                        </div>
                      </div>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[11px] font-semibold">
                        Not Checked In
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 tabular-nums">
                    {formatDurationMinutes(stats?.weeklyMinutes || 0)}
                  </td>

                  <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 tabular-nums">
                    {formatDurationMinutes(stats?.monthlyMinutes || 0)}
                    <div className="text-[10px] font-normal text-gray-500">
                      {stats?.presentDaysMonth || 0} days
                    </div>
                  </td>

                  <td className="py-3 px-3 text-right font-mono font-bold text-[#8B1E3F] tabular-nums">
                    {formatDurationMinutes(stats?.yearlyMinutes || 0)}
                  </td>

                  <td className="py-3 px-3 text-center">
                    <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-bold font-mono text-[11px]">
                      {stats?.leaveCountYear || 0} Chuttian
                    </span>
                  </td>

                  <td className="py-3 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={!canRecordAttendance}
                        onClick={() =>
                          onAttendanceAction(
                            st.employeeCode || st.id,
                            isIn ? 'out' : 'in',
                            'manual'
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 ${
                          isIn
                            ? 'bg-amber-600 text-white hover:bg-amber-500'
                            : 'bg-emerald-600 text-white hover:bg-emerald-500'
                        }`}
                      >
                        {isIn ? (
                          <>
                            <LogOut className="w-3 h-3" />
                            <span>Out (Chutti)</span>
                          </>
                        ) : (
                          <>
                            <LogIn className="w-3 h-3" />
                            <span>Hazri (In)</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={!canRecordAttendance}
                        onClick={() => onOpenLeaveModal(st)}
                        className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 disabled:opacity-40 inline-flex items-center gap-1"
                      >
                        <CalendarOff className="w-3 h-3" />
                        <span>Leave</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenHistoryModal(st)}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 inline-flex items-center gap-1"
                      >
                        <History className="w-3 h-3" />
                        <span>Log</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
