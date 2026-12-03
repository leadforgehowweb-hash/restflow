import React from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Minus,
  Plus,
  RefreshCw,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import { PublicRestaurantState, TableState } from '../../types/restaurant';
import { GuestLangMode, URDU_DISHES, bi } from '../../utils/urduGuestCopy';
import { QrCodeSvg } from '../QrCodeSvg';
import { CartEntry, PendingOfflineOrder } from './types';

interface GuestCartSheetProps {
  table: TableState;
  lang: GuestLangMode;
  currency: string;
  cart: CartEntry[];
  cartSummary: {
    count: number;
    grossSubtotal: number;
    discountTotal: number;
    total: number;
  };
  billSubtotal: number;
  submittingOrder: boolean;
  updateCartQty: (key: string, delta: number) => void;
  handleSendOrder: () => void;
  onClose: () => void;
}

export const GuestCartSheet: React.FC<GuestCartSheetProps> = ({
  table,
  lang,
  currency,
  cart,
  cartSummary,
  billSubtotal,
  submittingOrder,
  updateCartQty,
  handleSendOrder,
  onClose,
}) => {
  const isUr = lang === 'ur';

  return (
    <div className="absolute inset-0 z-30 bg-black/45 backdrop-blur-[1px] flex items-end">
      <div className="bg-white w-full rounded-t-3xl p-4 pt-2.5 space-y-3.5 border-t border-stone-200 max-h-[86%] flex flex-col shadow-2xl">
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto shrink-0" />

        <div className="flex items-center justify-between shrink-0">
          <h3 className={`text-sm font-extrabold text-stone-900 ${isUr ? 'font-urdu text-base leading-[1.9]' : ''}`}>
            {bi(lang, `Your Order · ${table.label}`, 'آپ کا آرڈر')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-600"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-stone-100 overflow-y-auto flex-1 min-h-0 pr-1">
          {cart.map((c) => {
            const urD = c.menuItemId ? URDU_DISHES[c.menuItemId] : undefined;
            const lineGross = c.unitPrice * c.qty;
            const lineTotal =
              c.dealNetPrice !== undefined
                ? c.dealNetPrice * c.qty
                : lineGross -
                  (c.discountPct ? Math.round((lineGross * c.discountPct) / 100) : 0);
            const netUnit =
              c.dealNetPrice !== undefined
                ? c.dealNetPrice
                : c.discountPct
                ? Math.round(c.unitPrice * (1 - c.discountPct / 100))
                : c.unitPrice;
            const displayTitle = c.dealId
              ? isUr && c.urduName
                ? c.urduName
                : c.name
              : `${isUr && urD ? urD.name : c.name} (${c.size})`;
            return (
              <div key={c.key} className="py-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className={`font-bold text-stone-900 truncate flex items-center gap-1.5 ${isUr ? 'font-urdu text-sm leading-[1.8]' : ''}`}>
                    {c.dealId && (
                      <span className="px-1.5 py-0.5 rounded bg-[#8B1E3F]/10 text-[#8B1E3F] text-[9px] font-bold shrink-0">
                        DEAL
                      </span>
                    )}
                    <span className="truncate">{displayTitle}</span>
                  </div>
                  <div className="text-[11px] text-stone-500 font-mono">
                    {currency}
                    {netUnit} × {c.qty} ={' '}
                    <strong className="text-stone-900">
                      {currency}
                      {lineTotal}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCartQty(c.key, -1)}
                    className="w-8 h-8 rounded-xl border border-stone-200 flex items-center justify-center"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono font-extrabold w-5 text-center">{c.qty}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(c.key, 1)}
                    className="w-8 h-8 rounded-xl bg-[#8B1E3F] text-white flex items-center justify-center"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-3.5 space-y-1.5 text-xs shrink-0">
          <div className="flex justify-between text-stone-500">
            <span>{bi(lang, 'Subtotal', 'کل رقم')}</span>
            <span className="font-mono tabular-nums">
              {currency}
              {cartSummary.grossSubtotal}
            </span>
          </div>
          {cartSummary.discountTotal > 0 && (
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>{bi(lang, 'Savings', 'بچت')}</span>
              <span className="font-mono tabular-nums">
                -{currency}
                {cartSummary.discountTotal}
              </span>
            </div>
          )}
          <div className="flex justify-between font-extrabold text-stone-900 pt-1.5 border-t border-stone-200">
            <span>{bi(lang, 'Order Total', 'اس آرڈر کا بل')}</span>
            <span className="font-mono tabular-nums text-sm">
              {currency}
              {cartSummary.total}
            </span>
          </div>
          {billSubtotal > 0 && (
            <div className="flex justify-between font-bold text-[#8B1E3F] text-xs pt-1">
              <span>{bi(lang, 'Total Table Bill', 'مجموعی بل')}</span>
              <span className="font-mono tabular-nums">
                {currency}
                {billSubtotal + cartSummary.total}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="col-span-2 min-h-[46px] rounded-2xl border border-stone-200 text-xs font-bold text-stone-700"
          >
            {bi(lang, 'Add More', 'مزید لیں')}
          </button>
          <button
            type="button"
            disabled={submittingOrder || cart.length === 0}
            onClick={handleSendOrder}
            className="col-span-3 min-h-[46px] rounded-2xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-extrabold"
          >
            {submittingOrder
              ? bi(lang, 'Sending...', 'بھیجا جا رہا ہے...')
              : bi(
                  lang,
                  `Send Order · ${currency}${cartSummary.total}`,
                  `آرڈر بھیجیں · ${currency}${cartSummary.total}`
                )}
          </button>
        </div>
      </div>
    </div>
  );
};

interface GuestWifiSheetProps {
  state: PublicRestaurantState;
  lang: GuestLangMode;
  currency: string;
  effectiveOnline: boolean;
  tablePendingOrders: PendingOfflineOrder[];
  wifiQrValue: string;
  wifiCopied: boolean;
  wifiPassInput: string;
  setWifiPassInput: (v: string) => void;
  checkingNet: boolean;
  wifiAuthMessage: { tone: 'ok' | 'err'; text: string } | null;
  handleCopyWifi: () => void;
  handleConnectWithWifiPassword: (e: React.FormEvent) => void;
  handleRetryInternet: () => void;
  onClose: () => void;
}

export const GuestWifiSheet: React.FC<GuestWifiSheetProps> = ({
  state,
  lang,
  currency,
  effectiveOnline,
  tablePendingOrders,
  wifiQrValue,
  wifiCopied,
  wifiPassInput,
  setWifiPassInput,
  checkingNet,
  wifiAuthMessage,
  handleCopyWifi,
  handleConnectWithWifiPassword,
  handleRetryInternet,
  onClose,
}) => {
  const isUr = lang === 'ur';

  return (
    <div className="absolute inset-0 z-40 bg-black/50 backdrop-blur-[1px] flex items-end">
      <div className="bg-white w-full rounded-t-3xl p-4 pt-2.5 space-y-3.5 border-t border-stone-200 max-h-[88%] overflow-y-auto shadow-2xl">
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto" />

        <div className="flex items-center justify-between gap-2">
          <h3 className={`text-sm font-extrabold text-stone-900 flex items-center gap-2 ${isUr ? 'font-urdu text-base leading-[1.9]' : ''}`}>
            <Wifi className="w-4 h-4 text-[#8B1E3F]" />
            <span>{bi(lang, 'Free Restaurant WiFi', 'مفت وائی فائی')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-600"
            aria-label="Close WiFi helper"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tablePendingOrders.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-2 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {bi(
                lang,
                `${tablePendingOrders.length} saved order (${currency}${tablePendingOrders.reduce((s, o) => s + o.total, 0)}) will send once online.`,
                'آپ کا آرڈر محفوظ ہے، کنیکٹ ہوتے ہی خودکار چلا جائے گا۔'
              )}
            </span>
          </div>
        )}

        <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-stone-900">
            <span>{state.settings.wifiSsid}</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${effectiveOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
              {effectiveOnline ? bi(lang, 'Online', 'آن لائن') : bi(lang, 'Offline', 'آف لائن')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-white p-1.5 rounded-xl border border-stone-200 shrink-0">
              <QrCodeSvg value={wifiQrValue} size={74} />
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2 bg-white border border-stone-200 rounded-xl px-3 py-2">
                <span className="font-mono text-xs font-extrabold text-stone-900 truncate">
                  {state.settings.wifiPassword}
                </span>
                <button
                  type="button"
                  onClick={handleCopyWifi}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-bold text-stone-800 inline-flex items-center gap-1 shrink-0"
                >
                  {wifiCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>{bi(lang, 'Copied', 'کاپی')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{bi(lang, 'Copy', 'کاپی')}</span>
                    </>
                  )}
                </button>
              </div>

              <form onSubmit={handleConnectWithWifiPassword} className="flex gap-1.5">
                <input
                  type="text"
                  value={wifiPassInput}
                  onChange={(e) => setWifiPassInput(e.target.value)}
                  placeholder={state.settings.wifiPassword}
                  className="flex-1 min-w-0 h-9 px-2.5 rounded-xl border border-stone-200 bg-white text-xs font-mono"
                />
                <button
                  type="submit"
                  disabled={checkingNet}
                  className="h-9 px-3 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold shrink-0"
                >
                  {bi(lang, 'Connect', 'چلائیں')}
                </button>
              </form>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRetryInternet}
          disabled={checkingNet}
          className="w-full min-h-[44px] rounded-2xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-900 inline-flex items-center justify-center gap-2"
        >
          <Smartphone className="w-4 h-4 text-emerald-700" />
          <RefreshCw className={`w-3.5 h-3.5 ${checkingNet ? 'animate-spin' : ''}`} />
          <span>{bi(lang, 'Retry Mobile Data / WiFi', 'انٹرنیٹ چیک کریں')}</span>
        </button>

        {wifiAuthMessage && (
          <div
            className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl ${
              wifiAuthMessage.tone === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {wifiAuthMessage.text}
          </div>
        )}
      </div>
    </div>
  );
};
