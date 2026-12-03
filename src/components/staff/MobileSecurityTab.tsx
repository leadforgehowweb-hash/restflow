import React, { useState } from 'react';
import { Lock, QrCode, RefreshCw, ShieldCheck } from 'lucide-react';
import { PublicRestaurantState, ROLE_LABELS } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { QrCodeSvg } from '../QrCodeSvg';

interface MobileSecurityTabProps {
  state: PublicRestaurantState;
  canManageRbac: boolean;
  apiCall: ApiCallFn;
}

export const MobileSecurityTab: React.FC<MobileSecurityTabProps> = ({
  state,
  canManageRbac,
  apiCall,
}) => {
  const [pairStaffId, setPairStaffId] = useState<string>('');
  const [pairDeviceName, setPairDeviceName] = useState<string>('');

  if (!canManageRbac) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center space-y-2">
        <Lock className="w-7 h-7 text-rose-700 mx-auto" />
        <h3 className="text-sm font-extrabold text-rose-900">
          Primary Owner Exclusive Area · صرف مالک کے لیے
        </h3>
        <p className="text-xs text-rose-800">
          Worker aur Chef ke mobiles ko register ya block karne ki ijazat sirf Primary Owner (Hamza Tariq) ke paas hai.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-950 space-y-0.5">
            <div className="font-extrabold">
              Single-Phone Hardware Lock &amp; Data-Safe Mobile Swap · ہر ورکر کے لیے صرف 1 موبائل
            </div>
            <p className="text-[11px] text-emerald-900">
              Ek worker ka sirf 1 hardware-locked phone active rehta hai. Agar mobile change ya ghum ho jaye to naya QR pair karein — purana mobile foran block ho jaye ga aur worker ki saari Hazri, Salary aur Performance history 100% mehfooz rahe gi.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Generate 1-Time Pairing Code & QR */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const targetId =
              pairStaffId || state.staff.find((s) => s.role !== 'owner')?.id || '';
            if (!targetId) return;
            const res = await apiCall(
              '/api/devices/pairing-ticket',
              'POST',
              { staffId: targetId, deviceName: pairDeviceName || 'Staff Mobile' },
              '1-Time Mobile Pairing Code & QR generated!'
            );
            if (res.ok) {
              setPairDeviceName('');
            }
          }}
          className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#8B1E3F]" />
              <span>Authorize Worker / Chef Mobile · موبائل رجسٹر کریں</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Jis worker ya chef ka phone add karna ho usay select karein — yeh 1-Time Code/QR sirf ussi ke role me mobile khole ga.
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-gray-700 block mb-1">
                Select Worker / Chef
              </label>
              <select
                value={pairStaffId || state.staff.find((s) => s.role !== 'owner')?.id || ''}
                onChange={(e) => setPairStaffId(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 bg-white font-semibold"
              >
                {state.staff
                  .filter((s) => s.role !== 'owner')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({ROLE_LABELS[s.role]}) · {s.employeeCode || s.id}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-gray-700 block mb-1">
                Device Label (e.g. Bilal Samsung A15)
              </label>
              <input
                value={pairDeviceName}
                onChange={(e) => setPairDeviceName(e.target.value)}
                placeholder="Optional mobile phone name"
                className="w-full border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white font-extrabold"
            >
              Generate 1-Time Pairing Code &amp; QR
            </button>
          </div>

          {(state.devicePairingTickets || []).length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-gray-100">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                Active 1-Time Pairing Codes (30 min expiry)
              </div>
              {(state.devicePairingTickets || []).map((t) => {
                const modeParam = t.role === 'chef' ? 'chef' : 'waiter';
                const pairUrl = `${window.location.origin}/?mode=${modeParam}&pairCode=${encodeURIComponent(
                  t.code
                )}`;
                return (
                  <div
                    key={t.id}
                    className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center gap-3"
                  >
                    <QrCodeSvg
                      value={pairUrl}
                      size={74}
                      className="rounded bg-white p-1 border border-gray-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-extrabold text-gray-900 truncate">
                        {t.staffName} ({ROLE_LABELS[t.role]})
                      </div>
                      <div className="font-mono text-base font-black text-[#8B1E3F] tracking-wider">
                        {t.code}
                      </div>
                      <div className="text-[10px] text-gray-500 truncate">
                        Device: {t.deviceName} · Scan QR or enter code on phone
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </form>

        {/* Right: Registered & Pending Devices List */}
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-gray-900">
                Registered Worker &amp; Chef Mobiles ({(state.authorizedDevices || []).length})
              </h3>
              <p className="text-xs text-gray-500">
                Approve pending requests or instantly revoke lost/former staff phones.
              </p>
            </div>
          </div>

          {(state.authorizedDevices || []).length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 text-center text-xs text-gray-500">
              No mobile devices paired yet. Generate a Pairing Code on the left or wait for a worker to send an Approval Request from their phone.
            </div>
          ) : (
            <div className="space-y-2.5">
              {(state.authorizedDevices || []).map((dev) => (
                <div
                  key={dev.id}
                  className={`border rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                    dev.status === 'pending'
                      ? 'bg-amber-50 border-amber-300'
                      : dev.status === 'approved'
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : 'bg-gray-100 border-gray-200 opacity-75'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-gray-900">
                        {dev.staffName}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-900 text-white">
                        {ROLE_LABELS[dev.role]} Only
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          dev.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : dev.status === 'pending'
                            ? 'bg-amber-200 text-amber-900'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {dev.status === 'revoked' && dev.replacedAt ? 'REPLACED' : dev.status}
                      </span>
                      {dev.hardwareBound && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-900">
                          HW-LOCKED
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-600">
                      Phone: <strong>{dev.deviceName}</strong>
                      {dev.hardwareLabel ? ` (${dev.hardwareLabel})` : ''} · Card: {dev.employeeCode}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {dev.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(
                            '/api/devices/pairing-ticket',
                            'POST',
                            {
                              staffId: dev.staffId,
                              deviceName: `${dev.staffName} New Phone`,
                              replaceExisting: true,
                            },
                            `Swap QR generated for ${dev.staffName} — all old data remains safe!`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Replace Phone</span>
                      </button>
                    )}
                    {dev.status !== 'approved' && !dev.replacedAt && (
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(
                            `/api/devices/${dev.id}/approve`,
                            'POST',
                            {},
                            `${dev.staffName} mobile approved & hardware-locked!`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                      >
                        Approve
                      </button>
                    )}
                    {dev.status !== 'revoked' && (
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(
                            `/api/devices/${dev.id}/revoke`,
                            'POST',
                            {},
                            `${dev.deviceName} revoked & locked out.`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                      >
                        Revoke / Block
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
