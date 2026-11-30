import React from 'react';
import { X } from 'lucide-react';
import { StaffMember } from '../../types/restaurant';

interface PinSwitchModalProps {
  pinModalStaff: StaffMember;
  pinInput: string;
  setPinInput: (pin: string) => void;
  pinError: string | null;
  setPinError: (err: string | null) => void;
  switchStaff: (staffId: string, pin?: string) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
}

export const PinSwitchModal: React.FC<PinSwitchModalProps> = ({
  pinModalStaff,
  pinInput,
  setPinInput,
  pinError,
  setPinError,
  switchStaff,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await switchStaff(pinModalStaff.id, pinInput);
          if (res.ok) {
            onClose();
            setPinInput('');
          } else {
            setPinError(res.error || 'Incorrect PIN');
          }
        }}
        className="bg-white w-full max-w-xs rounded-2xl border border-gray-200 p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900">
            Enter PIN · {pinModalStaff.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          type="password"
          autoFocus
          required
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          placeholder="Staff PIN"
          className="w-full text-sm font-mono border border-gray-200 rounded-lg px-3 py-2"
        />
        {pinError && <p className="text-xs text-red-600">{pinError}</p>}
        <button
          type="submit"
          className="w-full py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold"
        >
          Verify &amp; Switch Role
        </button>
      </form>
    </div>
  );
};
