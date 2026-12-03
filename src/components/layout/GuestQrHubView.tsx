import React from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { PublicRestaurantState } from '../../types/restaurant';
import { buildTableGuestUrl, setStoredQrBaseUrl } from '../../utils/qrUrl';
import { GuestMobileView } from '../GuestMobileView';
import { QrCodeSvg } from '../QrCodeSvg';
import type { ToastTone } from './ToastStack';

interface GuestQrHubViewProps {
  state: PublicRestaurantState;
  guestTableId: string;
  setGuestTableId: (id: string) => void;
  qrBaseUrl: string;
  setQrBaseUrl: (url: string) => void;
  suggestedSharedUrl: string | null;
  copiedGuestUrl: boolean;
  setCopiedGuestUrl: (copied: boolean) => void;
  setStandaloneGuest: (open: boolean) => void;
  apiCall: ApiCallFn;
  browserOnline: boolean;
  connected: boolean;
  isOfflineFallback: boolean;
  onRetryConnection: () => Promise<boolean>;
  pushToast?: (tone: ToastTone, text: string) => void;
  soundEnabled?: boolean;
  setGuestTokenForTable?: (tableId: string, token: string | null) => void;
}

export const GuestQrHubView: React.FC<GuestQrHubViewProps> = ({
  state,
  guestTableId,
  setGuestTableId,
  qrBaseUrl,
  setQrBaseUrl,
  suggestedSharedUrl,
  copiedGuestUrl,
  setCopiedGuestUrl,
  setStandaloneGuest,
  apiCall,
  browserOnline,
  connected,
  isOfflineFallback,
  onRetryConnection,
  pushToast,
  soundEnabled,
  setGuestTokenForTable,
}) => {
  const selectedTableObj = state.tables.find((t) => t.id === guestTableId);
  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Table QR Card & How It Works */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-500">
                {state.settings.restaurantName} · Table Website
              </div>
              <h2 className="text-lg font-bold text-gray-900">
                Guest QR Experience ({guestTableId})
              </h2>
            </div>
            <select
              value={guestTableId}
              onChange={(e) => setGuestTableId(e.target.value)}
              className="text-xs font-bold border border-gray-200 rounded-lg px-2.5 py-2 bg-gray-50 max-w-[175px]"
            >
              {Array.from(new Set(state.tables.map((t) => t.zone))).map((zone) => (
                <optgroup key={zone} label={zone}>
                  {state.tables
                    .filter((t) => t.zone === zone)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} · {t.zone}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="bg-[#FAFAFB] border border-gray-200 rounded-xl p-5 flex flex-col items-center text-center space-y-3">
            <QrCodeSvg
              value={buildTableGuestUrl(guestTableId, qrBaseUrl)}
              size={180}
              className="rounded-xl border border-gray-200 p-2 bg-white"
            />
            <div>
              <div className="text-sm font-bold text-gray-900">
                Scan &amp; Order · {guestTableId}
              </div>
              <div className="text-xs text-gray-500">
                Protected Table Lock · Waiter Approval or 4-Digit Code
              </div>
              {selectedTableObj?.tablePin && (
                <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                  <span>Active Table Code:</span>
                  <span className="font-mono tracking-widest text-sm">{selectedTableObj.tablePin}</span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-gray-500">
                Direct Guest Table Link
              </span>
              {suggestedSharedUrl && qrBaseUrl !== suggestedSharedUrl && (
                <button
                  type="button"
                  onClick={() => setQrBaseUrl(setStoredQrBaseUrl(suggestedSharedUrl))}
                  className="text-[11px] font-bold text-sky-700 hover:underline"
                >
                  Switch to Shared Mobile Link
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={buildTableGuestUrl(guestTableId, qrBaseUrl)}
                readOnly
                className="flex-1 text-xs font-mono bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-700"
              />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      buildTableGuestUrl(guestTableId, qrBaseUrl)
                    );
                  } catch {
                    // ignore
                  }
                  setCopiedGuestUrl(true);
                  setTimeout(() => setCopiedGuestUrl(false), 2000);
                }}
                className="px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-800 hover:bg-gray-50 inline-flex items-center gap-1"
              >
                {copiedGuestUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => setStandaloneGuest(true)}
              className="py-2.5 px-3 rounded-xl bg-[#8B1E3F] text-white text-xs font-semibold hover:bg-[#731834] text-center"
            >
              Open Fullscreen Guest View
            </button>
            <a
              href={`/?mode=guest&table=${guestTableId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl border border-gray-200 text-gray-800 text-xs font-semibold hover:bg-gray-50 inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in New Tab</span>
            </a>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-2.5 text-xs text-gray-600">
          <div className="font-bold text-gray-900 text-sm">
            Guest Phone Flow (Live Synced)
          </div>
          <p>
            <strong className="text-gray-900">1. Menu Tab:</strong> Guests pick
            S/M/L sizes, see spice &amp; allergens, and tap Order Now. Orders appear
            immediately on Staff Floor for 1-tap approval.
          </p>
          <p>
            <strong className="text-gray-900">2. WiFi &amp; Zone Tab:</strong> Use
            WiFi ka Password Lain (works offline on QR scan before WiFi connects),
            track Rewards points, and play Tic-Tac-Toe against other tables.
          </p>
          <p>
            <strong className="text-gray-900">3. Waiter Tab:</strong> Ping staff for
            water, cutlery, or help with live response tracking.
          </p>
          <p>
            <strong className="text-gray-900">4. Pay Tab:</strong> Split the bill up
            to 8 ways, add tip, pay via JazzCash/Card/Cash, get digital receipt, and
            leave a 1-tap review.
          </p>
        </div>
      </div>

      {/* Right: Realistic Live Smartphone Preview */}
      <div className="lg:col-span-7 flex flex-col items-center">
        <GuestMobileView
          state={state}
          tableId={guestTableId}
          onChangeTable={setGuestTableId}
          apiCall={apiCall}
          phoneFrame
          browserOnline={browserOnline}
          connected={connected}
          isOfflineFallback={isOfflineFallback}
          onRetryConnection={onRetryConnection}
          pushToast={pushToast}
          soundEnabled={soundEnabled}
          setGuestTokenForTable={setGuestTokenForTable}
        />
      </div>
    </div>
  );
};
