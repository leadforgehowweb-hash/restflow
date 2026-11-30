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
  return (
    <div className="absolute inset-0 z-30 bg-black/45 flex items-end">
      <div className="bg-white w-full rounded-t-2xl p-4 space-y-3 border-t border-gray-200 max-h-[85%] flex flex-col">
        <div className="flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              {bi(lang, `Order Bill · ${table.label}`, 'آرڈر کا مکمل بل')}
            </h3>
            <p className="text-[11px] text-gray-500">
              {bi(
                lang,
                'Review your total bill before confirming order',
                'آرڈر کنفرم کرنے سے پہلے کل بل دیکھ لیں'
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            aria-label="Close bill review"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-gray-100 overflow-y-auto flex-1 min-h-0 pr-1">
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
              ? lang === 'ur' && c.urduName
                ? c.urduName
                : c.name
              : `${lang === 'ur' && urD ? urD.name : c.name} (${c.size})`;
            return (
              <div key={c.key} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-gray-900 truncate flex items-center gap-1.5">
                    {c.dealId && (
                      <span className="px-1.5 py-0.5 rounded bg-[#8B1E3F]/10 text-[#8B1E3F] text-[9px] font-bold shrink-0">
                        DEAL
                      </span>
                    )}
                    <span className="truncate">{displayTitle}</span>
                  </div>
                  <div className="text-[11px] text-gray-500 font-mono">
                    {currency}
                    {netUnit} × {c.qty} ={' '}
                    <strong className="text-gray-900">
                      {currency}
                      {lineTotal}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => updateCartQty(c.key, -1)}
                    className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono font-bold w-4 text-center">{c.qty}</span>
                  <button
                    onClick={() => updateCartQty(c.key, 1)}
                    className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bill Breakdown Box */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-1.5 text-xs shrink-0">
          <div className="flex justify-between text-gray-600">
            <span>{bi(lang, 'Items Subtotal', 'اشیاء کی قیمت')}</span>
            <span className="font-mono tabular-nums">
              {currency}
              {cartSummary.grossSubtotal}
            </span>
          </div>
          {cartSummary.discountTotal > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>{bi(lang, 'Deal Savings', 'ڈسکاؤنٹ بچت')}</span>
              <span className="font-mono tabular-nums">
                -{currency}
                {cartSummary.discountTotal}
              </span>
            </div>
          )}
          <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-200">
            <span>{bi(lang, 'This Order Total', 'اس آرڈر کا کل بل')}</span>
            <span className="font-mono tabular-nums text-sm">
              {currency}
              {cartSummary.total}
            </span>
          </div>
          {billSubtotal > 0 && (
            <>
              <div className="flex justify-between text-gray-500 text-[11px]">
                <span>{bi(lang, 'Previous Table Orders', 'پہلے کے آرڈرز')}</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {billSubtotal}
                </span>
              </div>
              <div className="flex justify-between font-extrabold text-[#8B1E3F] text-sm pt-1 border-t border-gray-200">
                <span>{bi(lang, 'Total Table Bill', 'مجموعی ٹیبل بل')}</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {billSubtotal + cartSummary.total}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="col-span-2 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700"
          >
            {bi(lang, 'Add More', 'مزید لیں')}
          </button>
          <button
            disabled={submittingOrder || cart.length === 0}
            onClick={handleSendOrder}
            className="col-span-3 py-2.5 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold"
          >
            {submittingOrder
              ? bi(lang, 'Sending...', 'بھیجا جا رہا ہے...')
              : bi(
                  lang,
                  `Confirm Order (${currency}${cartSummary.total})`,
                  `آرڈر کنفرم کریں (${currency}${cartSummary.total})`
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
  return (
    <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
      <div className="bg-white w-full rounded-t-2xl p-4 space-y-3 border-t border-gray-200 max-h-[88%] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-1.5">
              <Wifi className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                {bi(
                  lang,
                  'WiFi ka Password Lain & Connect',
                  'وائی فائی کا پاسورڈ لیں اور کنیکٹ کریں'
                )}
              </span>
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {effectiveOnline
                ? bi(
                    lang,
                    'You are online! Copy password anytime to switch to free restaurant WiFi.',
                    'آپ آن لائن ہیں! مفت وائی فائی کے لیے نیچے سے پاسورڈ لیں۔'
                  )
                : bi(
                    lang,
                    'Turn on Mobile Internet OR enter WiFi password below to run live.',
                    'اپنا موبائل انٹرنیٹ آن کریں، یا نیچے وائی فائی پاسورڈ ڈال کر چلائیں۔'
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            aria-label="Close WiFi helper"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tablePendingOrders.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex items-center gap-2 text-[11px] text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {bi(
                lang,
                `Your ${tablePendingOrders.length} order (${currency}${tablePendingOrders.reduce((s, o) => s + o.total, 0)}) is saved and will send automatically once connected.`,
                'آپ کا آرڈر محفوظ ہے، انٹرنیٹ یا وائی فائی جڑتے ہی خودکار طور پر کچن میں چلا جائے گا۔'
              )}
            </span>
          </div>
        )}

        {/* Option 1: Free Restaurant WiFi Password + Auto-Join QR */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-gray-900">
            <span>
              {bi(lang, 'Option 1 · Free WiFi Password', 'آپشن 1 · مفت وائی فائی پاسورڈ')}
            </span>
            <span className="font-mono text-[11px] text-sky-700">
              {state.settings.wifiSsid}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-white p-1.5 rounded-lg border border-gray-200 shrink-0">
              <QrCodeSvg value={wifiQrValue} size={74} />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="text-[10px] text-gray-500">
                {bi(lang, 'WiFi Name & Password', 'وائی فائی نام اور پاسورڈ')}
              </div>
              <div className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5">
                <span className="font-mono text-xs font-extrabold text-gray-900 truncate">
                  {state.settings.wifiPassword}
                </span>
                <button
                  type="button"
                  onClick={handleCopyWifi}
                  className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-[10px] font-bold text-gray-800 inline-flex items-center gap-1 shrink-0"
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
              <div className="text-[10px] text-gray-500 leading-tight">
                {bi(
                  lang,
                  'Phone WiFi Settings → Join SPICE-GARDEN → Paste Password',
                  'فون کی وائی فائی سیٹنگز میں جائیں اور یہ پاسورڈ لگائیں'
                )}
              </div>
            </div>
          </div>

          {/* Enter WiFi Password to Verify & Connect */}
          <form
            onSubmit={handleConnectWithWifiPassword}
            className="space-y-1.5 pt-1 border-t border-gray-200"
          >
            <label className="block text-[11px] font-semibold text-gray-700">
              {bi(
                lang,
                'Or enter WiFi password here to run live:',
                'یا یہاں وائی فائی پاسورڈ ڈال کر چلائیں:'
              )}
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={wifiPassInput}
                onChange={(e) => setWifiPassInput(e.target.value)}
                placeholder={state.settings.wifiPassword}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setWifiPassInput(state.settings.wifiPassword)}
                className="px-2 py-1.5 rounded-lg border border-gray-200 bg-white text-[10px] font-semibold text-gray-700 shrink-0"
              >
                {bi(lang, 'Fill', 'بھریں')}
              </button>
              <button
                type="submit"
                disabled={checkingNet}
                className="px-3 py-1.5 rounded-lg bg-[#8B1E3F] text-white text-[11px] font-bold shrink-0"
              >
                {bi(lang, 'Connect', 'چلائیں')}
              </button>
            </div>
          </form>
        </div>

        {/* Option 2: Turn On Mobile Internet (Data Package) */}
        <div className="bg-white border border-gray-200 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-gray-900">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-emerald-700" />
              <span>
                {bi(lang, 'Option 2 · Mobile Internet (Data)', 'آپشن 2 · موبائل انٹرنیٹ آن کریں')}
              </span>
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                effectiveOnline
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {effectiveOnline
                ? bi(lang, 'Online', 'آن لائن')
                : bi(lang, 'Offline', 'آف لائن')}
            </span>
          </div>
          <p className="text-[11px] text-gray-600 leading-snug">
            {bi(
              lang,
              'If you already have a mobile internet package, turn on Mobile Data and tap Check Connection.',
              'اگر آپ کے پاس موبائل انٹرنیٹ پیکج ہے تو موبائل ڈیٹا آن کر کے نیچے بٹن دبائیں۔'
            )}
          </p>
          <button
            type="button"
            onClick={handleRetryInternet}
            disabled={checkingNet}
            className="w-full py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-900 inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingNet ? 'animate-spin' : ''}`} />
            <span>
              {checkingNet
                ? bi(lang, 'Checking...', 'چیک ہو رہا ہے...')
                : bi(
                    lang,
                    'Internet / WiFi Connected — Sync Now',
                    'انٹرنیٹ / وائی فائی آن ہے — ابھی چلائیں'
                  )}
            </span>
          </button>
        </div>

        {wifiAuthMessage && (
          <div
            className={`text-[11px] font-semibold px-3 py-2 rounded-lg ${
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
