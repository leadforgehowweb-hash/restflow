import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lock, LogOut, QrCode, ShieldCheck, Star, Upload } from 'lucide-react';
import { ApiCallFn } from '../types/api';
import {
  AuthorizedDevice,
  Permission,
  PublicRestaurantState,
  StaffMember,
} from '../types/restaurant';
import { QrCodeSvg } from './QrCodeSvg';
import { WaiterAlertsPanel } from './waiter/WaiterAlertsPanel';
import { parseScannedTableId } from './waiter/waiterHelpers';
import { WaiterLockScreen } from './waiter/WaiterLockScreen';
import { WaiterScannerPanel } from './waiter/WaiterScannerPanel';

interface WaiterMobileViewProps {
  state: PublicRestaurantState;
  activeStaff: StaffMember | null;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  initialWaiterId?: string;
  lockedToStaffId?: string;
  boundDevice?: AuthorizedDevice | null;
}

export const WaiterMobileView: React.FC<WaiterMobileViewProps> = ({
  state,
  activeStaff,
  hasPermission,
  apiCall,
  initialWaiterId,
  lockedToStaffId,
  boundDevice = null,
}) => {
  const waiters = useMemo(
    () =>
      state.staff.filter(
        (s) => s.role === 'waiter' || s.role === 'manager' || s.role === 'owner'
      ),
    [state.staff]
  );

  const defaultWaiterId = useMemo(() => {
    if (lockedToStaffId) return lockedToStaffId;
    if (initialWaiterId && waiters.some((w) => w.id === initialWaiterId)) {
      return initialWaiterId;
    }
    if (activeStaff && activeStaff.role === 'waiter') return activeStaff.id;
    const firstWaiter = waiters.find((w) => w.role === 'waiter');
    return firstWaiter?.id || waiters[0]?.id || '';
  }, [lockedToStaffId, initialWaiterId, activeStaff, waiters]);

  const [selectedWaiterId, setSelectedWaiterId] = useState<string>(defaultWaiterId);
  const [scanInput, setScanInput] = useState('');
  const [claimFrom, setClaimFrom] = useState(1);
  const [claimTo, setClaimTo] = useState(10);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const [showWaiterQr, setShowWaiterQr] = useState(false);
  const [busyAttendance, setBusyAttendance] = useState(false);
  const [confirmChuttiOut, setConfirmChuttiOut] = useState(false);
  const [lastAcceptedDispatch, setLastAcceptedDispatch] = useState<{
    tableId: string;
    tableLabel: string;
    waiterName: string;
    employeeCode: string;
    acceptedAt: number;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (lockedToStaffId) {
      setSelectedWaiterId(lockedToStaffId);
    } else if (!selectedWaiterId && defaultWaiterId) {
      setSelectedWaiterId(defaultWaiterId);
    }
  }, [lockedToStaffId, defaultWaiterId, selectedWaiterId]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const selectedWaiter = useMemo(
    () => state.staff.find((s) => s.id === selectedWaiterId) || waiters[0],
    [state.staff, selectedWaiterId, waiters]
  );

  const canManageFloor = hasPermission('floor:manage');

  const todayKey = useMemo(() => {
    const d = new Date(nowTick);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }, [nowTick]);

  const activeAttendanceToday = useMemo(() => {
    if (!selectedWaiter) return null;
    return (
      (state.attendanceRecords || []).find(
        (r) =>
          r.staffId === selectedWaiter.id &&
          r.date === todayKey &&
          r.checkInAt !== null &&
          r.checkOutAt === null
      ) || null
    );
  }, [state.attendanceRecords, selectedWaiter, todayKey]);

  const latestAttendanceToday = useMemo(() => {
    if (!selectedWaiter) return null;
    return (
      (state.attendanceRecords || []).find(
        (r) => r.staffId === selectedWaiter.id && r.date === todayKey
      ) || null
    );
  }, [state.attendanceRecords, selectedWaiter, todayKey]);

  const isDutyActive = Boolean(activeAttendanceToday && selectedWaiter?.shiftStatus === 'on_duty');

  const isOwnerSession = Boolean(activeStaff && activeStaff.id === 'st-owner' && activeStaff.role === 'owner');
  const isHardwareLockedSession = Boolean(boundDevice || lockedToStaffId);

  const handleSelfAttendance = async (action: 'in' | 'out') => {
    if (!selectedWaiter) return;
    setBusyAttendance(true);
    await apiCall(
      '/api/staff/self-attendance',
      'POST',
      {
        action,
        staffId: isOwnerSession ? selectedWaiter.id : undefined,
      },
      action === 'in'
        ? `${selectedWaiter.name} — Hazri (Duty IN) lag gayi aur tables active ho gayein!`
        : `${selectedWaiter.name} — Chutti (Duty OUT) record ho gayi!`
    );
    setBusyAttendance(false);
    setConfirmChuttiOut(false);
  };

  useEffect(() => {
    if (!confirmChuttiOut) return;
    const t = window.setTimeout(() => setConfirmChuttiOut(false), 6000);
    return () => window.clearTimeout(t);
  }, [confirmChuttiOut]);

  const handleWaiterSelfPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedWaiter) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, 400, 400);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        await apiCall(
          '/api/staff/self-photo',
          'POST',
          { waiterId: selectedWaiter.id, photoUrl: dataUrl },
          `Profile photo updated for ${selectedWaiter.name}.`
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClaimTableId = async (tableIdRaw: string) => {
    if (!isDutyActive) return;
    const parsed = parseScannedTableId(tableIdRaw);
    if (!parsed) return;
    const exists = state.tables.find((t) => t.id === parsed);
    if (!exists) return;

    const res = await apiCall(
      '/api/waiter/scan-table',
      'POST',
      { waiterId: selectedWaiter?.id, tableId: parsed },
      `${exists.label} scanned & linked to ${selectedWaiter?.name || 'Waiter'}.`
    );
    if (res.ok) {
      setScanInput('');
    }
  };

  const handleClaimRange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDutyActive) return;
    const start = Math.min(claimFrom, claimTo);
    const end = Math.max(claimFrom, claimTo);
    const matchingIds = state.tables
      .filter((t) => t.number >= start && t.number <= end)
      .map((t) => t.id);
    if (matchingIds.length === 0) return;

    await apiCall(
      '/api/waiter/scan-table',
      'POST',
      { waiterId: selectedWaiter?.id, tableIds: matchingIds },
      `${matchingIds.length} tables (T${start}–T${end}) assigned to ${selectedWaiter?.name}.`
    );
  };

  const startCameraScan = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera unavailable here. Enter table number below (e.g. T7 or 7).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const BarcodeDet = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (img: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
          };
        }
      ).BarcodeDetector;

      if (BarcodeDet) {
        const detector = new BarcodeDet({ formats: ['qr_code'] });
        const tick = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const detectedId = parseScannedTableId(codes[0].rawValue);
              if (detectedId) {
                stopCamera();
                await handleClaimTableId(detectedId);
                return;
              }
            }
          } catch {
            // keep scanning
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }
    } catch {
      setCameraError('Camera permission blocked. Enter table number manually below (e.g. 7).');
      stopCamera();
    }
  };

  const myTables = useMemo(
    () =>
      state.tables
        .filter((t) => t.assignedWaiterId === selectedWaiter?.id)
        .sort((a, b) => a.number - b.number),
    [state.tables, selectedWaiter?.id]
  );

  const allBroadcastAlerts = useMemo(
    () =>
      state.tables
        .filter((t) => t.waiterCall.active)
        .sort((a, b) => {
          const aDenied = a.waiterCall.guestConfirmed === 'no' ? 0 : 1;
          const bDenied = b.waiterCall.guestConfirmed === 'no' ? 0 : 1;
          if (aDenied !== bDenied) return aDenied - bDenied;
          const aMine = a.assignedWaiterId === selectedWaiter?.id ? 0 : 1;
          const bMine = b.assignedWaiterId === selectedWaiter?.id ? 0 : 1;
          if (aMine !== bMine) return aMine - bMine;
          return (a.waiterCall.requestedAt || 0) - (b.waiterCall.requestedAt || 0);
        }),
    [state.tables, selectedWaiter?.id]
  );

  const awaitingGuestConfirm = useMemo(
    () =>
      state.tables.filter(
        (t) =>
          !t.waiterCall.active &&
          t.waiterCall.arrived &&
          t.waiterCall.guestConfirmed === null &&
          t.waiterCall.arrivedByStaffId === selectedWaiter?.id
      ),
    [state.tables, selectedWaiter?.id]
  );

  const myPendingOrders = useMemo(() => {
    const myTableSet = new Set(myTables.map((t) => t.id));
    return state.orders.filter(
      (o) =>
        o.status === 'pending_staff' &&
        (myTableSet.has(o.tableId) ||
          !state.tables.find((t) => t.id === o.tableId)?.assignedWaiterId)
    );
  }, [state.orders, myTables, state.tables]);

  const tablesById = useMemo(() => {
    const map: Record<string, (typeof state.tables)[number]> = {};
    for (const t of state.tables) map[t.id] = t;
    return map;
  }, [state.tables]);

  const staffById = useMemo(() => {
    const map: Record<string, StaffMember> = {};
    for (const s of state.staff) map[s.id] = s;
    return map;
  }, [state.staff]);

  const readyForPickupOrders = useMemo(() => {
    return state.orders
      .filter((o) => {
        if (
          o.orderType === 'takeaway' ||
          o.orderType === 'delivery' ||
          o.tableId === 'TAKEAWAY' ||
          o.tableId === 'DELIVERY'
        ) {
          return false;
        }
        return (
          o.status === 'ready' ||
          (o.status === 'in_kitchen' && o.items.some((i) => i.status === 'ready'))
        );
      })
      .sort((a, b) => {
        const aOwner = a.waiterId || tablesById[a.tableId]?.assignedWaiterId || null;
        const bOwner = b.waiterId || tablesById[b.tableId]?.assignedWaiterId || null;
        const aMine = aOwner === selectedWaiter?.id ? 0 : !aOwner ? 1 : 2;
        const bMine = bOwner === selectedWaiter?.id ? 0 : !bOwner ? 1 : 2;
        if (aMine !== bMine) return aMine - bMine;
        const aFull = a.status === 'ready' ? 0 : 1;
        const bFull = b.status === 'ready' ? 0 : 1;
        if (aFull !== bFull) return aFull - bFull;
        return (a.readyAt || a.acceptedAt || a.createdAt) - (b.readyAt || b.acceptedAt || b.createdAt);
      });
  }, [state.orders, tablesById, selectedWaiter?.id]);

  const myReadyPickupsCount = useMemo(
    () =>
      readyForPickupOrders.filter((o) => {
        const owner = o.waiterId || tablesById[o.tableId]?.assignedWaiterId || null;
        return owner === selectedWaiter?.id || !owner;
      }).length,
    [readyForPickupOrders, tablesById, selectedWaiter?.id]
  );

  const pendingCheckInTables = useMemo(
    () =>
      state.tables
        .filter((t) => t.guestCheckInRequest?.status === 'pending')
        .sort((a, b) => {
          const aMine = a.assignedWaiterId === selectedWaiter?.id ? 0 : 1;
          const bMine = b.assignedWaiterId === selectedWaiter?.id ? 0 : 1;
          if (aMine !== bMine) return aMine - bMine;
          return (
            (a.guestCheckInRequest?.requestedAt || 0) -
            (b.guestCheckInRequest?.requestedAt || 0)
          );
        }),
    [state.tables, selectedWaiter?.id]
  );

  const myMetrics = useMemo(() => {
    const wId = selectedWaiter?.id;
    const logs = (state.waiterServiceLogs || []).filter((l) => l.waiterId === wId);
    const yesCount = logs.filter((l) => l.guestConfirmed === 'yes').length;
    const noCount = logs.filter((l) => l.guestConfirmed === 'no').length;
    const totalConfirmedChecks = yesCount + noCount;
    const ratioPct =
      totalConfirmedChecks > 0 ? Math.round((yesCount / totalConfirmedChecks) * 100) : 100;
    const reviews = (state.waiterReviews || []).filter((r) => r.waiterId === wId);
    const avgStar =
      reviews.length > 0
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        : '5.0';

    return {
      callsHandled: logs.length,
      yesCount,
      noCount,
      ratioPct,
      reviewsCount: selectedWaiter?.reviewsCount ?? reviews.length,
      avgStar,
    };
  }, [selectedWaiter, state.waiterServiceLogs, state.waiterReviews]);

  const formatTimer = (ts: number | null) => {
    if (!ts) return '00:00';
    const sec = Math.max(0, Math.floor((nowTick - ts) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const waiterAppUrl = `${window.location.origin}/?mode=waiter&waiterId=${encodeURIComponent(
    selectedWaiter?.id || 'st-waiter'
  )}`;

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Top Waiter Identity & Mobile QR Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {selectedWaiter?.photoUrl ? (
              <img
                src={selectedWaiter.photoUrl}
                alt={selectedWaiter.name}
                className="w-12 h-12 rounded-xl object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold text-sm flex items-center justify-center border border-[#8B1E3F]/20 shrink-0">
                {(selectedWaiter?.name || 'WT')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || '')
                  .join('')}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-gray-900">
                  Waiter Mobile Scanner &amp; Direct Alerts · ویٹر ایپ اور ٹیبل اسکینر
                </h2>
                {selectedWaiter?.employeeCode && (
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-gray-900 text-white">
                    {selectedWaiter.employeeCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Waiters scan their tables to receive direct guest alerts, tap OK on arrival, and stop the waiter timer.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {lockedToStaffId ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-lg px-3 py-2">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  Device Locked: {selectedWaiter?.name} ({selectedWaiter?.employeeCode || 'Waiter'})
                </span>
              </span>
            ) : (
              <select
                value={selectedWaiter?.id || ''}
                onChange={(e) => setSelectedWaiterId(e.target.value)}
                className="text-xs font-semibold border border-gray-200 rounded-lg px-3 py-2 bg-gray-50"
                aria-label="Select waiter profile"
              >
                {waiters.map((w) => {
                  const openToday = (state.attendanceRecords || []).some(
                    (r) => r.staffId === w.id && r.date === todayKey && r.checkInAt && !r.checkOutAt
                  );
                  const active = openToday && w.shiftStatus === 'on_duty';
                  return (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.employeeCode || w.role}) · {active ? 'Hazir / Active' : 'Locked / No Hazri'}
                    </option>
                  );
                })}
              </select>
            )}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handleWaiterSelfPhotoUpload}
              className="hidden"
            />
            {canManageFloor && (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-800 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#8B1E3F]" />
                <span>Upload My Photo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowWaiterQr((v) => !v)}
              className="px-3.5 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>{showWaiterQr ? 'Hide Waiter QR' : 'Waiter Phone QR'}</span>
            </button>
          </div>
        </div>

        {/* Waiter Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
          <div
            className={`rounded-xl p-3 border ${
              myReadyPickupsCount > 0
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-gray-50 border-gray-200'
            }`}
          >
            <div className="text-[11px] text-emerald-900 font-semibold">
              Kitchen Ready · پک اپ تیار
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
              {myReadyPickupsCount}
            </div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
            <div className="text-[11px] text-gray-500">Scanned Tables · میری ٹیبلز</div>
            <div className="text-xl font-bold font-mono tabular-nums text-gray-900 mt-0.5">
              {myTables.length}
            </div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
            <div className="text-[11px] text-gray-500">Service Ratio · سروس ریشو</div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
              {myMetrics.ratioPct}%
            </div>
            <div className="text-[10px] text-gray-500 font-mono">
              {myMetrics.yesCount} Yes · {myMetrics.noCount} No
            </div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
            <div className="text-[11px] text-gray-500">Avg Arrival · اوسط وقت</div>
            <div className="text-xl font-bold font-mono tabular-nums text-gray-900 mt-0.5">
              {selectedWaiter?.avgResponseSec || 15}s
            </div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-gray-500">Guest Reviews · ریویوز کی گنتی</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#8B1E3F] mt-0.5 flex items-center gap-1.5">
              <span>{myMetrics.reviewsCount}</span>
              <span className="text-xs font-semibold text-amber-600 inline-flex items-center gap-0.5">
                ({myMetrics.avgStar}
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />)
              </span>
            </div>
          </div>
        </div>

        {showWaiterQr && (
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-wrap items-center gap-4">
            <QrCodeSvg value={waiterAppUrl} size={112} className="rounded-lg border border-gray-200" />
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="text-xs font-bold text-gray-900">
                Open {selectedWaiter?.name}&apos;s Waiter App &amp; Hazri QR Card
              </div>
              <p className="text-xs text-gray-500">
                Is QR ko Main System Hazri Terminal par scan karein ya waiter ke mobile par open karein.
              </p>
              <a
                href={waiterAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-mono text-[#8B1E3F] underline break-all"
              >
                {waiterAppUrl}
              </a>
            </div>
          </div>
        )}

        {isDutyActive && activeAttendanceToday ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  DUTY ACTIVE · حاضری لگی ہوئی ہے (In:{' '}
                  {new Date(activeAttendanceToday.checkInAt || nowTick).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  )
                </span>
              </div>
              <div className="text-xs text-emerald-800">
                Today&apos;s Duty:{' '}
                <strong>
                  {selectedWaiter?.assignedDutyZone || 'Main Hall'}
                  {selectedWaiter?.assignedTableFrom && selectedWaiter?.assignedTableTo
                    ? ` (Tables T${selectedWaiter.assignedTableFrom}–T${selectedWaiter.assignedTableTo})`
                    : ''}
                </strong>
                {selectedWaiter?.assignedDutyNote ? ` — ${selectedWaiter.assignedDutyNote}` : ''}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isHardwareLockedSession && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-900 bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>HW Locked</span>
                </span>
              )}
              <div className="text-xs font-mono font-bold text-emerald-900 bg-white border border-emerald-200 rounded-lg px-3 py-1.5">
                Chutti Time: {selectedWaiter?.dutyOutTime || '18:00'}
              </div>
              {confirmChuttiOut ? (
                <button
                  type="button"
                  disabled={busyAttendance}
                  onClick={() => handleSelfAttendance('out')}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 min-h-[38px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{busyAttendance ? 'Marking Out...' : 'Confirm Chutti Out? · پکا چھٹی کریں'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyAttendance}
                  onClick={() => setConfirmChuttiOut(true)}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 min-h-[38px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Duty Out (Chutti) · چھٹی</span>
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {!isDutyActive ? (
        <WaiterLockScreen
          selectedWaiter={selectedWaiter}
          latestAttendanceToday={latestAttendanceToday}
          waiterAppUrl={waiterAppUrl}
          isOwnerPreview={isOwnerSession && !lockedToStaffId}
          isHardwareBound={isHardwareLockedSession}
          busyHazri={busyAttendance}
          onSelfHazriIn={() => handleSelfAttendance('in')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <WaiterAlertsPanel
            selectedWaiter={selectedWaiter}
            canManageFloor={canManageFloor}
            hasPermission={hasPermission}
            currency={state.settings.currency}
            allBroadcastAlerts={allBroadcastAlerts}
            awaitingGuestConfirm={awaitingGuestConfirm}
            myPendingOrders={myPendingOrders}
            readyPickups={readyForPickupOrders}
            tablesById={tablesById}
            staffById={staffById}
            pendingCheckInTables={pendingCheckInTables}
            guestMessages={state.guestMessages}
            lastAcceptedDispatch={lastAcceptedDispatch}
            setLastAcceptedDispatch={setLastAcceptedDispatch}
            formatTimer={formatTimer}
            apiCall={apiCall}
          />
          <WaiterScannerPanel
            selectedWaiter={selectedWaiter}
            canManageFloor={canManageFloor}
            cameraActive={cameraActive}
            cameraError={cameraError}
            scanInput={scanInput}
            setScanInput={setScanInput}
            claimFrom={claimFrom}
            setClaimFrom={setClaimFrom}
            claimTo={claimTo}
            setClaimTo={setClaimTo}
            myTables={myTables}
            videoRef={videoRef}
            startCameraScan={startCameraScan}
            stopCamera={stopCamera}
            handleClaimTableId={handleClaimTableId}
            handleClaimRange={handleClaimRange}
          />
        </div>
      )}
    </div>
  );
};
