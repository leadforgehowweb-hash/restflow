import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Battery,
  Bell,
  BellRing,
  CakeSlice,
  Check,
  CheckCheck,
  Coffee,
  CreditCard,
  Flame,
  Gamepad2,
  Home,
  KeyRound,
  Lock,
  MessageSquare,
  RefreshCw,
  Send,
  ShoppingBag,
  Signal,
  Star,
  Tag,
  Utensils,
  UtensilsCrossed,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ApiCallFn } from '../types/api';
import {
  MenuCategory,
  MenuItem,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PortionSize,
  PromoDeal,
  PublicRestaurantState,
} from '../types/restaurant';
import { playAlertChime, sendBrowserNotification } from '../utils/soundAlerts';
import {
  GuestLangMode,
  URDU_DISHES,
  URDU_ZONES,
  bi,
} from '../utils/urduGuestCopy';
import type { ToastTone } from './layout/ToastStack';
import { GuestHomeTab } from './guest/GuestHomeTab';
import { GuestLockScreen } from './guest/GuestLockScreen';
import { GuestMenuTab } from './guest/GuestMenuTab';
import { GuestPayTab } from './guest/GuestPayTab';
import { GuestReviewHubTab } from './guest/GuestReviewHubTab';
import { GuestCartSheet, GuestWifiSheet } from './guest/GuestSheetsModal';
import { GuestWaiterTab } from './guest/GuestWaiterTab';
import { GuestZoneTab } from './guest/GuestZoneTab';
import {
  CartEntry,
  GuestTab,
  MainCategoryDef,
  PendingOfflineOrder,
} from './guest/types';

interface GuestMobileViewProps {
  state: PublicRestaurantState;
  tableId: string;
  onChangeTable: (tableId: string) => void;
  apiCall: ApiCallFn;
  phoneFrame?: boolean;
  browserOnline?: boolean;
  connected?: boolean;
  isOfflineFallback?: boolean;
  onRetryConnection?: () => Promise<boolean>;
  pushToast?: (tone: ToastTone, text: string) => void;
  soundEnabled?: boolean;
  onOpenStaffLogin?: () => void;
  setGuestTokenForTable?: (tableId: string, token: string | null) => void;
}

export const GuestMobileView: React.FC<GuestMobileViewProps> = ({
  state,
  tableId,
  onChangeTable,
  apiCall,
  phoneFrame = false,
  browserOnline = true,
  isOfflineFallback = false,
  onRetryConnection,
  pushToast,
  soundEnabled = true,
  onOpenStaffLogin,
  setGuestTokenForTable,
}) => {
  const [lang, setLang] = useState<GuestLangMode>('bilingual');
  const [activeTab, setActiveTab] = useState<GuestTab>('home');
  const [category, setCategory] = useState<'All' | 'Deals' | MenuCategory>('All');
  const [subCategory, setSubCategory] = useState<string>('All');
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, PortionSize>>({});
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Offline & WiFi / Internet connection state
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [connectPromptOpen, setConnectPromptOpen] = useState(false);
  const [wifiPassInput, setWifiPassInput] = useState('');
  const [wifiAuthMessage, setWifiAuthMessage] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [checkingNet, setCheckingNet] = useState(false);
  const [pendingOrders, setPendingOrders] = useState<PendingOfflineOrder[]>(() => {
    try {
      const raw = window.localStorage.getItem('websoln_pending_guest_orders_v1');
      return raw ? (JSON.parse(raw) as PendingOfflineOrder[]) : [];
    } catch {
      return [];
    }
  });

  // Guest Zone state
  const [wifiCopied, setWifiCopied] = useState(false);
  const [gameMode, setGameMode] = useState<'pvp_tables' | 'vs_bot'>('vs_bot');
  const [opponentTable, setOpponentTable] = useState('T3');
  const [playerSymbol, setPlayerSymbol] = useState<'X' | 'O'>('X');

  // Call Waiter & Waiter Review state
  const [waiterReason, setWaiterReason] = useState('Need water / cutlery');
  const [nowTick, setNowTick] = useState(Date.now());
  const [waiterReviewWaiterId, setWaiterReviewWaiterId] = useState('');
  const [waiterReviewRating, setWaiterReviewRating] = useState(5);
  const [waiterReviewComment, setWaiterReviewComment] = useState('');
  const [waiterReviewDone, setWaiterReviewDone] = useState<string | null>(null);
  const [submittingWaiterReview, setSubmittingWaiterReview] = useState(false);

  // Unified Review Hub
  const [includeRestRev, setIncludeRestRev] = useState(true);
  const [restRevRating, setRestRevRating] = useState(5);
  const [restRevComment, setRestRevComment] = useState('');
  const [restRevSuggestion, setRestRevSuggestion] = useState('');

  const [includeChefRev, setIncludeChefRev] = useState(true);
  const [chefRevId, setChefRevId] = useState('');
  const [chefRevDishId, setChefRevDishId] = useState('');
  const [chefRevRating, setChefRevRating] = useState(5);
  const [chefRevComment, setChefRevComment] = useState('');
  const [chefRevSuggestion, setChefRevSuggestion] = useState('');

  const [includeWaiterRev, setIncludeWaiterRev] = useState(true);
  const [unifiedWaiterSuggestion, setUnifiedWaiterSuggestion] = useState('');
  const [submittingUnifiedRev, setSubmittingUnifiedRev] = useState(false);
  const [unifiedRevDone, setUnifiedRevDone] = useState<string | null>(null);

  // Split & Pay state
  const [splitWays, setSplitWays] = useState(4);
  const [tipPct, setTipPct] = useState(10);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('JazzCash');
  const [paying, setPaying] = useState(false);
  const [latestPayment, setLatestPayment] = useState<PaymentRecord | null>(null);
  const [receiptEmail, setReceiptEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);

  // Table Session Anti-Troll Lock State
  const [sessionUnlocked, setSessionUnlocked] = useState<boolean>(phoneFrame);
  const [staffPreviewUnlocked, setStaffPreviewUnlocked] = useState<boolean>(false);
  const [staffPreviewManualBypass, setStaffPreviewManualBypass] = useState<boolean>(false);
  const [unlockedMeta, setUnlockedMeta] = useState<{ sessionId: string; epoch: number } | null>(null);
  const [sessionEndedNotice, setSessionEndedNotice] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const claimingApprovalRef = useRef(false);

  const effectiveOnline = browserOnline && !isOfflineFallback && !simulatedOffline;
  const seenGuestSessionKeyRef = useRef<string | null>(null);
  const seenGuestMsgIdsRef = useRef<Set<string>>(new Set());
  const prevOrderStatusMapRef = useRef<Map<string, OrderStatus>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'websoln_pending_guest_orders_v1',
        JSON.stringify(pendingOrders)
      );
    } catch {
      // ignore
    }
  }, [pendingOrders]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const table = useMemo(
    () => state.tables.find((t) => t.id === tableId) || state.tables[0],
    [state.tables, tableId]
  );

  const lockRequired = state.settings.requireTableSessionLock !== false;
  const currentEpoch = table.guestAccessEpoch ?? 1;

  // Verify cookie/session status with server on load and whenever table session/epoch changes
  useEffect(() => {
    let cancelled = false;
    const checkStatus = async () => {
      try {
        const res = await fetch(
          `/api/guest/session-status?tableId=${encodeURIComponent(table.id)}`,
          { cache: 'no-store', credentials: 'same-origin' }
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          unlocked: boolean;
          staffPreview: boolean;
          sessionId: string | null;
          accessEpoch: number;
        };
        if (cancelled) return;
        setStaffPreviewUnlocked(Boolean(data.staffPreview));
        if (phoneFrame && data.staffPreview) {
          setSessionUnlocked(true);
          return;
        }
        if (data.unlocked && data.sessionId) {
          setSessionUnlocked(true);
          setUnlockedMeta({ sessionId: data.sessionId, epoch: data.accessEpoch });
          setSessionEndedNotice(false);
        } else {
          setSessionUnlocked(false);
        }
      } catch {
        // offline fallback keeps current state
      }
    };
    void checkStatus();
    return () => {
      cancelled = true;
    };
  }, [table.id, table.currentSessionId, currentEpoch, table.status, table.guestAccessLocked, phoneFrame]);

  // Immediately lock standalone guest if staff frees table, clears bill, or rotates PIN/lock
  useEffect(() => {
    if (phoneFrame && (staffPreviewUnlocked || staffPreviewManualBypass)) return;
    if (!lockRequired) {
      const active = table.status !== 'free' && !table.guestAccessLocked;
      setSessionUnlocked(active);
      return;
    }
    if (table.status === 'free' || table.guestAccessLocked) {
      if (sessionUnlocked) {
        setSessionEndedNotice(true);
        setCart([]);
        setCartOpen(false);
        setGuestTokenForTable?.(table.id, null);
      }
      setSessionUnlocked(false);
      setUnlockedMeta(null);
      return;
    }
    if (
      unlockedMeta &&
      (unlockedMeta.sessionId !== table.currentSessionId || unlockedMeta.epoch !== currentEpoch)
    ) {
      setSessionUnlocked(false);
      setUnlockedMeta(null);
      setSessionEndedNotice(true);
      setCart([]);
      setCartOpen(false);
      setGuestTokenForTable?.(table.id, null);
    }
  }, [
    table.id,
    table.status,
    table.guestAccessLocked,
    table.currentSessionId,
    currentEpoch,
    lockRequired,
    phoneFrame,
    staffPreviewUnlocked,
    staffPreviewManualBypass,
    sessionUnlocked,
    unlockedMeta,
    setGuestTokenForTable,
  ]);

  // Auto-claim approved waiter activation request using our in-memory requestId
  useEffect(() => {
    if (
      !pendingRequestId ||
      claimingApprovalRef.current ||
      table.guestCheckInRequest?.status !== 'approved'
    ) {
      return;
    }
    claimingApprovalRef.current = true;
    void (async () => {
      const res = await apiCall<{
        guestToken: string;
        sessionId: string;
        accessEpoch: number;
      }>('/api/guest/claim-approved', 'POST', {
        tableId: table.id,
        requestId: pendingRequestId,
      });
      claimingApprovalRef.current = false;
      if (res.ok && res.data?.guestToken) {
        setGuestTokenForTable?.(table.id, res.data.guestToken);
        setUnlockedMeta({ sessionId: res.data.sessionId, epoch: res.data.accessEpoch });
        setSessionUnlocked(true);
        setSessionEndedNotice(false);
        setPendingRequestId(null);
        playAlertChime('ready', soundEnabled);
        pushToast?.('success', `${table.label} activated! You can order now.`);
      } else {
        setPendingRequestId(null);
      }
    })();
  }, [
    pendingRequestId,
    table.id,
    table.label,
    table.guestCheckInRequest?.status,
    apiCall,
    setGuestTokenForTable,
    soundEnabled,
    pushToast,
  ]);

  const isGuestLocked =
    !(phoneFrame && (staffPreviewUnlocked || staffPreviewManualBypass)) &&
    !sessionUnlocked &&
    !latestPayment;

  const waiterOptions = useMemo(() => {
    const list = state.staff.filter((s) => s.role === 'waiter' || s.role === 'manager');
    return list.length > 0 ? list : state.staff;
  }, [state.staff]);

  const chefOptions = useMemo(
    () => state.staff.filter((s) => s.role === 'chef'),
    [state.staff]
  );

  useEffect(() => {
    if (chefOptions.length > 0 && !chefRevId) {
      const firstChef = chefOptions[0];
      setChefRevId(firstChef.id);
      const firstDish = state.menu.find((m) => m.chefId === firstChef.id);
      if (firstDish) setChefRevDishId(firstDish.id);
    }
  }, [chefOptions, chefRevId, state.menu]);

  useEffect(() => {
    const preferred =
      table.waiterCall.arrivedByStaffId ||
      table.assignedWaiterId ||
      waiterOptions.find((w) => w.role === 'waiter')?.id ||
      waiterOptions[0]?.id ||
      '';
    if (preferred && !waiterReviewWaiterId) {
      setWaiterReviewWaiterId(preferred);
    }
  }, [table.waiterCall.arrivedByStaffId, table.assignedWaiterId, waiterOptions, waiterReviewWaiterId]);

  const currency = state.settings.currency;

  const activeOrders = useMemo(
    () =>
      state.orders.filter(
        (o) =>
          o.tableId === table.id &&
          o.sessionId === table.currentSessionId &&
          o.status !== 'rejected'
      ),
    [state.orders, table.id, table.currentSessionId]
  );

  const sessionOrdersAll = useMemo(
    () =>
      state.orders.filter(
        (o) => o.tableId === table.id && o.sessionId === table.currentSessionId
      ),
    [state.orders, table.id, table.currentSessionId]
  );

  const tableMessages = useMemo(
    () =>
      (state.guestMessages || []).filter(
        (m) => m.tableId === table.id && m.sessionId === table.currentSessionId
      ),
    [state.guestMessages, table.id, table.currentSessionId]
  );

  const unreadTableMessages = useMemo(
    () => tableMessages.filter((m) => !m.readByGuest),
    [tableMessages]
  );

  // Live sound + toast notification for incoming personal messages & order updates
  useEffect(() => {
    const sessionKey = `${table.id}:${table.currentSessionId}`;
    if (seenGuestSessionKeyRef.current !== sessionKey) {
      seenGuestSessionKeyRef.current = sessionKey;
      seenGuestMsgIdsRef.current = new Set(tableMessages.map((m) => m.id));
      prevOrderStatusMapRef.current = new Map(sessionOrdersAll.map((o) => [o.id, o.status]));
      return;
    }

    for (const m of tableMessages) {
      if (!seenGuestMsgIdsRef.current.has(m.id)) {
        seenGuestMsgIdsRef.current.add(m.id);
        playAlertChime('message', soundEnabled);
        pushToast?.('mobile', `💬 ${m.senderName}: ${m.message}`);
        sendBrowserNotification(
          `${state.settings.restaurantName} · ${table.label}`,
          `${m.senderName}: ${m.message}`,
          `gmsg-${m.id}`
        );
      }
    }

    const nextMap = new Map<string, OrderStatus>();
    for (const ord of sessionOrdersAll) {
      nextMap.set(ord.id, ord.status);
      const prevStatus = prevOrderStatusMapRef.current.get(ord.id);
      if (prevStatus && prevStatus !== ord.status) {
        if (ord.status === 'in_kitchen') {
          playAlertChime('message', soundEnabled);
          pushToast?.('info', `Order ${ord.orderNumber} is cooking now`);
        } else if (ord.status === 'ready') {
          playAlertChime('ready', soundEnabled);
          pushToast?.('success', `Order ${ord.orderNumber} is ready!`);
          sendBrowserNotification(
            `${table.label} · Order ${ord.orderNumber} Ready`,
            'Your food is ready and being served!',
            `gready-${ord.id}`
          );
        } else if (ord.status === 'served') {
          playAlertChime('message', soundEnabled);
          pushToast?.('success', `Order ${ord.orderNumber} served`);
        } else if (ord.status === 'rejected') {
          playAlertChime('urgent', soundEnabled);
          pushToast?.('error', `Order ${ord.orderNumber} declined — staff assisting`);
        }
      }
    }
    prevOrderStatusMapRef.current = nextMap;
  }, [
    table.id,
    table.currentSessionId,
    table.label,
    tableMessages,
    sessionOrdersAll,
    soundEnabled,
    pushToast,
    state.settings.restaurantName,
  ]);

  const activeDeals = useMemo(
    () => (state.deals || []).filter((d) => d.active),
    [state.deals]
  );

  const filteredDeals = useMemo(() => {
    if (!menuSearch.trim()) return activeDeals;
    const q = menuSearch.toLowerCase();
    return activeDeals.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        (d.urduTitle || '').includes(menuSearch) ||
        (d.urduDescription || '').includes(menuSearch)
    );
  }, [activeDeals, menuSearch]);

  const subCategories = useMemo(() => {
    if (category === 'Deals') return ['All'];
    const set = new Set<string>();
    for (const item of state.menu) {
      if (category === 'All' || item.category === category) {
        if (item.subCategory) set.add(item.subCategory);
      }
    }
    return ['All', ...Array.from(set)];
  }, [state.menu, category]);

  const filteredMenu = useMemo(() => {
    if (category === 'Deals') {
      return state.menu.filter((item) => Boolean(item.deal));
    }
    return state.menu.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (subCategory !== 'All' && (item.subCategory || 'General') !== subCategory) {
        return false;
      }
      if (menuSearch.trim()) {
        const q = menuSearch.toLowerCase();
        const urName = URDU_DISHES[item.id]?.name || '';
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          urName.includes(menuSearch) ||
          (item.subCategory || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.menu, category, subCategory, menuSearch]);

  const groupedBySubCategory = useMemo(() => {
    const groups: Record<string, MenuItem[]> = {};
    for (const item of filteredMenu) {
      const sub = item.subCategory || item.category;
      if (!groups[sub]) groups[sub] = [];
      groups[sub].push(item);
    }
    return Object.entries(groups);
  }, [filteredMenu]);

  const getSize = (item: MenuItem): PortionSize => selectedSizes[item.id] || 'M';

  const getCartQty = (menuItemId: string, size: PortionSize) => {
    const found = cart.find((c) => c.key === `${menuItemId}-${size}`);
    return found ? found.qty : 0;
  };

  const addToCart = (item: MenuItem) => {
    if (!item.available) return;
    const size = getSize(item);
    const key = `${item.id}-${size}`;
    const unitPrice = item.sizes[size] ?? item.price;
    const discountPct = item.deal?.discountPct ?? 0;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          size,
          unitPrice,
          discountPct,
          qty: 1,
        },
      ];
    });
  };

  const addDealToCart = (deal: PromoDeal) => {
    if (!deal.active) return;
    const key = `deal-${deal.id}`;
    const pct =
      deal.originalPrice > deal.dealPrice
        ? Math.round(((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100)
        : 0;
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          key,
          dealId: deal.id,
          name: deal.title,
          urduName: deal.urduTitle,
          size: 'M',
          unitPrice: Math.max(deal.originalPrice, deal.dealPrice),
          dealNetPrice: deal.dealPrice,
          discountPct: pct,
          qty: 1,
        },
      ];
    });
  };

  const getDealCartQty = (dealId: string) => {
    const found = cart.find((c) => c.key === `deal-${dealId}`);
    return found ? found.qty : 0;
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartSummary = useMemo(() => {
    let count = 0;
    let grossSubtotal = 0;
    let discountTotal = 0;
    let total = 0;
    for (const item of cart) {
      count += item.qty;
      const gross = item.unitPrice * item.qty;
      const lineNet =
        item.dealNetPrice !== undefined
          ? item.dealNetPrice * item.qty
          : gross - Math.round((gross * item.discountPct) / 100);
      const disc = Math.max(0, gross - lineNet);
      grossSubtotal += gross;
      discountTotal += disc;
      total += lineNet;
    }
    return { count, grossSubtotal, discountTotal, total };
  }, [cart]);

  const flushPendingOrders = useCallback(async () => {
    if (isGuestLocked) return;
    const forTable = pendingOrders.filter((p) => p.tableId === table.id);
    if (forTable.length === 0) return;

    const sentIds: string[] = [];
    for (const pending of forTable) {
      const res = await apiCall(
        '/api/guest/orders',
        'POST',
        {
          tableId: pending.tableId,
          items: pending.items.map((c) =>
            c.dealId
              ? { dealId: c.dealId, qty: c.qty }
              : { menuItemId: c.menuItemId, size: c.size, qty: c.qty }
          ),
        },
        `Saved order sent from ${table.label}`
      );
      if (res.ok) {
        sentIds.push(pending.id);
      } else {
        break;
      }
    }
    if (sentIds.length > 0) {
      setPendingOrders((prev) => prev.filter((p) => !sentIds.includes(p.id)));
      setConnectPromptOpen(false);
    }
  }, [apiCall, isGuestLocked, pendingOrders, table.id, table.label]);

  useEffect(() => {
    if (!isGuestLocked && effectiveOnline && pendingOrders.some((p) => p.tableId === table.id)) {
      flushPendingOrders();
    }
  }, [effectiveOnline, flushPendingOrders, isGuestLocked, pendingOrders, table.id]);

  const handleSendOrder = async () => {
    if (cart.length === 0 || submittingOrder) return;

    if (!effectiveOnline) {
      const saved: PendingOfflineOrder = {
        id: `q-${Date.now()}`,
        tableId: table.id,
        items: cart,
        total: cartSummary.total,
        createdAt: Date.now(),
      };
      setPendingOrders((prev) => [...prev, saved]);
      setCart([]);
      setCartOpen(false);
      setWifiAuthMessage(null);
      setConnectPromptOpen(true);
      return;
    }

    setSubmittingOrder(true);
    const res = await apiCall(
      '/api/guest/orders',
      'POST',
      {
        tableId: table.id,
        items: cart.map((c) =>
          c.dealId
            ? { dealId: c.dealId, qty: c.qty }
            : { menuItemId: c.menuItemId, size: c.size, qty: c.qty }
        ),
      },
      `Order sent from ${table.label}!`
    );
    setSubmittingOrder(false);
    if (res.ok) {
      setCart([]);
      setCartOpen(false);
    } else {
      const saved: PendingOfflineOrder = {
        id: `q-${Date.now()}`,
        tableId: table.id,
        items: cart,
        total: cartSummary.total,
        createdAt: Date.now(),
      };
      setPendingOrders((prev) => [...prev, saved]);
      setCart([]);
      setCartOpen(false);
      setConnectPromptOpen(true);
    }
  };

  const handleRetryInternet = async () => {
    setCheckingNet(true);
    setWifiAuthMessage(null);
    let ok = browserOnline && !isOfflineFallback;
    if (onRetryConnection) {
      ok = await onRetryConnection();
    }
    if (ok) {
      setSimulatedOffline(false);
      setWifiAuthMessage({
        tone: 'ok',
        text: bi(lang, 'Connected! Syncing live.', 'انٹرنیٹ کنیکٹ ہو گیا!'),
      });
    } else {
      setWifiAuthMessage({
        tone: 'err',
        text: bi(
          lang,
          'Still offline. Enable Mobile Data or connect WiFi.',
          'انٹرنیٹ بند ہے۔ موبائل ڈیٹا یا وائی فائی آن کریں۔'
        ),
      });
    }
    setCheckingNet(false);
  };

  const handleConnectWithWifiPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const entered = wifiPassInput.trim();
    if (!entered) {
      setWifiAuthMessage({
        tone: 'err',
        text: bi(lang, 'Enter WiFi password.', 'وائی فائی پاسورڈ لکھیں۔'),
      });
      return;
    }
    if (entered !== state.settings.wifiPassword) {
      setWifiAuthMessage({
        tone: 'err',
        text: bi(
          lang,
          `Incorrect password. Try ${state.settings.wifiPassword}`,
          `غلط پاسورڈ۔ درست پاسورڈ: ${state.settings.wifiPassword}`
        ),
      });
      return;
    }

    setCheckingNet(true);
    setSimulatedOffline(false);
    if (onRetryConnection) {
      await onRetryConnection();
    }
    setCheckingNet(false);
    setWifiAuthMessage({
      tone: 'ok',
      text: bi(lang, 'Connected to restaurant WiFi!', 'وائی فائی کنیکٹ ہو گیا!'),
    });
  };

  const handleCopyWifi = async () => {
    try {
      await navigator.clipboard.writeText(state.settings.wifiPassword);
    } catch {
      // ignore
    }
    setWifiCopied(true);
    setTimeout(() => setWifiCopied(false), 2000);
  };

  const wifiQrValue = `WIFI:T:WPA;S:${state.settings.wifiSsid};P:${state.settings.wifiPassword};;`;
  const tablePendingOrders = useMemo(
    () => pendingOrders.filter((p) => p.tableId === table.id),
    [pendingOrders, table.id]
  );

  const gameRoomId = useMemo(() => {
    if (gameMode === 'vs_bot') return `${table.id}-BOT`;
    const pair = [table.id, opponentTable].sort();
    return `${pair[0]}-${pair[1]}`;
  }, [gameMode, table.id, opponentTable]);

  const activeGame = state.games[gameRoomId] || {
    id: gameRoomId,
    roomLabel:
      gameMode === 'vs_bot'
        ? `${table.label} vs House Bot`
        : `${table.id} vs ${opponentTable}`,
    tableA: table.id,
    tableB: gameMode === 'vs_bot' ? 'BOT' : opponentTable,
    board: Array(9).fill(null),
    turn: 'X' as const,
    winner: null,
    mode: gameMode,
    updatedAt: Date.now(),
  };

  const handleGameCell = async (idx: number) => {
    if (activeGame.winner || activeGame.board[idx] !== null) return;
    const sym = gameMode === 'vs_bot' ? 'X' : playerSymbol;
    await apiCall('/api/guest/game/move', 'POST', {
      tableId: table.id,
      roomId: gameRoomId,
      index: idx,
      symbol: sym,
      mode: gameMode,
      tableA: table.id,
      tableB: opponentTable,
    });
  };

  const handleResetGame = async () => {
    await apiCall('/api/guest/game/reset', 'POST', {
      tableId: table.id,
      roomId: gameRoomId,
      mode: gameMode,
      tableA: table.id,
      tableB: opponentTable,
    });
  };

  const billItems = useMemo(() => {
    const list: { menuItemId: string; name: string; size: PortionSize; qty: number; lineTotal: number }[] = [];
    for (const order of activeOrders) {
      for (const item of order.items) {
        list.push({
          menuItemId: item.menuItemId,
          name: item.name,
          size: item.size,
          qty: item.qty,
          lineTotal: item.lineTotal,
        });
      }
    }
    return list;
  }, [activeOrders]);

  const billSubtotal = useMemo(
    () => activeOrders.reduce((acc, o) => acc + o.total, 0),
    [activeOrders]
  );
  const tipAmount = Math.round((billSubtotal * tipPct) / 100);
  const billGrandTotal = billSubtotal + tipAmount;
  const perPersonAmount = Math.ceil(billGrandTotal / Math.max(1, splitWays));

  const handlePayBill = async () => {
    if (billSubtotal <= 0 || paying) return;
    setPaying(true);
    const res = await apiCall<{ payment: PaymentRecord }>(
      '/api/guest/pay',
      'POST',
      {
        tableId: table.id,
        tipPct,
        splitWays,
        method: payMethod,
      },
      `Bill paid via ${payMethod}.`
    );
    setPaying(false);
    if (res.ok && res.data?.payment) {
      setLatestPayment(res.data.payment);
      setEmailSent(false);
      setReviewSubmitted(false);
    }
  };

  const waiterWaitElapsed = table.waiterCall.requestedAt
    ? Math.max(0, Math.floor((nowTick - table.waiterCall.requestedAt) / 1000))
    : 0;
  const formatElapsed = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const rewardPct = Math.min(
    100,
    Math.round((table.rewards.points / table.rewards.nextRewardAt) * 100)
  );

  const mainCategories: MainCategoryDef[] = [
    { id: 'All', label: 'All', icon: UtensilsCrossed },
    { id: 'Deals', label: 'Deals', icon: Tag },
    { id: 'Starters', label: 'Starters', icon: Flame },
    { id: 'Mains', label: 'Mains', icon: Utensils },
    { id: 'Desserts', label: 'Desserts', icon: CakeSlice },
    { id: 'Drinks', label: 'Drinks', icon: Coffee },
  ];

  const selectMainCategory = (cat: 'All' | 'Deals' | MenuCategory) => {
    setCategory(cat);
    setSubCategory('All');
    setActiveTab('menu');
  };

  const currentTimeStr = new Date(nowTick).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isUrOnly = lang === 'ur';
  const urZone = URDU_ZONES[table.zone] || table.zone;

  const shellContent = (
    <div
      dir={isUrOnly ? 'rtl' : 'ltr'}
      className={`flex flex-col h-full bg-[#F7F5F2] text-stone-900 relative overflow-hidden ${
        isUrOnly ? 'guest-ur-mode' : ''
      }`}
    >
      {/* Decorative Simulator Status Bar — ONLY shown inside desktop phoneFrame preview */}
      {phoneFrame && (
        <div
          dir="ltr"
          className="px-4 pt-2 pb-1 bg-white flex items-center justify-between text-[11px] font-semibold text-stone-700 shrink-0"
        >
          <div className="flex items-center gap-1.5">
            <span className="font-mono">{currentTimeStr}</span>
            <button
              type="button"
              onClick={() => setSimulatedOffline((v) => !v)}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                simulatedOffline
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
              title="Toggle offline preview"
            >
              {simulatedOffline ? 'Offline Test' : 'Online'}
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-stone-600">
            {effectiveOnline ? (
              <>
                <Signal className="w-3 h-3 text-emerald-600" />
                <Wifi className="w-3 h-3 text-emerald-600" />
              </>
            ) : (
              <WifiOff className="w-3 h-3 text-amber-600" />
            )}
            <Battery className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      {/* Clean Native Top App Bar */}
      <header className="px-3.5 h-14 bg-white/95 backdrop-blur-md border-b border-stone-200/80 flex items-center justify-between gap-2 shrink-0 z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logohowweb.webp"
            alt={state.settings.brandName}
            className="w-9 h-9 rounded-xl object-cover border border-stone-200 bg-black shrink-0 shadow-xs"
          />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-stone-900 truncate leading-tight">
              {isUrOnly ? 'اسپائس گارڈن' : state.settings.restaurantName}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-stone-500 mt-0.5 truncate">
              <span className="font-semibold text-[#8B1E3F]">
                {isUrOnly ? `ٹیبل ${table.number}` : `Table ${table.number}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{isUrOnly ? urZone : table.zone}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
          <div className="inline-flex bg-stone-100 p-0.5 rounded-xl text-[11px] font-bold">
            {(
              [
                { id: 'en', label: 'EN', cls: '' },
                { id: 'ur', label: 'اردو', cls: 'font-urdu leading-none pt-0.5' },
                { id: 'bilingual', label: 'EN+اردو', cls: '' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLang(opt.id)}
                className={`px-2 py-1 rounded-lg transition-all ${opt.cls} ${
                  lang === opt.id
                    ? 'bg-white text-[#8B1E3F] shadow-xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMessagesOpen((v) => !v)}
            className={`relative w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              unreadTableMessages.length > 0
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
            aria-label="Open messages and alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadTableMessages.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-mono font-extrabold flex items-center justify-center">
                {unreadTableMessages.length}
              </span>
            )}
          </button>

          {phoneFrame && (
            <select
              aria-label="Switch table"
              value={table.id}
              onChange={(e) => {
                setLatestPayment(null);
                setPendingRequestId(null);
                setSessionEndedNotice(false);
                onChangeTable(e.target.value);
              }}
              className="h-9 text-xs font-bold bg-stone-100 border border-stone-200/80 rounded-xl px-2 text-stone-800 max-w-[68px] focus:outline-none"
            >
              {Array.from(new Set(state.tables.map((t) => t.zone))).map((zone) => (
                <optgroup key={zone} label={zone}>
                  {state.tables
                    .filter((t) => t.zone === zone)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          )}

          {onOpenStaffLogin && (
            <button
              type="button"
              onClick={onOpenStaffLogin}
              className="w-9 h-9 rounded-xl bg-stone-100 text-stone-500 hover:text-[#8B1E3F] flex items-center justify-center"
              title="Staff Login"
              aria-label="Staff Login"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Scrollable App Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 no-scrollbar">
        {isGuestLocked ? (
          <GuestLockScreen
            state={state}
            table={table}
            lang={lang}
            sessionEndedNotice={sessionEndedNotice}
            pendingRequestId={pendingRequestId}
            onSetPendingRequestId={setPendingRequestId}
            onUnlockSuccess={(guestToken, sessionId, accessEpoch) => {
              setGuestTokenForTable?.(table.id, guestToken);
              setUnlockedMeta({ sessionId, epoch: accessEpoch });
              setSessionUnlocked(true);
              setSessionEndedNotice(false);
              setPendingRequestId(null);
              playAlertChime('ready', soundEnabled);
            }}
            apiCall={apiCall}
            isStaffPreview={Boolean(phoneFrame || staffPreviewUnlocked)}
            onOpenStaffPreviewUnlock={
              phoneFrame ? () => setStaffPreviewManualBypass(true) : undefined
            }
          />
        ) : (
          <>
        {/* Live Personal Messages Banner from Restaurant Staff */}
        {unreadTableMessages.length > 0 && (
          <div className="bg-blue-50 border border-blue-300 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-950">
                <MessageSquare className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  {bi(lang, 'Staff Message', 'اسٹاف کا پیغام')}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                {unreadTableMessages.length}
              </span>
            </div>

            <div className="space-y-2">
              {unreadTableMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="bg-white rounded-xl p-3 border border-blue-100 space-y-1"
                >
                  <div className="text-xs font-semibold text-stone-900 leading-relaxed">
                    {msg.message}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-blue-700">
                    <span>
                      {msg.senderName}
                      {msg.orderNumber ? ` · ${msg.orderNumber}` : ''}
                    </span>
                    <span className="font-mono">
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                apiCall(
                  '/api/guest/messages/read',
                  'POST',
                  { tableId: table.id },
                  'Message acknowledged.'
                )
              }
              className="w-full min-h-[42px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{bi(lang, 'OK, Got It', 'ٹھیک ہے')}</span>
            </button>
          </div>
        )}

        {/* Sleek Live Order Status Strip */}
        {activeOrders.length > 0 && (
          <div className="bg-white border border-stone-200/80 rounded-2xl p-3 space-y-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between text-[11px] font-bold text-stone-800">
              <span>{bi(lang, 'Live Orders', 'لائیو آرڈرز')}</span>
              <span className="font-mono text-stone-400">{activeOrders.length}</span>
            </div>
            <div className="space-y-1.5">
              {activeOrders.slice(0, 3).map((ord) => {
                const statusInfo =
                  ord.status === 'pending_staff'
                    ? { label: bi(lang, 'Sent to Staff', 'اسٹاف کو بھیج دیا'), cls: 'bg-blue-50 text-blue-700' }
                    : ord.status === 'in_kitchen'
                    ? { label: bi(lang, 'Cooking Now', 'تیار ہو رہا ہے'), cls: 'bg-amber-50 text-amber-800' }
                    : ord.status === 'ready'
                    ? { label: bi(lang, 'Ready!', 'تیار ہے!'), cls: 'bg-emerald-50 text-emerald-700' }
                    : { label: bi(lang, 'Served', 'پیش کر دیا'), cls: 'bg-stone-100 text-stone-600' };
                return (
                  <div key={ord.id} className="flex items-center justify-between text-xs gap-2">
                    <span className="font-mono font-bold text-stone-700">{ord.orderNumber}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusInfo.cls}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Offline / WiFi Strip */}
        {!effectiveOnline && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
              <div className="text-xs font-bold text-amber-950 truncate">
                {bi(lang, 'Offline Mode', 'انٹرنیٹ بند ہے')}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setConnectPromptOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#8B1E3F] text-white text-[11px] font-bold inline-flex items-center gap-1"
              >
                <KeyRound className="w-3 h-3" />
                <span>{bi(lang, 'WiFi', 'وائی فائی')}</span>
              </button>
              <button
                type="button"
                onClick={handleRetryInternet}
                disabled={checkingNet}
                className="p-2 rounded-xl bg-white border border-amber-300 text-amber-900"
                aria-label="Retry internet"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingNet ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        )}

        {/* Waiter Arrival Verification Card */}
        {table.waiterCall.arrived &&
          table.waiterCall.guestConfirmed === null && (() => {
            const wName = table.waiterCall.arrivedByStaffName || 'Waiter';
            const wPhoto = table.waiterCall.arrivedByPhotoUrl;
            const initials = wName
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() || '')
              .join('');

            return (
              <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-3.5 space-y-3 shadow-xs">
                <div className="flex items-center gap-3">
                  {wPhoto ? (
                    <img
                      src={wPhoto}
                      alt={wName}
                      className="w-11 h-11 rounded-xl object-cover border border-emerald-300 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {initials || 'WT'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-emerald-950">
                      {bi(lang, `${wName} is on the way`, `${wName} آ رہے ہیں`)}
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      {bi(lang, 'Confirm when they reach your table', 'پہنچنے پر تصدیق کریں')}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await apiCall(
                        '/api/guest/waiter-confirm',
                        'POST',
                        { tableId: table.id, confirmed: true },
                        'Waiter arrival confirmed!'
                      );
                      if (res.ok) setActiveTab('waiter');
                    }}
                    className="min-h-[42px] rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{bi(lang, 'Arrived', 'آ گئے')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      apiCall(
                        '/api/guest/waiter-confirm',
                        'POST',
                        { tableId: table.id, confirmed: false },
                        'Waiter alerted again!'
                      )
                    }
                    className="min-h-[42px] rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{bi(lang, 'Not Yet', 'ابھی نہیں')}</span>
                  </button>
                </div>
              </div>
            );
          })()}

        {/* Pending Offline Orders Strip */}
        {tablePendingOrders.length > 0 && (
          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-sky-950">
                {bi(
                  lang,
                  `${tablePendingOrders.length} Saved Order`,
                  `${tablePendingOrders.length} محفوظ آرڈر`
                )}
              </div>
              <div className="text-[11px] font-mono text-sky-800">
                {currency}
                {tablePendingOrders.reduce((s, o) => s + o.total, 0)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConnectPromptOpen(true)}
              className="px-3 py-2 rounded-xl bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{bi(lang, 'Send', 'بھیجیں')}</span>
            </button>
          </div>
        )}

        {activeTab === 'home' && (
          <GuestHomeTab
            state={state}
            table={table}
            lang={lang}
            currency={currency}
            activeDeals={activeDeals}
            billSubtotal={billSubtotal}
            mainCategories={mainCategories}
            selectMainCategory={selectMainCategory}
            setActiveTab={setActiveTab}
            setConnectPromptOpen={setConnectPromptOpen}
            addDealToCart={addDealToCart}
            addToCart={addToCart}
          />
        )}

        {activeTab === 'menu' && (
          <GuestMenuTab
            lang={lang}
            currency={currency}
            menuSearch={menuSearch}
            setMenuSearch={setMenuSearch}
            category={category}
            setCategory={setCategory}
            subCategory={subCategory}
            setSubCategory={setSubCategory}
            mainCategories={mainCategories}
            subCategories={subCategories}
            filteredDeals={filteredDeals}
            groupedBySubCategory={groupedBySubCategory}
            getDealCartQty={getDealCartQty}
            addDealToCart={addDealToCart}
            updateCartQty={updateCartQty}
            getSize={getSize}
            setSelectedSizes={setSelectedSizes}
            getCartQty={getCartQty}
            addToCart={addToCart}
          />
        )}

        {activeTab === 'zone' && (
          <GuestZoneTab
            state={state}
            table={table}
            lang={lang}
            wifiCopied={wifiCopied}
            rewardPct={rewardPct}
            gameMode={gameMode}
            setGameMode={setGameMode}
            opponentTable={opponentTable}
            setOpponentTable={setOpponentTable}
            playerSymbol={playerSymbol}
            setPlayerSymbol={setPlayerSymbol}
            activeGame={activeGame}
            handleCopyWifi={handleCopyWifi}
            setConnectPromptOpen={setConnectPromptOpen}
            handleGameCell={handleGameCell}
            handleResetGame={handleResetGame}
            apiCall={apiCall}
          />
        )}

        {activeTab === 'waiter' && (
          <GuestWaiterTab
            table={table}
            lang={lang}
            waiterReason={waiterReason}
            setWaiterReason={setWaiterReason}
            waiterWaitElapsed={waiterWaitElapsed}
            formatElapsed={formatElapsed}
            waiterOptions={waiterOptions}
            waiterReviewWaiterId={waiterReviewWaiterId}
            setWaiterReviewWaiterId={setWaiterReviewWaiterId}
            waiterReviewRating={waiterReviewRating}
            setWaiterReviewRating={setWaiterReviewRating}
            waiterReviewComment={waiterReviewComment}
            setWaiterReviewComment={setWaiterReviewComment}
            waiterReviewDone={waiterReviewDone}
            setWaiterReviewDone={setWaiterReviewDone}
            submittingWaiterReview={submittingWaiterReview}
            setSubmittingWaiterReview={setSubmittingWaiterReview}
            apiCall={apiCall}
          />
        )}

        {activeTab === 'review' && (
          <GuestReviewHubTab
            state={state}
            table={table}
            lang={lang}
            chefOptions={chefOptions}
            waiterOptions={waiterOptions}
            includeRestRev={includeRestRev}
            setIncludeRestRev={setIncludeRestRev}
            restRevRating={restRevRating}
            setRestRevRating={setRestRevRating}
            restRevComment={restRevComment}
            setRestRevComment={setRestRevComment}
            restRevSuggestion={restRevSuggestion}
            setRestRevSuggestion={setRestRevSuggestion}
            includeChefRev={includeChefRev}
            setIncludeChefRev={setIncludeChefRev}
            chefRevId={chefRevId}
            setChefRevId={setChefRevId}
            chefRevDishId={chefRevDishId}
            setChefRevDishId={setChefRevDishId}
            chefRevRating={chefRevRating}
            setChefRevRating={setChefRevRating}
            chefRevComment={chefRevComment}
            setChefRevComment={setChefRevComment}
            chefRevSuggestion={chefRevSuggestion}
            setChefRevSuggestion={setChefRevSuggestion}
            includeWaiterRev={includeWaiterRev}
            setIncludeWaiterRev={setIncludeWaiterRev}
            waiterReviewWaiterId={waiterReviewWaiterId}
            setWaiterReviewWaiterId={setWaiterReviewWaiterId}
            waiterReviewRating={waiterReviewRating}
            setWaiterReviewRating={setWaiterReviewRating}
            waiterReviewComment={waiterReviewComment}
            setWaiterReviewComment={setWaiterReviewComment}
            unifiedWaiterSuggestion={unifiedWaiterSuggestion}
            setUnifiedWaiterSuggestion={setUnifiedWaiterSuggestion}
            submittingUnifiedRev={submittingUnifiedRev}
            setSubmittingUnifiedRev={setSubmittingUnifiedRev}
            unifiedRevDone={unifiedRevDone}
            setUnifiedRevDone={setUnifiedRevDone}
            apiCall={apiCall}
          />
        )}

        {activeTab === 'pay' && (
          <GuestPayTab
            table={table}
            lang={lang}
            currency={currency}
            latestPayment={latestPayment}
            receiptEmail={receiptEmail}
            setReceiptEmail={setReceiptEmail}
            emailSent={emailSent}
            setEmailSent={setEmailSent}
            reviewSubmitted={reviewSubmitted}
            setReviewSubmitted={setReviewSubmitted}
            reviewRating={reviewRating}
            setReviewRating={setReviewRating}
            reviewComment={reviewComment}
            setReviewComment={setReviewComment}
            billItems={billItems}
            billGrandTotal={billGrandTotal}
            splitWays={splitWays}
            setSplitWays={setSplitWays}
            perPersonAmount={perPersonAmount}
            tipPct={tipPct}
            setTipPct={setTipPct}
            payMethod={payMethod}
            setPayMethod={setPayMethod}
            paying={paying}
            handlePayBill={handlePayBill}
            setActiveTab={setActiveTab}
            apiCall={apiCall}
          />
        )}
          </>
        )}
      </div>

      {/* Floating Cart CTA Bar */}
      {!isGuestLocked && cartSummary.count > 0 && (activeTab === 'home' || activeTab === 'menu') && (
        <div className="px-4 py-2.5 bg-gradient-to-t from-[#F7F5F2] via-[#F7F5F2]/95 to-transparent shrink-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full min-h-[50px] px-4 rounded-2xl bg-[#8B1E3F] hover:bg-[#731834] active:scale-[0.99] transition-all text-white shadow-lg shadow-[#8B1E3F]/25 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-white/20 text-xs font-mono font-extrabold flex items-center justify-center">
                {cartSummary.count}
              </span>
              <span className="text-xs font-bold">
                {bi(lang, 'View Cart', 'آرڈر دیکھیں')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono font-extrabold tabular-nums">
                {currency}
                {cartSummary.total}
              </span>
              <ShoppingBag className="w-4 h-4 opacity-90" />
            </div>
          </button>
        </div>
      )}

      {/* Clean Native Mobile Bottom Tab Dock */}
      {!isGuestLocked && (
      <nav
        aria-label="Guest mobile navigation"
        className="grid grid-cols-6 bg-white/95 backdrop-blur-md border-t border-stone-200/80 h-[62px] px-1 shrink-0"
      >
        {(
          [
            { id: 'home', en: 'Home', ur: 'ہوم', icon: Home },
            { id: 'menu', en: 'Menu', ur: 'مینو', icon: UtensilsCrossed },
            { id: 'waiter', en: 'Waiter', ur: 'ویٹر', icon: BellRing },
            { id: 'zone', en: 'Zone', ur: 'زون', icon: Gamepad2 },
            { id: 'review', en: 'Review', ur: 'ریویو', icon: Star },
            { id: 'pay', en: 'Pay', ur: 'بل', icon: CreditCard },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#8B1E3F]' : 'text-stone-400 hover:text-stone-700'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  active ? 'bg-[#8B1E3F]/10' : ''
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
              </span>
              <span
                className={`text-[10px] font-bold leading-none ${
                  isUrOnly ? 'font-urdu text-[11px] leading-[1.4]' : ''
                }`}
              >
                {isUrOnly ? tab.ur : tab.en}
              </span>
            </button>
          );
        })}
      </nav>
      )}

      {cartOpen && (
        <GuestCartSheet
          table={table}
          lang={lang}
          currency={currency}
          cart={cart}
          cartSummary={cartSummary}
          billSubtotal={billSubtotal}
          submittingOrder={submittingOrder}
          updateCartQty={updateCartQty}
          handleSendOrder={handleSendOrder}
          onClose={() => setCartOpen(false)}
        />
      )}

      {connectPromptOpen && (
        <GuestWifiSheet
          state={state}
          lang={lang}
          currency={currency}
          effectiveOnline={effectiveOnline}
          tablePendingOrders={tablePendingOrders}
          wifiQrValue={wifiQrValue}
          wifiCopied={wifiCopied}
          wifiPassInput={wifiPassInput}
          setWifiPassInput={setWifiPassInput}
          checkingNet={checkingNet}
          wifiAuthMessage={wifiAuthMessage}
          handleCopyWifi={handleCopyWifi}
          handleConnectWithWifiPassword={handleConnectWithWifiPassword}
          handleRetryInternet={handleRetryInternet}
          onClose={() => setConnectPromptOpen(false)}
        />
      )}

      {messagesOpen && (
        <div className="absolute inset-0 z-40 bg-black/45 backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-3">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-stone-200 shadow-2xl overflow-hidden max-h-[82%] flex flex-col">
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <div className="w-10 h-1 rounded-full bg-stone-300" />
            </div>
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <div className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <span>{bi(lang, 'Messages', 'پیغامات')}</span>
              </div>
              <button
                type="button"
                onClick={() => setMessagesOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
              {tableMessages.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-400">
                  {bi(lang, 'No messages from staff yet.', 'ابھی کوئی پیغام نہیں آیا۔')}
                </div>
              ) : (
                tableMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                      m.readByGuest
                        ? 'bg-stone-50 border-stone-200/70'
                        : 'bg-blue-50 border-blue-300'
                    }`}
                  >
                    <div className="font-bold text-stone-900 leading-relaxed">{m.message}</div>
                    <div className="flex items-center justify-between text-[10px] text-stone-500">
                      <span>{m.senderName}</span>
                      <span className="font-mono">
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            {unreadTableMessages.length > 0 && (
              <div className="p-3.5 border-t border-stone-100 bg-white">
                <button
                  type="button"
                  onClick={async () => {
                    await apiCall('/api/guest/messages/read', 'POST', { tableId: table.id });
                    setMessagesOpen(false);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-blue-600 text-white text-xs font-bold"
                >
                  {bi(lang, 'Mark All Read', 'سب پڑھ لیے')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (phoneFrame) {
    return (
      <div className="mx-auto w-full max-w-[384px] h-[740px] bg-stone-900 rounded-[42px] p-3 shadow-xl border border-stone-800 flex flex-col">
        <div className="h-5 flex items-center justify-center shrink-0 mb-1.5">
          <div className="w-20 h-1.5 rounded-full bg-stone-700" />
        </div>
        <div className="flex-1 min-h-0 rounded-[30px] overflow-hidden bg-white">
          {shellContent}
        </div>
        <div className="h-4 flex items-center justify-center shrink-0 mt-1.5">
          <div className="w-24 h-1 rounded-full bg-stone-700" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[430px] mx-auto h-[100dvh] sm:h-[calc(100dvh-2.5rem)] bg-[#F7F5F2] sm:rounded-[32px] sm:border sm:border-stone-200/90 overflow-hidden sm:shadow-xl">
      {shellContent}
    </div>
  );
};
