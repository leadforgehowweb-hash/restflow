import React from 'react';
import { Camera, ScanLine, UserCheck } from 'lucide-react';
import { StaffMember, TableState } from '../../types/restaurant';

interface WaiterScannerPanelProps {
  selectedWaiter: StaffMember | undefined;
  canManageFloor: boolean;
  cameraActive: boolean;
  cameraError: string | null;
  scanInput: string;
  setScanInput: (v: string) => void;
  claimFrom: number;
  setClaimFrom: (n: number) => void;
  claimTo: number;
  setClaimTo: (n: number) => void;
  myTables: TableState[];
  videoRef: React.RefObject<HTMLVideoElement | null>;
  startCameraScan: () => void;
  stopCamera: () => void;
  handleClaimTableId: (raw: string) => void;
  handleClaimRange: (e: React.FormEvent) => void;
}

export const WaiterScannerPanel: React.FC<WaiterScannerPanelProps> = ({
  selectedWaiter,
  canManageFloor,
  cameraActive,
  cameraError,
  scanInput,
  setScanInput,
  claimFrom,
  setClaimFrom,
  claimTo,
  setClaimTo,
  myTables,
  videoRef,
  startCameraScan,
  stopCamera,
  handleClaimTableId,
  handleClaimRange,
}) => {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-[#8B1E3F]" />
            <h3 className="text-sm font-bold text-gray-900">
              Scan Table QR to Link Alerts · ٹیبل QR اسکین کریں
            </h3>
          </div>
        </div>

        {/* Camera Scanner */}
        <div className="space-y-2.5">
          {!cameraActive ? (
            <button
              type="button"
              disabled={!canManageFloor}
              onClick={startCameraScan}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Camera className="w-4 h-4" />
              <span>Open Camera &amp; Scan Table QR · کیمرہ سے QR اسکین کریں</span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="relative rounded-xl overflow-hidden bg-black border border-gray-200">
                <video
                  ref={videoRef}
                  className="w-full h-52 object-cover"
                  playsInline
                  muted
                />
                <div className="absolute inset-0 border-2 border-white/40 pointer-events-none flex items-center justify-center">
                  <div className="w-36 h-36 border-2 border-[#8B1E3F] rounded-xl" />
                </div>
              </div>
              <button
                type="button"
                onClick={stopCamera}
                className="w-full py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Stop Camera
              </button>
            </div>
          )}
          {cameraError && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {cameraError}
            </p>
          )}
        </div>

        {/* Instant Table Code / Manual Scan Fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleClaimTableId(scanInput);
          }}
          className="space-y-2 pt-2 border-t border-gray-100"
        >
          <label className="text-xs font-semibold text-gray-700 block">
            Or Enter Scanned Table # / QR Link · یا ٹیبل نمبر درج کریں
          </label>
          <div className="flex gap-2">
            <input
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="e.g. T7 or 7 or QR URL..."
              className="flex-1 min-w-0 text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
            <button
              type="submit"
              disabled={!canManageFloor}
              className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-40"
            >
              Scan / Claim
            </button>
          </div>
        </form>

        {/* Quick Range Claim for a Waiter's Section */}
        <form
          onSubmit={handleClaimRange}
          className="space-y-2 pt-3 border-t border-gray-100"
        >
          <label className="text-xs font-semibold text-gray-700 block">
            Assign Multiple Tables to {selectedWaiter?.name} (From # – To #)
          </label>
          <div className="grid grid-cols-3 gap-2 items-center">
            <input
              type="number"
              min={1}
              max={500}
              value={claimFrom}
              onChange={(e) => setClaimFrom(Number(e.target.value))}
              className="font-mono text-xs border border-gray-200 rounded-lg px-3 py-2"
              aria-label="Claim from table"
            />
            <input
              type="number"
              min={1}
              max={500}
              value={claimTo}
              onChange={(e) => setClaimTo(Number(e.target.value))}
              className="font-mono text-xs border border-gray-200 rounded-lg px-3 py-2"
              aria-label="Claim to table"
            />
            <button
              type="submit"
              disabled={!canManageFloor}
              className="py-2 px-3 rounded-lg border border-[#8B1E3F] text-[#8B1E3F] hover:bg-[#8B1E3F]/5 text-xs font-bold whitespace-nowrap disabled:opacity-40"
            >
              Claim Range
            </button>
          </div>
        </form>
      </div>

      {/* My Scanned Tables List */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#8B1E3F]" />
            <span>My Scanned Tables ({myTables.length}) · میری ٹیبلز</span>
          </h3>
        </div>
        {myTables.length === 0 ? (
          <p className="text-xs text-gray-500">
            Scan any table QR above to receive its guest alerts directly on your device.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {myTables.map((t) => (
              <div
                key={t.id}
                className={`p-2.5 rounded-lg border text-xs ${
                  t.waiterCall.active
                    ? 'border-red-300 bg-red-50'
                    : t.guestCheckInRequest?.status === 'pending'
                    ? 'border-amber-300 bg-amber-50'
                    : t.status === 'waiting_order'
                    ? 'border-blue-300 bg-blue-50'
                    : t.status === 'occupied'
                    ? 'border-gray-200 bg-gray-50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-gray-900">
                  <span>{t.id}</span>
                  <span className="text-[10px] font-normal text-gray-500 truncate max-w-[70px]">
                    {t.zone}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 mt-1">
                  <span className="text-[11px] text-gray-600 capitalize truncate">
                    {t.waiterCall.active
                      ? 'Alert Active!'
                      : t.guestCheckInRequest?.status === 'pending'
                      ? 'Unlock Req'
                      : t.guestAccessLocked
                      ? 'Paused'
                      : t.status.replace('_', ' ')}
                  </span>
                  {t.tablePin && (
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-gray-200 text-gray-800 shrink-0">
                      PIN {t.tablePin}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
