import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Flame,
  History,
  Lock,
  LogOut,
  QrCode,
  Star,
  Upload,
} from 'lucide-react';
import { ApiCallFn } from '../types/api';
import {
  AuthorizedDevice,
  DishPrepMode,
  OrderItem,
  Permission,
  PublicRestaurantState,
  StaffMember,
} from '../types/restaurant';
import { computeChefRecord } from '../utils/chefRecords';
import { ChefCardLockScreen } from './chef/ChefCardLockScreen';
import { parseScannedCardCode } from './chef/chefHelpers';
import {
  ChefActiveOrderEntry,
  ChefOrdersTab,
  CurrentlyPreparingEntry,
} from './chef/ChefOrdersTab';
import { ChefRecordTab } from './chef/ChefRecordTab';
import { QrCodeSvg } from './QrCodeSvg';

interface ChefMobileViewProps {
  state: PublicRestaurantState;
  activeStaff: StaffMember | null;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  initialChefId?: string;
  lockedToStaffId?: string;
  boundDevice?: AuthorizedDevice | null;
}

export const ChefMobileView: React.FC<ChefMobileViewProps> = ({
  state,
  activeStaff,
  hasPermission,
  apiCall,
  initialChefId,
  lockedToStaffId,
  boundDevice = null,
}) => {
  const chefs = useMemo(
    () => state.staff.filter((s) => s.role === 'chef'),
    [state.staff]
  );

  const defaultChefId = useMemo(() => {
    if (lockedToStaffId) return lockedToStaffId;
    if (initialChefId && chefs.some((c) => c.id === initialChefId)) {
      return initialChefId;
    }
    if (activeStaff && activeStaff.role === 'chef') return activeStaff.id;
    return chefs[0]?.id || '';
  }, [lockedToStaffId, initialChefId, activeStaff, chefs]);

  const [selectedChefId, setSelectedChefId] = useState<string>(defaultChefId);
  const [mobileTab, setMobileTab] = useState<'orders' | 'record'>('orders');
  const [scopeFilter, setScopeFilter] = useState<'mine' | 'all_kitchen'>('mine');
  const [tableFilter, setTableFilter] = useState<string>('All');
  const [cardInput, setCardInput] = useState('');
  const [showChefQr, setShowChefQr] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const [busyAttendance, setBusyAttendance] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (lockedToStaffId) {
      setSelectedChefId(lockedToStaffId);
    } else if (!selectedChefId && defaultChefId) {
      setSelectedChefId(defaultChefId);
    }
  }, [lockedToStaffId, defaultChefId, selectedChefId]);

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
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const selectedChef = useMemo(
    () => state.staff.find((s) => s.id === selectedChefId) || chefs[0],
    [state.staff, selectedChefId, chefs]
  );

  const todayKey = useMemo(() => {
    const d = new Date(nowTick);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }, [nowTick]);

  const activeAttendanceToday = useMemo(() => {
    if (!selectedChef) return null;
    return (
      (state.attendanceRecords || []).find(
        (r) =>
          r.staffId === selectedChef.id &&
          r.date === todayKey &&
          r.checkInAt !== null &&
          r.checkOutAt === null
      ) || null
    );
  }, [state.attendanceRecords, selectedChef, todayKey]);

  const latestAttendanceToday = useMemo(() => {
    if (!selectedChef) return null;
    return (
      (state.attendanceRecords || []).find(
        (r) => r.staffId === selectedChef.id && r.date === todayKey
      ) || null
    );
  }, [state.attendanceRecords, selectedChef, todayKey]);

  const isDutyActive = Boolean(
    activeAttendanceToday && selectedChef?.shiftStatus === 'on_duty'
  );

  const canBumpKitchen = hasPermission('kds:bump');
  const canEditPhoto = canBumpKitchen || hasPermission('rbac:manage');

  const staffById = useMemo(() => {
    const map: Record<string, StaffMember> = {};
    for (const s of state.staff) {
      map[s.id] = s;
    }
    return map;
  }, [state.staff]);

  const menuLookup = useMemo(() => {
    const map: Record<
      string,
      {
        imageUrl?: string;
        chefId?: string | null;
        chefName?: string | null;
        prepMinutes: number;
        prepMode?: DishPrepMode;
      }
    > = {};
    for (const m of state.menu) {
      map[m.id] = {
        imageUrl: m.imageUrl,
        chefId: m.chefId,
        chefName: m.chefName,
        prepMinutes: m.prepMinutes,
        prepMode: m.prepMode,
      };
    }
    return map;
  }, [state.menu]);

  const tableLookup = useMemo(() => {
    const map: Record<string, { zone: string; label: string; waiterId: string | null }> = {};
    for (const t of state.tables) {
      map[t.id] = { zone: t.zone, label: t.label, waiterId: t.assignedWaiterId };
    }
    return map;
  }, [state.tables]);

  const chefRecord = useMemo(() => {
    if (!selectedChef) return null;
    return computeChefRecord(selectedChef, state);
  }, [selectedChef, state]);

  const targetMinutes = state.settings.kdsTargetMinutes || 15;

  const formatArrivalInfo = (startedAt: number) => {
    const arrivalTimeStr = new Date(startedAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const elapsedMin = Math.max(0, Math.floor((nowTick - startedAt) / 60000));
    const waitLabel =
      elapsedMin >= 60
        ? `${Math.floor(elapsedMin / 60)}h ${elapsedMin % 60}m ago`
        : elapsedMin === 0
        ? 'Just now'
        : `${elapsedMin}m ago`;
    return { arrivalTimeStr, waitLabel, elapsedMin };
  };

  const getCountdown = (startedAt: number) => {
    const totalSec = targetMinutes * 60;
    const elapsedSec = Math.max(0, Math.floor((nowTick - startedAt) / 1000));
    const remainingSec = totalSec - elapsedSec;
    const absSec = Math.abs(remainingSec);
    const totalMin = Math.floor(absSec / 60);
    const s = absSec % 60;
    const formatted =
      totalMin >= 60
        ? `${Math.floor(totalMin / 60)}h ${String(totalMin % 60).padStart(2, '0')}m`
        : `${String(totalMin).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return {
      remainingSec,
      overdue: remainingSec <= 0,
      warning: remainingSec > 0 && remainingSec <= 300,
      text: remainingSec <= 0 ? `-${formatted}` : formatted,
    };
  };

  const kitchenFifoRankMap = useMemo(() => {
    const sorted = state.orders
      .filter(
        (o) =>
          (o.status === 'in_kitchen' || o.status === 'ready') &&
          o.items.some((i) => i.status !== 'served')
      )
      .sort((a, b) => (a.acceptedAt || a.createdAt) - (b.acceptedAt || b.createdAt));
    const map: Record<string, number> = {};
    sorted.forEach((o, idx) => {
      map[o.id] = idx + 1;
    });
    return map;
  }, [state.orders]);

  const resolveItemChef = (item: OrderItem) => {
    const explicit = item.preparedByStaffId ? staffById[item.preparedByStaffId] : undefined;
    if (explicit && explicit.role === 'chef') {
      return { chefId: explicit.id, chefName: explicit.name };
    }
    const menuMeta = menuLookup[item.menuItemId];
    const assigned = menuMeta?.chefId ? staffById[menuMeta.chefId] : undefined;
    if (assigned) {
      return { chefId: assigned.id, chefName: assigned.name };
    }
    if (item.preparedByStaffId && item.preparedByStaffName) {
      return { chefId: item.preparedByStaffId, chefName: item.preparedByStaffName };
    }
    return { chefId: 'unassigned', chefName: 'Kitchen Team' };
  };

  const myActiveOrders: ChefActiveOrderEntry[] = useMemo(() => {
    if (!selectedChef) return [];
    const activeOrders = state.orders.filter(
      (o) => o.status === 'in_kitchen' || o.status === 'ready'
    );

    return activeOrders
      .map((order) => {
        const allActiveInOrder = order.items.filter((i) => i.status !== 'served');
        const items = allActiveInOrder.filter((item) => {
          if (scopeFilter === 'all_kitchen') return true;
          return resolveItemChef(item).chefId === selectedChef.id;
        });
        const myItems = allActiveInOrder.filter(
          (i) => resolveItemChef(i).chefId === selectedChef.id
        );
        const startedAt = order.acceptedAt || order.createdAt;
        const countdown = getCountdown(startedAt);
        const arrival = formatArrivalInfo(startedAt);
        const queueRank = kitchenFifoRankMap[order.id] || 99;
        return {
          order,
          items,
          myCount: myItems.length,
          myReadyCount: myItems.filter((i) => i.status === 'ready').length,
          tableActiveCount: allActiveInOrder.length,
          tableReadyCount: allActiveInOrder.filter((i) => i.status === 'ready').length,
          countdown,
          arrival,
          queueRank,
        };
      })
      .filter((entry) => entry.items.length > 0)
      .sort((a, b) => a.queueRank - b.queueRank);
  }, [
    state.orders,
    selectedChef,
    scopeFilter,
    menuLookup,
    staffById,
    nowTick,
    targetMinutes,
    kitchenFifoRankMap,
  ]);

  const filteredMyOrders = useMemo(() => {
    if (tableFilter === 'All') return myActiveOrders;
    return myActiveOrders.filter((e) => e.order.tableId === tableFilter);
  }, [myActiveOrders, tableFilter]);

  const myLiveStatusTotals = useMemo(() => {
    let cooking = 0;
    let queued = 0;
    let ready = 0;
    if (!selectedChef) return { cooking, queued, ready };
    for (const order of state.orders) {
      if (order.status !== 'in_kitchen' && order.status !== 'ready') continue;
      for (const item of order.items) {
        if (item.status === 'served') continue;
        if (resolveItemChef(item).chefId !== selectedChef.id) continue;
        if (item.status === 'preparing') cooking += item.qty;
        else if (item.status === 'queued') queued += item.qty;
        else if (item.status === 'ready') ready += item.qty;
      }
    }
    return { cooking, queued, ready };
  }, [state.orders, selectedChef, menuLookup, staffById]);

  const currentlyPreparingItems: CurrentlyPreparingEntry[] = useMemo(() => {
    const list: CurrentlyPreparingEntry[] = [];
    for (const entry of myActiveOrders) {
      for (const item of entry.items) {
        if (item.status === 'preparing') {
          const owner = resolveItemChef(item);
          list.push({
            order: entry.order,
            item,
            queueRank: entry.queueRank,
            arrivalTimeStr: entry.arrival.arrivalTimeStr,
            waitLabel: entry.arrival.waitLabel,
            ownerChefName: owner.chefName,
            ownerChefId: owner.chefId,
          });
        }
      }
    }
    return list;
  }, [myActiveOrders, menuLookup, staffById]);

  const isOwnerSession = Boolean(
    activeStaff && activeStaff.id === 'st-owner' && activeStaff.role === 'owner'
  );
  const isHardwareLockedSession = Boolean(boundDevice || lockedToStaffId);

  const handleSelfAttendance = async (action: 'in' | 'out') => {
    if (!selectedChef) return;
    setBusyAttendance(true);
    await apiCall(
      '/api/staff/self-attendance',
      'POST',
      {
        action,
        staffId: isOwnerSession ? selectedChef.id : undefined,
      },
      action === 'in'
        ? `${selectedChef.name} Hazri lag gayi — Chef Mobile App Active!`
        : `${selectedChef.name} Checked Out (Chutti).`
    );
    setBusyAttendance(false);
  };

  const handleCardScan = async (rawCode: string, mode: 'in' | 'out' = 'in') => {
    const clean = parseScannedCardCode(rawCode);
    if (!clean || !selectedChef) return;
    const res = await apiCall(
      '/api/chef/scan-card',
      'POST',
      {
        identifier: clean,
        chefId: selectedChef.id,
        mode,
      },
      mode === 'in'
        ? `${selectedChef.name} Hazri lag gayi — Chef Mobile App Active!`
        : `${selectedChef.name} Checked Out (Chutti).`
    );
    if (res.ok) {
      setCardInput('');
    }
  };

  const startCardCameraScan = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera unavailable here. Neeche apna ID Card number enter karein.');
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
              stopCamera();
              await handleCardScan(codes[0].rawValue, 'in');
              return;
            }
          } catch {
            // keep scanning
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }
    } catch {
      setCameraError('Camera access blocked. Neeche apna Card ID number likh kar scan karein.');
      stopCamera();
    }
  };

  const handleChefPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChef) return;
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
          { waiterId: selectedChef.id, photoUrl: dataUrl },
          `Photo updated for ${selectedChef.name}.`
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const updateItemStage = async (
    orderId: string,
    itemId: string,
    status: OrderItem['status'],
    label: string,
    explicitChefId?: string
  ) => {
    if (!selectedChef) return;
    await apiCall(
      `/api/kds/orders/${orderId}/items/${itemId}`,
      'POST',
      {
        status,
        chefId:
          explicitChefId && explicitChefId !== 'unassigned'
            ? explicitChefId
            : selectedChef.id,
      },
      label
    );
  };

  const chefAppUrl = `${window.location.origin}/?mode=chef&chefId=${encodeURIComponent(
    selectedChef?.id || 'st-chef'
  )}`;

  if (!selectedChef) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-sm text-gray-500">
        No chef profiles found. Add a Chef in Staff &amp; Roles.
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Top Chef Mobile Identity & Quick Switcher Header */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {selectedChef.photoUrl ? (
              <img
                src={selectedChef.photoUrl}
                alt={selectedChef.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-[#8B1E3F]/30 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#8B1E3F]/10 text-[#8B1E3F] font-extrabold text-base flex items-center justify-center border border-[#8B1E3F]/20 shrink-0">
                <ChefHat className="w-7 h-7" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                  Chef Mobile App · شیف موبائل ایپ
                </h2>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-gray-900 text-white">
                  {selectedChef.employeeCode || selectedChef.id.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 truncate">
                {selectedChef.name} · {selectedChef.assignedDutyZone || 'Kitchen'} · Card scan kar ke duty active aur apni dishes ka live status update karein.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lockedToStaffId ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-xl px-3 py-2.5 min-h-[42px]">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  Device Locked: {selectedChef.name} ({selectedChef.employeeCode || 'Chef'})
                </span>
              </span>
            ) : (
              <select
                value={selectedChef.id}
                onChange={(e) => setSelectedChefId(e.target.value)}
                className="text-xs font-bold border border-gray-200 rounded-xl px-3 py-2.5 bg-gray-50 min-h-[42px]"
                aria-label="Select chef profile"
              >
                {chefs.map((c) => {
                  const openToday = (state.attendanceRecords || []).some(
                    (r) => r.staffId === c.id && r.date === todayKey && r.checkInAt && !r.checkOutAt
                  );
                  const active = openToday && c.shiftStatus === 'on_duty';
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.employeeCode || c.id}) · {active ? 'Hazir / Active' : 'Locked'}
                    </option>
                  );
                })}
              </select>
            )}

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handleChefPhotoUpload}
              className="hidden"
            />
            {canEditPhoto && (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-800 inline-flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#8B1E3F]" />
                <span>Photo</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowChefQr((v) => !v)}
              className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-800 inline-flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>{showChefQr ? 'Hide QR' : 'Chef QR'}</span>
            </button>
          </div>
        </div>

        {/* Chef Summary KPI Strip (Total Dishes + S / M / L + Reviews) */}
        {chefRecord && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
              <div className="text-[11px] text-gray-500 font-semibold">
                Total Dishes Cooked · کل ڈشز
              </div>
              <div className="text-2xl font-black font-mono tabular-nums text-gray-900 mt-0.5">
                {chefRecord.totalDishesCooked}
              </div>
            </div>

            <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3">
              <div className="text-[11px] text-sky-900 font-semibold">
                Small (S) · اسمال
              </div>
              <div className="text-2xl font-black font-mono tabular-nums text-sky-800 mt-0.5">
                {chefRecord.sizeCounts.S}
              </div>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
              <div className="text-[11px] text-amber-900 font-semibold">
                Medium (M) · میڈیم
              </div>
              <div className="text-2xl font-black font-mono tabular-nums text-amber-800 mt-0.5">
                {chefRecord.sizeCounts.M}
              </div>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
              <div className="text-[11px] text-emerald-900 font-semibold">
                Large (L) · لارج
              </div>
              <div className="text-2xl font-black font-mono tabular-nums text-emerald-800 mt-0.5">
                {chefRecord.sizeCounts.L}
              </div>
            </div>

            <div className="bg-[#8B1E3F]/5 border border-[#8B1E3F]/25 rounded-xl p-3 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-[#8B1E3F] font-semibold">
                Reviews &amp; Rating · ریویوز
              </div>
              <div className="text-2xl font-black font-mono tabular-nums text-[#8B1E3F] mt-0.5 flex items-center gap-1.5">
                <span>{chefRecord.reviewsCount}</span>
                <span className="text-xs font-bold text-amber-600 inline-flex items-center gap-0.5">
                  ({chefRecord.avgRating}
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />)
                </span>
              </div>
            </div>
          </div>
        )}

        {showChefQr && (
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-wrap items-center gap-4">
            <QrCodeSvg value={chefAppUrl} size={112} className="rounded-lg border border-gray-200" />
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="text-xs font-bold text-gray-900">
                {selectedChef.name} · Chef Mobile Phone &amp; Duty Card QR
              </div>
              <p className="text-xs text-gray-500">
                Chef apne phone par ye QR open kare aur duty par ID Card ({selectedChef.employeeCode}) scan kar ke app active kare.
              </p>
              <a
                href={chefAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-mono text-[#8B1E3F] underline break-all"
              >
                {chefAppUrl}
              </a>
            </div>
          </div>
        )}

        {isDutyActive && activeAttendanceToday ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs sm:text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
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
                Station: <strong>{selectedChef.assignedDutyZone || 'Kitchen'}</strong>
                {selectedChef.assignedDutyNote ? ` — ${selectedChef.assignedDutyNote}` : ''} · Chutti Time:{' '}
                <strong>{selectedChef.dutyOutTime || '22:00'}</strong>
              </div>
            </div>

            <button
              type="button"
              disabled={busyAttendance}
              onClick={() => handleSelfAttendance('out')}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 min-h-[40px] disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{busyAttendance ? 'Marking Out...' : 'Duty Out (Chutti) · چھٹی'}</span>
            </button>
          </div>
        ) : null}
      </div>

      {!isDutyActive ? (
        <ChefCardLockScreen
          selectedChef={selectedChef}
          latestAttendanceToday={latestAttendanceToday}
          cameraActive={cameraActive}
          cameraError={cameraError}
          cardInput={cardInput}
          setCardInput={setCardInput}
          videoRef={videoRef}
          stopCamera={stopCamera}
          startCardCameraScan={startCardCameraScan}
          handleCardScan={handleCardScan}
          isHardwareBound={isHardwareLockedSession}
          busyHazri={busyAttendance}
          onSelfHazriIn={() => handleSelfAttendance('in')}
        />
      ) : (
        <div className="space-y-5">
          {/* Sub-Navigation: Live Orders vs My Complete S/M/L & Reviews Record */}
          <div className="bg-white border border-gray-200 rounded-2xl p-2 flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-2 gap-1.5 flex-1 min-w-[260px]">
              <button
                type="button"
                onClick={() => setMobileTab('orders')}
                className={`min-h-[46px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors ${
                  mobileTab === 'orders'
                    ? 'bg-[#8B1E3F] text-white'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span>My Live Orders · میرے آرڈر ({myActiveOrders.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileTab('record')}
                className={`min-h-[46px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors ${
                  mobileTab === 'record'
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <History className="w-4 h-4 shrink-0" />
                <span>S/M/L Record &amp; Reviews · میرا ریکارڈ</span>
              </button>
            </div>

            {mobileTab === 'orders' && (
              <div className="inline-flex rounded-xl bg-gray-100 p-1">
                <button
                  type="button"
                  onClick={() => setScopeFilter('mine')}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                    scopeFilter === 'mine'
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600'
                  }`}
                >
                  My Dishes · میری ڈشز
                </button>
                <button
                  type="button"
                  onClick={() => setScopeFilter('all_kitchen')}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                    scopeFilter === 'all_kitchen'
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600'
                  }`}
                >
                  All Kitchen · تمام آرڈر
                </button>
              </div>
            )}
          </div>

          {mobileTab === 'orders' && (
            <ChefOrdersTab
              selectedChef={selectedChef}
              scopeFilter={scopeFilter}
              tableFilter={tableFilter}
              setTableFilter={setTableFilter}
              myLiveStatusTotals={myLiveStatusTotals}
              currentlyPreparingItems={currentlyPreparingItems}
              myActiveOrders={myActiveOrders}
              filteredMyOrders={filteredMyOrders}
              canBumpKitchen={canBumpKitchen}
              tableLookup={tableLookup}
              staffById={staffById}
              menuLookup={menuLookup}
              resolveItemChef={resolveItemChef}
              updateItemStage={updateItemStage}
            />
          )}

          {mobileTab === 'record' && chefRecord && (
            <ChefRecordTab selectedChef={selectedChef} chefRecord={chefRecord} />
          )}
        </div>
      )}
    </div>
  );
};
