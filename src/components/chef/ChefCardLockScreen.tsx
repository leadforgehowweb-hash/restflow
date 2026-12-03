import React from 'react';
import { Camera, CheckCircle2, Lock, ScanLine, ShieldCheck } from 'lucide-react';
import { AttendanceRecord, StaffMember } from '../../types/restaurant';

interface ChefCardLockScreenProps {
  selectedChef: StaffMember;
  latestAttendanceToday: AttendanceRecord | null;
  cameraActive: boolean;
  cameraError: string | null;
  cardInput: string;
  setCardInput: (v: string) => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  stopCamera: () => void;
  startCardCameraScan: () => void;
  handleCardScan: (rawCode: string, mode?: 'in' | 'out') => void;
  isHardwareBound?: boolean;
  busyHazri?: boolean;
  onSelfHazriIn?: () => void;
}

export const ChefCardLockScreen: React.FC<ChefCardLockScreenProps> = ({
  selectedChef,
  latestAttendanceToday,
  cameraActive,
  cameraError,
  cardInput,
  setCardInput,
  videoRef,
  stopCamera,
  startCardCameraScan,
  handleCardScan,
  isHardwareBound = false,
  busyHazri = false,
  onSelfHazriIn,
}) => {
  return (
    <div className="bg-white border-2 border-amber-300 rounded-2xl p-6 sm:p-8 space-y-5 text-center max-w-2xl mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center border border-amber-300">
        <Lock className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="inline-block px-3 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">
            {latestAttendanceToday?.status === 'leave'
              ? 'ON LEAVE TODAY · آج چھٹی درج ہے'
              : latestAttendanceToday?.checkOutAt
              ? 'SHIFT COMPLETED (OUT) · آپ کی چھٹی لگ چکی ہے'
              : 'HAZRI REQUIRED · آج کی حاضری لگائیں'}
          </div>
          {isHardwareBound && (
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-extrabold border border-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Hardware Verified · آپ کا رجسٹرڈ موبائل</span>
            </div>
          )}
        </div>
        <h3 className="text-lg font-extrabold text-gray-900">
          {selectedChef.name} — Chef Mobile App Locked Hai
        </h3>
        <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
          Apna ID Card ({selectedChef.employeeCode || selectedChef.id}) scan karein ya hardware-locked 1-Tap Hazri button dabakar duty start karein.
        </p>
      </div>

      {/* 1-Tap Hardware Verified Hazri IN + Card Scan Controls */}
      <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3 text-left max-w-md mx-auto">
        {onSelfHazriIn && (
          <button
            type="button"
            disabled={busyHazri}
            onClick={onSelfHazriIn}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {busyHazri
                ? 'Marking Hazri...'
                : '1-Tap Daily Hazri (Duty IN) · آج کی حاضری لگائیں'}
            </span>
          </button>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCardCameraScan}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Camera className="w-4 h-4" />
            <span>{cameraActive ? 'Close Camera' : 'Camera Card QR Scan'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCardScan(selectedChef.employeeCode || selectedChef.id, 'in')}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <ScanLine className="w-4 h-4" />
            <span>Quick Scan My Card ({selectedChef.employeeCode})</span>
          </button>
        </div>

        {cameraError && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {cameraError}
          </div>
        )}

        {cameraActive && (
          <div className="bg-black rounded-xl p-2 space-y-2">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full max-h-52 rounded-lg object-cover"
            />
            <div className="text-[11px] text-center text-white/80">
              Apna Chef ID Card QR camera ke samne rakhein...
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCardScan(cardInput || selectedChef.employeeCode || selectedChef.id, 'in');
          }}
          className="flex items-center gap-2"
        >
          <input
            value={cardInput}
            onChange={(e) => setCardInput(e.target.value.toUpperCase())}
            placeholder={`Enter Card ID e.g. ${selectedChef.employeeCode || 'SG-CHF-101'}`}
            className="flex-1 min-h-[44px] text-xs font-mono border border-gray-200 bg-white rounded-xl px-3 py-2"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
          >
            Hazir / Scan In
          </button>
        </form>
      </div>
    </div>
  );
};
