import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  OFFLINE_FALLBACK_STATE,
  loadGuestOfflineCache,
  saveGuestOfflineCache,
} from '../data/offlineGuestSnapshot';
import {
  AuthorizedDevice,
  Permission,
  PublicRestaurantState,
  StaffMember,
} from '../types/restaurant';
import {
  bindAudioUnlockListener,
  getBrowserNotificationStatus,
  playAlertChime,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from '../utils/soundAlerts';
import { getHardwareSignature } from '../utils/deviceHardware';
import type { ToastTone } from '../components/layout/ToastStack';

export interface ToastTarget {
  kind: AppNotification['kind'];
  tableId?: string;
  orderId?: string;
}

export interface ToastMessage {
  id: string;
  tone: ToastTone;
  text: string;
  target?: ToastTarget;
}

export interface AppNotification {
  id: string;
  kind:
    | 'mobile_order'
    | 'waiter_call'
    | 'order_ready'
    | 'guest_message'
    | 'order_status'
    | 'table_checkin';
  title: string;
  body: string;
  tableId?: string;
  orderId?: string;
  createdAt: number;
  read: boolean;
}

export interface AuthBootstrapStatus {
  adminPasscodeConfigured: boolean;
  strictDeviceLock: boolean;
  deviceStatus: 'none' | 'pending' | 'approved' | 'revoked';
  device: AuthorizedDevice | null;
  staffHasPin: boolean;
}

const SOUND_PREF_KEY = 'howweb_sound_alerts_v1';

export function useRestaurantSocket() {
  const [state, setState] = useState<PublicRestaurantState | null>(null);
  const [connected, setConnected] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(null);
  const [boundDevice, setBoundDevice] = useState<AuthorizedDevice | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthBootstrapStatus>({
    adminPasscodeConfigured: false,
    strictDeviceLock: true,
    deviceStatus: 'none',
    device: null,
    staffHasPin: false,
  });
  const [cloudPollLive, setCloudPollLive] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_PREF_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [browserNotifPermission, setBrowserNotifPermission] = useState<
    'default' | 'granted' | 'denied' | 'unsupported'
  >(() => getBrowserNotificationStatus());

  // Bearer session token & guest table tokens stay strictly in React memory (never persisted to localStorage)
  const tokenRef = useRef<string | null>(null);
  const guestTokensRef = useRef<Record<string, string>>({});
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<number | null>(null);
  const wsFailedCountRef = useRef(0);
  const prevInvSnapshotRef = useRef<Map<string, number> | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Baseline tracking for live diff notifications across both WebSocket and Vercel Polling
  const staffBaselineSeededRef = useRef(false);
  const seenPendingOrderIdsRef = useRef<Set<string>>(new Set());
  const seenReadyOrderIdsRef = useRef<Set<string>>(new Set());
  const seenWaiterCallTsRef = useRef<Map<string, number>>(new Map());
  const seenCheckInReqTsRef = useRef<Map<string, number>>(new Map());

  const setGuestTokenForTable = useCallback((tableId: string, token: string | null) => {
    if (token) {
      guestTokensRef.current[tableId] = token;
    } else {
      delete guestTokensRef.current[tableId];
    }
  }, []);

  useEffect(() => {
    bindAudioUnlockListener();
  }, []);

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], text: string, target?: ToastTarget) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-4), { id, tone, text, target }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5200);
    },
    []
  );

  const pushNotification = useCallback(
    (entry: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
      const notif: AppNotification = {
        ...entry,
        id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev].slice(0, 40));
    },
    []
  );

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_PREF_KEY, String(next));
      } catch {
        // ignore storage restrictions
      }
      if (next) {
        playAlertChime('message', true);
      }
      return next;
    });
  }, []);

  const requestBrowserNotifPermission = useCallback(async () => {
    const perm = await requestBrowserNotificationPermission();
    setBrowserNotifPermission(perm);
    if (perm === 'granted') {
      pushToast('success', 'Browser alerts enabled! Live notifications will pop up.');
      playAlertChime('message', soundEnabledRef.current);
    } else if (perm === 'denied') {
      pushToast('error', 'Browser notifications blocked in browser settings.');
    }
    return perm;
  }, [pushToast]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const inspectLiveTransitions = useCallback(
    (nextState: PublicRestaurantState) => {
      // 1. Inventory low-stock / out-of-stock notifications
      if (tokenRef.current && Array.isArray(nextState.inventory) && nextState.inventory.length > 0) {
        const prevMap = prevInvSnapshotRef.current;
        const nextMap = new Map<string, number>();
        let stockAlerted = false;
        for (const item of nextState.inventory) {
          nextMap.set(item.id, item.quantity);
          if (prevMap && prevMap.has(item.id)) {
            const prevQty = prevMap.get(item.id)!;
            if (prevQty > 0 && item.quantity <= 0) {
              pushToast('error', `OUT OF STOCK: ${item.name} khatam ho gaya! (0 ${item.unit})`);
              stockAlerted = true;
            } else if (prevQty > item.parLevel && item.quantity > 0 && item.quantity <= item.parLevel) {
              pushToast(
                'info',
                `LOW STOCK ALERT: ${item.name} khatam hone wala hai (${item.quantity} ${item.unit} bacha, limit ${item.parLevel} ${item.unit})`
              );
              stockAlerted = true;
            }
          }
        }
        prevInvSnapshotRef.current = nextMap;
        if (stockAlerted) {
          playAlertChime('stock', soundEnabledRef.current);
        }
      }

      // 2. Live Mobile Orders, Waiter Calls, and Kitchen Ready notifications (Staff session active)
      if (!tokenRef.current) {
        staffBaselineSeededRef.current = false;
        return;
      }

      const pendingOrders = (nextState.orders || []).filter((o) => o.status === 'pending_staff');
      const readyOrders = (nextState.orders || []).filter((o) => o.status === 'ready');
      const activeCalls = (nextState.tables || []).filter(
        (t) => t.waiterCall.active && t.waiterCall.requestedAt
      );
      const pendingCheckIns = (nextState.tables || []).filter(
        (t) => t.guestCheckInRequest?.status === 'pending' && t.guestCheckInRequest.requestedAt
      );

      if (!staffBaselineSeededRef.current) {
        seenPendingOrderIdsRef.current = new Set(pendingOrders.map((o) => o.id));
        seenReadyOrderIdsRef.current = new Set(readyOrders.map((o) => o.id));
        seenWaiterCallTsRef.current = new Map(
          activeCalls.map((t) => [t.id, t.waiterCall.requestedAt || 0])
        );
        seenCheckInReqTsRef.current = new Map(
          pendingCheckIns.map((t) => [t.id, t.guestCheckInRequest?.requestedAt || 0])
        );
        staffBaselineSeededRef.current = true;
        return;
      }

      // Detect newly received Mobile / Pending Orders
      const nextPendingSet = new Set<string>();
      for (const ord of pendingOrders) {
        nextPendingSet.add(ord.id);
        if (!seenPendingOrderIdsRef.current.has(ord.id)) {
          const itemCount = ord.items.reduce((s, it) => s + it.qty, 0);
          const currency = nextState.settings?.currency || 'Rs. ';
          const title = `Mobile Order ${ord.orderNumber} · ${ord.tableLabel}`;
          const body = `${itemCount} items · ${currency}${ord.total.toLocaleString()} — Tap to accept`;
          pushNotification({
            kind: 'mobile_order',
            title,
            body,
            tableId: ord.tableId,
            orderId: ord.id,
          });
          pushToast(
            'mobile',
            `📱 New Mobile Order: ${ord.tableLabel} (${ord.orderNumber}) · ${currency}${ord.total.toLocaleString()}`,
            { kind: 'mobile_order', tableId: ord.tableId, orderId: ord.id }
          );
          playAlertChime('order', soundEnabledRef.current);
          sendBrowserNotification(title, body, `ord-${ord.id}`);
        }
      }
      seenPendingOrderIdsRef.current = nextPendingSet;

      // Detect new Waiter Calls
      const nextWaiterCallMap = new Map<string, number>();
      for (const tbl of activeCalls) {
        const ts = tbl.waiterCall.requestedAt || 0;
        nextWaiterCallMap.set(tbl.id, ts);
        const prevTs = seenWaiterCallTsRef.current.get(tbl.id);
        if (prevTs !== ts) {
          const reason = tbl.waiterCall.reason || 'Guest assistance requested';
          const title = `Waiter Call · ${tbl.label}`;
          pushNotification({
            kind: 'waiter_call',
            title,
            body: reason,
            tableId: tbl.id,
          });
          pushToast('error', `🔔 Waiter Call (${tbl.label}): ${reason}`, {
            kind: 'waiter_call',
            tableId: tbl.id,
          });
          playAlertChime('urgent', soundEnabledRef.current);
          sendBrowserNotification(title, reason, `call-${tbl.id}-${ts}`);
        }
      }
      seenWaiterCallTsRef.current = nextWaiterCallMap;

      // Detect newly Ready Kitchen orders
      const nextReadySet = new Set<string>();
      for (const ord of readyOrders) {
        nextReadySet.add(ord.id);
        if (!seenReadyOrderIdsRef.current.has(ord.id)) {
          const tbl = (nextState.tables || []).find((t) => t.id === ord.tableId);
          const wId = ord.waiterId || tbl?.assignedWaiterId || null;
          const waiter = wId ? (nextState.staff || []).find((s) => s.id === wId) : undefined;
          const waiterLabel = waiter?.name || ord.waiterName || null;
          const title = waiterLabel
            ? `Order Ready for ${waiterLabel} · ${ord.tableLabel} (${ord.orderNumber})`
            : `Order Ready · ${ord.tableLabel} (${ord.orderNumber})`;
          const body = waiterLabel
            ? `Waiter ${waiterLabel}${
                waiter?.employeeCode ? ` (${waiter.employeeCode})` : ''
              } — Kitchen order ready to take to table!`
            : 'Kitchen finished preparing — ready to serve to table!';
          pushNotification({
            kind: 'order_ready',
            title,
            body,
            tableId: ord.tableId,
            orderId: ord.id,
          });
          pushToast(
            'success',
            waiterLabel
              ? `🍽️ Ready: ${ord.tableLabel} (${ord.orderNumber}) → Waiter: ${waiterLabel}`
              : `🍽️ Ready to Serve: ${ord.tableLabel} (${ord.orderNumber})`,
            {
              kind: 'order_ready',
              tableId: ord.tableId,
              orderId: ord.id,
            }
          );
          playAlertChime('ready', soundEnabledRef.current);
          sendBrowserNotification(title, body, `ready-${ord.id}`);
        }
      }
      seenReadyOrderIdsRef.current = nextReadySet;

      // Detect new Guest Table Activation Requests
      const nextCheckInMap = new Map<string, number>();
      for (const tbl of pendingCheckIns) {
        const ts = tbl.guestCheckInRequest?.requestedAt || 0;
        nextCheckInMap.set(tbl.id, ts);
        const prevTs = seenCheckInReqTsRef.current.get(tbl.id);
        if (prevTs !== ts) {
          const guestCount = tbl.guestCheckInRequest?.guestCount;
          const title = `Table Unlock Request · ${tbl.label}`;
          const body = `${
            guestCount ? `${guestCount} guests` : 'Guest'
          } scanned QR — tap Approve if physically seated.`;
          pushNotification({
            kind: 'table_checkin',
            title,
            body,
            tableId: tbl.id,
          });
          pushToast(
            'mobile',
            `🔓 ${tbl.label} wants to activate QR Menu — tap to open`,
            { kind: 'table_checkin', tableId: tbl.id }
          );
          playAlertChime('order', soundEnabledRef.current);
          sendBrowserNotification(title, body, `checkin-${tbl.id}-${ts}`);
        }
      }
      seenCheckInReqTsRef.current = nextCheckInMap;
    },
    [pushNotification, pushToast]
  );

  const authenticateWs = useCallback((token: string | null) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ type: 'auth', token }));
      } catch {
        // ignore WS send errors
      }
    }
  }, []);

  const applyAuthenticatedSession = useCallback(
    (
      token: string,
      staff: StaffMember,
      scopedState?: PublicRestaurantState,
      device?: AuthorizedDevice | null
    ) => {
      tokenRef.current = token;
      setActiveStaff(staff);
      if (device !== undefined) {
        setBoundDevice(device);
      }
      if (scopedState) {
        setState(scopedState);
      }
      authenticateWs(token);
    },
    [authenticateWs]
  );

  const fetchAuthStatusAndAutoUnlock = useCallback(async () => {
    try {
      const { hardwareId, hardwareLabel } = await getHardwareSignature();
      const res = await fetch('/api/auth/status', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: {
          'X-Hardware-Id': hardwareId,
          'X-Hardware-Label': hardwareLabel,
        },
      });
      if (!res.ok) return;
      const statusData: AuthBootstrapStatus = await res.json();
      setAuthStatus(statusData);

      // If this mobile phone has an Owner-approved hardware-locked cookie and doesn't require an extra PIN,
      // auto-unlock strictly into its bound Worker/Chef role!
      if (
        !tokenRef.current &&
        statusData.deviceStatus === 'approved' &&
        statusData.device &&
        !statusData.staffHasPin
      ) {
        const devRes = await fetch('/api/auth/device-session', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-Hardware-Id': hardwareId,
            'X-Hardware-Label': hardwareLabel,
          },
          body: JSON.stringify({ hardwareId, hardwareLabel }),
        });
        if (devRes.ok) {
          const devData = await devRes.json();
          applyAuthenticatedSession(
            devData.token,
            devData.staff,
            devData.state,
            devData.device
          );
        }
      }
    } catch {
      // ignore in offline mode
    }
  }, [applyAuthenticatedSession]);

  const applyServerStateSnapshot = useCallback(
    (data: PublicRestaurantState) => {
      inspectLiveTransitions(data);
      setState(data);
      saveGuestOfflineCache(data);
      setIsOfflineFallback(false);
      setError(null);
      if (typeof data?.settings?.adminPasscodeConfigured === 'boolean') {
        setAuthStatus((prev) => ({
          ...prev,
          adminPasscodeConfigured: Boolean(data.settings.adminPasscodeConfigured),
        }));
      }
      setActiveStaff((prev) => {
        if (!prev) return prev;
        const updated = data.staff.find((s: StaffMember) => s.id === prev.id);
        return updated || prev;
      });
    },
    [inspectLiveTransitions]
  );

  const pollStateLightweight = useCallback(async (): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    try {
      const headers: Record<string, string> = {};
      if (tokenRef.current) {
        headers.Authorization = `Bearer ${tokenRef.current}`;
      }
      const res = await fetch('/api/state', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers,
      });
      if (!res.ok) return false;
      const data: PublicRestaurantState = await res.json();
      applyServerStateSnapshot(data);
      setCloudPollLive(true);
      if (!tokenRef.current) {
        void fetchAuthStatusAndAutoUnlock();
      }
      return true;
    } catch {
      return false;
    }
  }, [applyServerStateSnapshot, fetchAuthStatusAndAutoUnlock]);

  const syncFromServer = useCallback(
    async (isInitial = false): Promise<boolean> => {
      try {
        const headers: Record<string, string> = {};
        if (tokenRef.current) {
          headers.Authorization = `Bearer ${tokenRef.current}`;
        }
        const res = await fetch('/api/state', {
          cache: 'no-store',
          credentials: 'same-origin',
          headers,
        });
        if (!res.ok) throw new Error('Failed to load restaurant state.');
        const data: PublicRestaurantState = await res.json();
        applyServerStateSnapshot(data);
        setLoading(false);

        await fetchAuthStatusAndAutoUnlock();
        return true;
      } catch {
        const cached = loadGuestOfflineCache();
        setState((prev) => prev || cached || OFFLINE_FALLBACK_STATE);
        setIsOfflineFallback(true);
        setCloudPollLive(false);
        if (isInitial) {
          setError(null);
        }
        setLoading(false);
        return false;
      }
    },
    [applyServerStateSnapshot, fetchAuthStatusAndAutoUnlock]
  );

  const parseJsonSafe = async <T = Record<string, unknown>>(
    res: Response
  ): Promise<{ ok: boolean; data: T | null; errorText?: string }> => {
    const raw = await res.text();
    let parsed: T | null = null;
    try {
      parsed = raw ? (JSON.parse(raw) as T) : null;
    } catch {
      parsed = null;
    }
    if (!res.ok) {
      const msg =
        (parsed as { error?: string } | null)?.error ||
        `Server HTTP ${res.status}${raw ? `: ${raw.replace(/<[^>]+>/g, ' ').trim().slice(0, 120)}` : ''}`;
      return { ok: false, data: parsed, errorText: msg };
    }
    if (!parsed) {
      return { ok: false, data: null, errorText: `Invalid server response (HTTP ${res.status})` };
    }
    return { ok: true, data: parsed };
  };

  const claimAdminPasscode = useCallback(
    async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/claim-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode }),
        });
        const parsed = await parseJsonSafe<{ token: string; staff: StaffMember; state: PublicRestaurantState }>(res);
        if (!parsed.ok || !parsed.data) {
          const err = parsed.errorText || 'Failed to claim Owner Master Passcode.';
          pushToast('error', err);
          return { ok: false, error: err };
        }
        applyAuthenticatedSession(parsed.data.token, parsed.data.staff, parsed.data.state, null);
        setAuthStatus((prev) => ({ ...prev, adminPasscodeConfigured: true }));
        pushToast('success', 'Owner Master Passcode set! Only you control staff & device access.');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
      }
    },
    [applyAuthenticatedSession, pushToast]
  );

  const loginAsOwner = useCallback(
    async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/owner-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode }),
        });
        const parsed = await parseJsonSafe<{ token: string; staff: StaffMember; state: PublicRestaurantState }>(res);
        if (!parsed.ok || !parsed.data) {
          const err = parsed.errorText || 'Incorrect Owner Master Passcode.';
          pushToast('error', err);
          return { ok: false, error: err };
        }
        applyAuthenticatedSession(parsed.data.token, parsed.data.staff, parsed.data.state, null);
        pushToast('success', `Welcome back, ${parsed.data.staff.name} (Primary Owner)`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
      }
    },
    [applyAuthenticatedSession, pushToast]
  );

  const unlockApprovedDevice = useCallback(
    async (pin?: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { hardwareId, hardwareLabel } = await getHardwareSignature();
        const res = await fetch('/api/auth/device-session', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-Hardware-Id': hardwareId,
            'X-Hardware-Label': hardwareLabel,
          },
          body: JSON.stringify({ pin, hardwareId, hardwareLabel }),
        });
        const parsed = await parseJsonSafe<{ token: string; staff: StaffMember; state: PublicRestaurantState; device: AuthorizedDevice }>(res);
        if (!parsed.ok || !parsed.data) {
          const err = parsed.errorText || 'Unable to unlock device.';
          pushToast('error', err);
          return { ok: false, error: err };
        }
        applyAuthenticatedSession(parsed.data.token, parsed.data.staff, parsed.data.state, parsed.data.device);
        pushToast('success', `Hardware Verified: ${parsed.data.staff.name} (${parsed.data.staff.role})`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
      }
    },
    [applyAuthenticatedSession, pushToast]
  );

  const pairDeviceWithCode = useCallback(
    async (code: string, deviceName: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { hardwareId, hardwareLabel } = await getHardwareSignature();
        const res = await fetch('/api/devices/pair', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-Hardware-Id': hardwareId,
            'X-Hardware-Label': hardwareLabel,
          },
          body: JSON.stringify({ code, deviceName, hardwareId, hardwareLabel }),
        });
        const parsed = await parseJsonSafe<{ token: string; staff: StaffMember; state: PublicRestaurantState; device: AuthorizedDevice }>(res);
        if (!parsed.ok || !parsed.data) {
          const err = parsed.errorText || 'Invalid pairing code.';
          pushToast('error', err);
          return { ok: false, error: err };
        }
        applyAuthenticatedSession(parsed.data.token, parsed.data.staff, parsed.data.state, parsed.data.device);
        setAuthStatus((prev) => ({
          ...prev,
          deviceStatus: 'approved',
          device: parsed.data!.device,
        }));
        pushToast('success', `Mobile Hardware Locked with ${parsed.data.staff.name} (${parsed.data.staff.role})!`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
      }
    },
    [applyAuthenticatedSession, pushToast]
  );

  const requestDeviceApproval = useCallback(
    async (
      staffIdentifier: string,
      deviceName: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { hardwareId, hardwareLabel } = await getHardwareSignature();
        const res = await fetch('/api/devices/request', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-Hardware-Id': hardwareId,
            'X-Hardware-Label': hardwareLabel,
          },
          body: JSON.stringify({ staffIdentifier, deviceName, hardwareId, hardwareLabel }),
        });
        const parsed = await parseJsonSafe<{ device: AuthorizedDevice }>(res);
        if (!parsed.ok || !parsed.data) {
          const err = parsed.errorText || 'Request failed.';
          pushToast('error', err);
          return { ok: false, error: err };
        }
        setAuthStatus((prev) => ({
          ...prev,
          deviceStatus: 'pending',
          device: parsed.data!.device,
        }));
        pushToast('info', 'Hardware approval request sent to Owner!');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
      }
    },
    [pushToast]
  );

  const switchStaff = useCallback(
    async (staffId: string, pin?: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { hardwareId, hardwareLabel } = await getHardwareSignature();
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Hardware-Id': hardwareId,
          'X-Hardware-Label': hardwareLabel,
        };
        if (tokenRef.current) {
          headers.Authorization = `Bearer ${tokenRef.current}`;
        }
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify({ staffId, pin }),
        });
        const parsed = await parseJsonSafe<{ token: string; staff: StaffMember; state: PublicRestaurantState }>(res);
        if (!parsed.ok || !parsed.data) {
          const err = parsed.errorText || 'Authentication failed.';
          pushToast('error', err);
          return { ok: false, error: err };
        }
        applyAuthenticatedSession(parsed.data.token, parsed.data.staff, parsed.data.state, null);
        pushToast('info', `Switched to ${parsed.data.staff.name} (${parsed.data.staff.role})`);
        return { ok: true };
      } catch {
        pushToast('error', 'Network error while switching staff profile.');
        return { ok: false, error: 'Network error' };
      }
    },
    [applyAuthenticatedSession, pushToast]
  );

  const logoutStaff = useCallback(
    async (forgetDevice = false) => {
      tokenRef.current = null;
      setActiveStaff(null);
      authenticateWs(null);
      if (forgetDevice) {
        setBoundDevice(null);
        try {
          await fetch('/api/auth/logout-device', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
          });
        } catch {
          // ignore
        }
      }
      await syncFromServer(false);
    },
    [authenticateWs, syncFromServer]
  );

  // Initial fetch + offline fallback
  useEffect(() => {
    syncFromServer(true);
  }, [syncFromServer]);

  // Listen to browser network changes
  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
      syncFromServer(false);
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      setConnected(false);
      setIsOfflineFallback(true);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncFromServer]);

  // WebSocket live connection with automatic backoff when running on Vercel Serverless
  useEffect(() => {
    let closedByCleanup = false;
    let openedOnce = false;

    function connect() {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setConnected(false);
        return;
      }
      if (wsFailedCountRef.current >= 2 && !openedOnce) {
        setConnected(false);
        return;
      }
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        openedOnce = true;
        wsFailedCountRef.current = 0;
        setConnected(true);
        setIsOfflineFallback(false);
        if (tokenRef.current) {
          try {
            ws.send(JSON.stringify({ type: 'auth', token: tokenRef.current }));
          } catch {
            // ignore
          }
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'device:revoked') {
            tokenRef.current = null;
            setActiveStaff(null);
            setBoundDevice(null);
            setAuthStatus((prev) => ({ ...prev, deviceStatus: 'revoked' }));
            pushToast('error', 'Device authorization was revoked by the Owner.');
          }
          if (msg.type === 'devices:updated' && !tokenRef.current) {
            fetchAuthStatusAndAutoUnlock();
          }
          if (msg.state) {
            applyServerStateSnapshot(msg.state);
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!openedOnce) {
          wsFailedCountRef.current += 1;
        }
        if (!closedByCleanup && (openedOnce || wsFailedCountRef.current < 2)) {
          reconnectTimer.current = window.setTimeout(connect, 2500);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [applyServerStateSnapshot, fetchAuthStatusAndAutoUnlock, pushToast]);

  // Smart Cloud HTTP Polling whenever WebSocket is unavailable (e.g., Vercel Serverless)
  useEffect(() => {
    if (connected || !browserOnline) {
      if (connected) setCloudPollLive(false);
      return;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollStateLightweight();
      }
    }, 1800);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void pollStateLightweight();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [browserOnline, connected, pollStateLightweight]);

  const retryConnection = useCallback(async (): Promise<boolean> => {
    setBrowserOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const ok = await syncFromServer(false);
    if (ok && (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN)) {
      try {
        wsRef.current?.close();
      } catch {
        // ignore
      }
    }
    return ok;
  }, [syncFromServer]);

  const apiCall = useCallback(
    async <T = Record<string, unknown>>(
      url: string,
      method: 'POST' | 'PATCH' | 'DELETE' = 'POST',
      body?: unknown,
      successMsg?: string
    ): Promise<{ ok: boolean; data?: T; error?: string }> => {
      try {
        const { hardwareId, hardwareLabel } = await getHardwareSignature();
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Hardware-Id': hardwareId,
          'X-Hardware-Label': hardwareLabel,
        };
        if (tokenRef.current) {
          headers.Authorization = `Bearer ${tokenRef.current}`;
        }
        const reqTableId =
          body && typeof body === 'object'
            ? String(
                (body as Record<string, unknown>).tableId ||
                  (body as Record<string, unknown>).tableA ||
                  ''
              ).trim()
            : '';
        if (reqTableId && guestTokensRef.current[reqTableId]) {
          headers['X-Guest-Token'] = guestTokensRef.current[reqTableId];
        }
        const res = await fetch(url, {
          method,
          credentials: 'same-origin',
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const parsed = await parseJsonSafe<T & { error?: string; code?: string; state?: PublicRestaurantState }>(res);
        if (!parsed.ok || !parsed.data) {
          if (res.status === 401 && tokenRef.current) {
            tokenRef.current = null;
            setActiveStaff(null);
            setBoundDevice(null);
            void fetchAuthStatusAndAutoUnlock();
          }
          if (res.status === 403 && parsed.data?.code === 'SESSION_LOCKED' && reqTableId) {
            delete guestTokensRef.current[reqTableId];
          }
          const errMsg = parsed.errorText || 'Action failed.';
          pushToast('error', errMsg);
          return { ok: false, error: errMsg };
        }
        const data = parsed.data;
        if (data.state) {
          inspectLiveTransitions(data.state);
          setState(data.state);
          saveGuestOfflineCache(data.state);
          setIsOfflineFallback(false);
        }
        if (successMsg) {
          pushToast('success', successMsg);
        }
        return { ok: true, data };
      } catch {
        setIsOfflineFallback(true);
        pushToast('error', 'No Internet / WiFi. Please connect to send live.');
        return { ok: false, error: 'Network error' };
      }
    },
    [inspectLiveTransitions, pushToast]
  );

  const permissions = useMemo(() => {
    if (!state || !activeStaff) return new Set<Permission>();
    return new Set<Permission>(state.rolePermissions[activeStaff.role] || []);
  }, [state, activeStaff]);

  const hasPermission = useCallback(
    (perm: Permission) => {
      if (perm === 'rbac:manage') {
        return Boolean(activeStaff && activeStaff.id === 'st-owner' && activeStaff.role === 'owner');
      }
      return permissions.has(perm);
    },
    [permissions, activeStaff]
  );

  const isPrimaryOwner = Boolean(
    activeStaff && activeStaff.id === 'st-owner' && activeStaff.role === 'owner'
  );

  const isLiveConnected = connected || (cloudPollLive && browserOnline && !isOfflineFallback);
  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return {
    state,
    connected: isLiveConnected,
    browserOnline,
    isOfflineFallback,
    loading,
    error,
    activeStaff,
    boundDevice,
    authStatus,
    isPrimaryOwner,
    hasPermission,
    claimAdminPasscode,
    loginAsOwner,
    unlockApprovedDevice,
    pairDeviceWithCode,
    requestDeviceApproval,
    switchStaff,
    logoutStaff,
    retryConnection,
    apiCall,
    toasts,
    pushToast,
    notifications,
    unreadNotificationCount,
    soundEnabled,
    toggleSound,
    browserNotifPermission,
    requestBrowserNotifPermission,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    setGuestTokenForTable,
  };
}
