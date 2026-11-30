import React, { useState } from 'react';
import { CalendarClock, Plus, UserCheck, X } from 'lucide-react';
import { Permission, PublicRestaurantState } from '../types/restaurant';

interface ReservationsViewProps {
  state: PublicRestaurantState;
  hasPermission: (p: Permission) => boolean;
  apiCall: <T = Record<string, unknown>>(
    url: string,
    method?: 'POST' | 'PATCH' | 'DELETE',
    body?: unknown,
    successMsg?: string
  ) => Promise<{ ok: boolean; data?: T; error?: string }>;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  state,
  hasPermission,
  apiCall,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [partySize, setPartySize] = useState(4);
  const [timeSlot, setTimeSlot] = useState('20:30');
  const [tableId, setTableId] = useState('');
  const [notes, setNotes] = useState('');

  const canManage = hasPermission('reservations:manage');
  const freeTables = state.tables.filter((t) => t.status === 'free');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiCall(
      '/api/reservations',
      'POST',
      {
        guestName,
        phone,
        partySize,
        timeSlot,
        tableId: tableId || null,
        status: tableId ? 'confirmed' : 'waitlist',
        notes,
      },
      `Added ${guestName} to ${tableId ? 'reservations' : 'walk-in waitlist'}.`
    );
    if (res.ok) {
      setModalOpen(false);
      setGuestName('');
      setPhone('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#8B1E3F]" />
            <span>Reservations &amp; Walk-In Waitlist</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Seat upcoming guests or walk-in groups directly onto free floor tables.
          </p>
        </div>

        <button
          disabled={!canManage}
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#731834] disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Booking / Walk-In</span>
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-semibold text-gray-500">
              <th className="py-2.5 pr-4">Guest Party</th>
              <th className="py-2.5 px-3">Phone</th>
              <th className="py-2.5 px-3 text-right">Size</th>
              <th className="py-2.5 px-3">Time</th>
              <th className="py-2.5 px-3">Assigned Table</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 pl-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {state.reservations.map((res) => (
              <tr key={res.id} className="hover:bg-gray-50/70">
                <td className="py-3 pr-4">
                  <div className="font-semibold text-gray-900">{res.guestName}</div>
                  {res.notes && (
                    <div className="text-[11px] text-gray-500">{res.notes}</div>
                  )}
                </td>
                <td className="py-3 px-3 font-mono text-gray-600">
                  {res.phone || '—'}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-900">
                  {res.partySize}
                </td>
                <td className="py-3 px-3 font-mono text-gray-700">{res.timeSlot}</td>
                <td className="py-3 px-3 text-gray-700">
                  {res.tableId || (freeTables[0]?.id ? `Suggest ${freeTables[0].id}` : 'Waitlist')}
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`font-semibold capitalize ${
                      res.status === 'seated'
                        ? 'text-emerald-700'
                        : res.status === 'waitlist'
                        ? 'text-amber-700'
                        : res.status === 'cancelled'
                        ? 'text-gray-400'
                        : 'text-[#8B1E3F]'
                    }`}
                  >
                    {res.status}
                  </span>
                </td>
                <td className="py-3 pl-3 text-right space-x-2">
                  {(res.status === 'confirmed' || res.status === 'waitlist') && (
                    <button
                      disabled={!canManage || (!res.tableId && freeTables.length === 0)}
                      onClick={() =>
                        apiCall(
                          `/api/reservations/${res.id}`,
                          'PATCH',
                          {
                            status: 'seated',
                            tableId: res.tableId || freeTables[0]?.id,
                          },
                          `Seated ${res.guestName}.`
                        )
                      }
                      className="px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-emerald-800 disabled:opacity-40"
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>Seat Now</span>
                    </button>
                  )}
                  {res.status !== 'cancelled' && res.status !== 'seated' && (
                    <button
                      disabled={!canManage}
                      onClick={() =>
                        apiCall(
                          `/api/reservations/${res.id}`,
                          'PATCH',
                          { status: 'cancelled' },
                          'Reservation cancelled.'
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white w-full max-w-md rounded-2xl border border-gray-200 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                Add Reservation or Waitlist
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">Guest Name</label>
                <input
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 ..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Party Size</label>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={partySize}
                    onChange={(e) => setPartySize(Number(e.target.value))}
                    className="w-full font-mono border border-gray-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Time Slot</label>
                  <input
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Table</label>
                  <select
                    value={tableId}
                    onChange={(e) => setTableId(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-2.5 py-2"
                  >
                    <option value="">Waitlist (No table yet)</option>
                    {Array.from(new Set(state.tables.map((t) => t.zone))).map((zone) => (
                      <optgroup key={zone} label={zone}>
                        {state.tables
                          .filter((t) => t.zone === zone)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label} ({t.seats} seats · {t.status})
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">Notes</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Allergies, birthday, patio request..."
                  className="w-full border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold"
              >
                Save Booking
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
