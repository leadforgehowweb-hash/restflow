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

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export interface AuthBootstrapStatus {
  adminPasscodeConfigured: boolean;
  strictDeviceLock: boolean;
  deviceStatus: 'none' | 'pending' | 'approved' | 'revoked';
  device: AuthorizedDevice | null;
  staffHasPin: boolean;
}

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

  // Bearer session token stays strictly in React memory (never persisted to localStorage)
  const tokenRef = useRef<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<number | null>(null);
  const wsFailedCountRef = useRef(0);
  const prevInvSnapshotRef = useRef<Map<string, number> | null>(null);

  const pushToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const playLowStockBeep = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.setValueAtTime(587, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      osc.onended = () => ctx.close().catch(() => undefined);
    } catch {
      // ignore audio autoplay restrictions
    }
  }, []);

  const inspectLowStockTransitions = useCallback(
    (nextState: PublicRestaurantState) => {
      if (!tokenRef.current || !Array.isArray(nextState.inventory) || nextState.inventory.length === 0) {
        return;
      }
      const prevMap = prevInvSnapshotRef.current;
      const nextMap = new Map<string, number>();
      let alerted = false;
      for (const item of nextState.inventory) {
        nextMap.set(item.id, item.quantity);
        if (prevMap && prevMap.has(item.id)) {
          const prevQty = prevMap.get(item.id)!;
          if (prevQty > 0 && item.quantity <= 0) {
            pushToast('error', `OUT OF STOCK: ${item.name} khatam ho gaya! (0 ${item.unit})`);
            alerted = true;
          } else if (prevQty > item.parLevel && item.quantity > 0 && item.quantity <= item.parLevel) {
            pushToast(
              'info',
              `LOW STOCK ALERT: ${item.name} khatam hone wala hai (${item.quantity} ${item.unit} bacha, limit ${item.parLevel} ${item.unit})`
            );
            alerted = true;
          }
        }
      }
      prevInvSnapshotRef.current = nextMap;
      if (alerted) {
        playLowStockBeep();
      }
    },
    [playLowStockBeep, pushToast]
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
      const res = await fetch('/api/auth/status', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) return;
      const statusData: AuthBootstrapStatus = await res.json();
      setAuthStatus(statusData);

      // If this mobile phone has an Owner-approved device cookie and doesn't require an extra PIN,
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
          },
          body: JSON.stringify({}),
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
      inspectLowStockTransitions(data);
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
    [inspectLowStockTransitions]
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
        const res = await fetch('/api/auth/device-session', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({ pin }),
        });
        const parsed = await parseJsonSafe<{ token: string; staff: StaffMember; state: PublicRestaurantState; device: AuthorizedDevice }>(res);
        if (!parsed.ok || !parsed.data) {
          const err = parsed.errorText || 'Unable to unlock device.';
          pushToast('error', err);
          return { ok: false, error: err };
        }
        applyAuthenticatedSession(parsed.data.token, parsed.data.staff, parsed.data.state, parsed.data.device);
        pushToast('success', `Unlocked: ${parsed.data.staff.name} (${parsed.data.staff.role})`);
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
        const res = await fetch('/api/devices/pair', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({ code, deviceName }),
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
        pushToast('success', `Mobile paired with ${parsed.data.staff.name} (${parsed.data.staff.role})!`);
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
        const res = await fetch('/api/devices/request', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({ staffIdentifier, deviceName }),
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
        pushToast('info', 'Approval request sent to Owner!');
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
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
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
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        };
        if (tokenRef.current) {
          headers.Authorization = `Bearer ${tokenRef.current}`;
        }
        const res = await fetch(url, {
          method,
          credentials: 'same-origin',
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const parsed = await parseJsonSafe<T & { error?: string; state?: PublicRestaurantState }>(res);
        if (!parsed.ok || !parsed.data) {
          if (res.status === 401 && tokenRef.current) {
            tokenRef.current = null;
            setActiveStaff(null);
          }
          const errMsg = parsed.errorText || 'Action failed.';
          pushToast('error', errMsg);
          return { ok: false, error: errMsg };
        }
        const data = parsed.data;
        if (data.state) {
          inspectLowStockTransitions(data.state);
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
    [inspectLowStockTransitions, pushToast]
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
  };
}
