import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { DeliveryRider } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';

interface DeliveryRidersTabProps {
  riders: DeliveryRider[];
  apiCall: ApiCallFn;
}

export const DeliveryRidersTab: React.FC<DeliveryRidersTabProps> = ({ riders, apiCall }) => {
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderVehicle, setRiderVehicle] = useState('');

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-5 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#8B1E3F]" />
          <span>Add Delivery Rider</span>
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiCall(
              '/api/riders',
              'POST',
              { name: riderName, phone: riderPhone, vehicleNumber: riderVehicle },
              `Rider ${riderName} added.`
            );
            if (res.ok) {
              setRiderName('');
              setRiderPhone('');
              setRiderVehicle('');
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">Rider Name *</label>
            <input
              required
              value={riderName}
              onChange={(e) => setRiderName(e.target.value)}
              placeholder="e.g. Waqar Ahmed"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">Phone Number *</label>
            <input
              required
              value={riderPhone}
              onChange={(e) => setRiderPhone(e.target.value)}
              placeholder="+92 300 0000000"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">Bike / Vehicle No</label>
            <input
              value={riderVehicle}
              onChange={(e) => setRiderVehicle(e.target.value)}
              placeholder="LEB-1122"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 uppercase"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
          >
            Save Rider
          </button>
        </form>
      </div>

      <div className="xl:col-span-7 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {riders.map((r) => (
          <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-gray-900">{r.name}</div>
                <div className="text-xs text-gray-500">
                  {r.phone} · Bike: <span className="font-mono font-semibold">{r.vehicleNumber}</span>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  r.status === 'available'
                    ? 'bg-emerald-50 text-emerald-700'
                    : r.status === 'on_delivery'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {r.status === 'available'
                  ? 'Available'
                  : r.status === 'on_delivery'
                  ? 'On Delivery'
                  : 'Off Duty'}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
              <span className="text-gray-500">
                Deliveries Completed: <strong className="font-mono text-gray-900">{r.deliveriesCompleted}</strong>
              </span>
              <select
                value={r.status}
                onChange={(e) =>
                  apiCall(
                    '/api/riders',
                    'POST',
                    { ...r, status: e.target.value },
                    `${r.name} status updated.`
                  )
                }
                className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white"
              >
                <option value="available">Available</option>
                <option value="on_delivery">On Delivery</option>
                <option value="off_duty">Off Duty</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
