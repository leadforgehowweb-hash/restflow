import React, { useState } from 'react';
import {
  BellRing,
  Check,
  ChefHat,
  Copy,
  ExternalLink,
  Monitor,
  QrCode,
  RotateCcw,
  Smartphone,
  UtensilsCrossed,
  Wifi,
  X,
} from 'lucide-react';
import { DemoNetworkInfo } from '../../hooks/useRestaurantSocket';
import { PublicRestaurantState } from '../../types/restaurant';
import {
  buildChefAppUrl,
  buildKdsUrl,
  buildTableGuestUrl,
  buildWaiterAppUrl,
  setStoredQrBaseUrl,
} from '../../utils/qrUrl';
import { QrCodeSvg } from '../QrCodeSvg';

interface DemoQrHubModalProps {
  open: boolean;
  onClose: () => void;
  state: PublicRestaurantState;
  qrBaseUrl: string;
  setQrBaseUrl: (url: string) => void;
  networkInfo: DemoNetworkInfo | null;
  guestTableId: string;
  setGuestTableId: (id: string) => void;
  onResetDemo: () => Promise<void>;
}

export const DemoQrHubModal: React.FC<DemoQrHubModalProps> = ({
  open,
  onClose,
  state,
  qrBaseUrl,
  setQrBaseUrl,
  networkInfo,
  guestTableId,
  setGuestTableId,
  onResetDemo,
}) => {
  const waiters = state.staff.filter((s) => s.role === 'waiter' || s.role === 'manager');
  const chefs = state.staff.filter((s) => s.role === 'chef');

  const [selectedWaiterId, setSelectedWaiterId] = useState(
    waiters.find((w) => w.role === 'waiter')?.id || waiters[0]?.id || 'st-waiter'
  );
  const [selectedChefId, setSelectedChefId] = useState(chefs[0]?.id || 'st-chef');
  const [customIpInput, setCustomIpInput] = useState(qrBaseUrl);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  if (!open) return null;

  const guestUrl = buildTableGuestUrl(guestTableId, qrBaseUrl);
  const waiterUrl = buildWaiterAppUrl(selectedWaiterId, qrBaseUrl);
  const chefUrl = buildChefAppUrl(selectedChefId, qrBaseUrl);
  const kdsUrl = buildKdsUrl(qrBaseUrl);

  const copyLink = async (key: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-gray-200 rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden my-auto">
        {/* Top Header */}
        <div className="bg-gray-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logohowweb.webp"
              alt="Howweb Labs"
              className="w-10 h-10 rounded-xl object-cover border border-white/20 bg-black shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold tracking-tight">
                  Howweb Labs {networkInfo?.isVercel ? 'Cloud Demo' : 'USB Demo'} · Auto-Scan Mobile QR Hub
                </h2>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Zero Login · Instant Scan
                </span>
              </div>
              <p className="text-xs text-gray-300 mt-0.5">
                {networkInfo?.isVercel
                  ? 'Live Cloud Server active hai — kisi bhi Mobile Phone (4G/5G/Wi-Fi) ke camera se Guest, Waiter ya Chef QR scan karein!'
                  : 'Laptop aur Mobile phones ko ek hi Wi-Fi / Hotspot par connect karein — kisi bhi phone ke camera se QR scan karein!'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-amber-200 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-rose-950/90 border border-rose-400/40 rounded-xl px-2.5 py-1.5">
                <span className="text-[11px] font-bold text-rose-100">Reset fresh data?</span>
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={async () => {
                    setResetBusy(true);
                    await onResetDemo();
                    setResetBusy(false);
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
                >
                  {resetBusy ? 'Resetting...' : 'Yes, Reset'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 rounded-lg bg-white/10 text-gray-200 text-[11px] font-semibold"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              aria-label="Close Demo QR Hub"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Wi-Fi / Cloud URL Detection Bar */}
        <div className="bg-emerald-50/70 border-b border-emerald-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-950">
            <Wifi className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="font-bold">
              {networkInfo?.isVercel ? 'Live Vercel Cloud URL:' : 'Active Mobile Scan Base URL:'}
            </span>
            <code className="font-mono font-extrabold bg-white border border-emerald-200 px-2 py-0.5 rounded text-emerald-900">
              {qrBaseUrl}
            </code>
            {networkInfo?.isVercel && (
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                  networkInfo.storageMode === 'upstash_redis'
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                {networkInfo.storageMode === 'upstash_redis'
                  ? 'Shared Cloud DB Active (Upstash Redis)'
                  : 'Temp Cloud Memory (Shared live sync ke liye Vercel me Upstash Redis connect karein)'}
              </span>
            )}
          </div>

          {!networkInfo?.isVercel && (
            <div className="flex flex-wrap items-center gap-2">
              {networkInfo && networkInfo.origins.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {networkInfo.origins.map((orig) => (
                    <button
                      key={orig}
                      type="button"
                      onClick={() => {
                        const saved = setStoredQrBaseUrl(orig);
                        setQrBaseUrl(saved);
                        setCustomIpInput(saved);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors ${
                        qrBaseUrl === orig
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {orig.replace('http://', '')}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!customIpInput.trim()) return;
                  const saved = setStoredQrBaseUrl(customIpInput.trim());
                  setQrBaseUrl(saved);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  value={customIpInput}
                  onChange={(e) => setCustomIpInput(e.target.value)}
                  placeholder="http://192.168.1.10:3000"
                  className="text-xs font-mono bg-white border border-emerald-300 rounded-lg px-2.5 py-1 w-48"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-gray-900 text-white text-[11px] font-bold hover:bg-gray-800"
                >
                  Set IP
                </button>
              </form>
            </div>
          )}
        </div>

        {/* 4 Live Scannable QR Cards */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Guest Mobile QR */}
          <div className="border border-gray-200 rounded-2xl p-4 bg-[#FAFAFB] flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8B1E3F]">
                  <UtensilsCrossed className="w-4 h-4" />
                  <span>1. Guest Mobile</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-[#8B1E3F]">
                  No Login
                </span>
              </div>
              <select
                value={guestTableId}
                onChange={(e) => setGuestTableId(e.target.value)}
                className="w-full text-xs font-bold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {state.tables.slice(0, 40).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} · {t.zone}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-3 flex flex-col items-center">
              <QrCodeSvg value={guestUrl} size={148} />
              <div className="text-[11px] font-bold text-gray-800 mt-2">
                Scan for {guestTableId} Menu &amp; Pay
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyLink('guest', guestUrl)}
                className="flex-1 py-2 px-2.5 rounded-lg border border-gray-200 bg-white text-[11px] font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-1"
              >
                {copiedKey === 'guest' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'guest' ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href={`/?mode=guest&table=${encodeURIComponent(guestTableId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-2.5 rounded-lg bg-[#8B1E3F] text-white text-[11px] font-bold hover:bg-[#731834] inline-flex items-center justify-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Tab</span>
              </a>
            </div>
          </div>

          {/* 2. Waiter Mobile QR */}
          <div className="border border-gray-200 rounded-2xl p-4 bg-[#FAFAFB] flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-800">
                  <BellRing className="w-4 h-4" />
                  <span>2. Waiter Mobile</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                  Auto-Hazri
                </span>
              </div>
              <select
                value={selectedWaiterId}
                onChange={(e) => setSelectedWaiterId(e.target.value)}
                className="w-full text-xs font-bold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {waiters.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.employeeCode || w.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-3 flex flex-col items-center">
              <QrCodeSvg value={waiterUrl} size={148} />
              <div className="text-[11px] font-bold text-gray-800 mt-2">
                Auto-Opens Alerts &amp; Table Scan
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyLink('waiter', waiterUrl)}
                className="flex-1 py-2 px-2.5 rounded-lg border border-gray-200 bg-white text-[11px] font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-1"
              >
                {copiedKey === 'waiter' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'waiter' ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href={`/?mode=waiter&waiterId=${encodeURIComponent(selectedWaiterId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-2.5 rounded-lg bg-sky-700 text-white text-[11px] font-bold hover:bg-sky-600 inline-flex items-center justify-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Tab</span>
              </a>
            </div>
          </div>

          {/* 3. Chef Mobile QR */}
          <div className="border border-gray-200 rounded-2xl p-4 bg-[#FAFAFB] flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                  <ChefHat className="w-4 h-4" />
                  <span>3. Chef Mobile</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                  Auto-Hazri
                </span>
              </div>
              <select
                value={selectedChefId}
                onChange={(e) => setSelectedChefId(e.target.value)}
                className="w-full text-xs font-bold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {chefs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.assignedDutyZone || 'Kitchen'}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-3 flex flex-col items-center">
              <QrCodeSvg value={chefUrl} size={148} />
              <div className="text-[11px] font-bold text-gray-800 mt-2">
                Auto-Opens Kitchen &amp; S/M/L Queue
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyLink('chef', chefUrl)}
                className="flex-1 py-2 px-2.5 rounded-lg border border-gray-200 bg-white text-[11px] font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-1"
              >
                {copiedKey === 'chef' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'chef' ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href={`/?mode=chef&chefId=${encodeURIComponent(selectedChefId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-2.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-500 inline-flex items-center justify-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Tab</span>
              </a>
            </div>
          </div>

          {/* 4. KDS Kitchen Screen QR */}
          <div className="border border-gray-200 rounded-2xl p-4 bg-[#FAFAFB] flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-gray-900">
                  <Monitor className="w-4 h-4" />
                  <span>4. Live KDS Screen</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Tablet / TV
                </span>
              </div>
              <div className="text-[11px] text-gray-600 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 font-medium">
                Kitchen Display + All Chef Stations
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-3 flex flex-col items-center">
              <QrCodeSvg value={kdsUrl} size={148} />
              <div className="text-[11px] font-bold text-gray-800 mt-2">
                Scan on Kitchen Tablet / TV
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyLink('kds', kdsUrl)}
                className="flex-1 py-2 px-2.5 rounded-lg border border-gray-200 bg-white text-[11px] font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-1"
              >
                {copiedKey === 'kds' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'kds' ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href="/?mode=kds"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-2.5 rounded-lg bg-gray-900 text-white text-[11px] font-bold hover:bg-gray-800 inline-flex items-center justify-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Tab</span>
              </a>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-[#8B1E3F]" />
            <span>
              <strong>Pro Tip:</strong> Agar aap client ke samne demo de rahe hain aur Wi-Fi router nahi hai, to apne phone ka <strong>Hotspot</strong> on karein, laptop us se connect karein, aur oopar se Hotspot IP select karein!
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500">
            <QrCode className="w-3.5 h-3.5" />
            <span>Howweb Labs Portable USB Demo</span>
          </span>
        </div>
      </div>
    </div>
  );
};
