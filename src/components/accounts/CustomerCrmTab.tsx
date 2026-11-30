import React, { useMemo, useState } from 'react';
import { Download, Users } from 'lucide-react';
import { CustomerProfile } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { downloadCsv } from '../../utils/exportReports';

interface CustomerCrmTabProps {
  currency: string;
  customers: CustomerProfile[];
  apiCall: ApiCallFn;
}

export const CustomerCrmTab: React.FC<CustomerCrmTabProps> = ({
  currency,
  customers,
  apiCall,
}) => {
  const [crmSearch, setCrmSearch] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custPoints, setCustPoints] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = crmSearch.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }, [customers, crmSearch]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-5 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#8B1E3F]" />
          <span>Add Customer Profile &amp; Loyalty</span>
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiCall(
              '/api/customers',
              'POST',
              {
                name: custName,
                phone: custPhone,
                address: custAddress,
                loyaltyPointsDelta: Number(custPoints || 0),
              },
              `Customer ${custName} saved to CRM!`
            );
            if (res.ok) {
              setCustName('');
              setCustPhone('');
              setCustAddress('');
              setCustPoints('');
            }
          }}
          className="space-y-3"
        >
          <input
            required
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            placeholder="Customer Full Name *"
            className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
          />
          <input
            required
            value={custPhone}
            onChange={(e) => setCustPhone(e.target.value)}
            placeholder="Mobile Number (03xx-xxxxxxx) *"
            className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
          />
          <input
            value={custAddress}
            onChange={(e) => setCustAddress(e.target.value)}
            placeholder="Home / Office Address"
            className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
          />
          <input
            type="number"
            min={0}
            value={custPoints}
            onChange={(e) => setCustPoints(e.target.value)}
            placeholder="Opening Bonus Loyalty Points (optional)"
            className="w-full text-xs font-mono border border-gray-200 rounded-lg px-3 py-2"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
          >
            Save Customer
          </button>
        </form>
      </div>

      <div className="xl:col-span-7 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            value={crmSearch}
            onChange={(e) => setCrmSearch(e.target.value)}
            placeholder="Search customer by name, phone, address..."
            className="text-xs border border-gray-200 rounded-lg px-3 py-2 w-64"
          />
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'howweb-customers-crm',
                ['Name', 'Phone', 'Address', 'Visits', 'Total Spent', 'Loyalty Points'],
                customers.map((c) => [
                  c.name,
                  c.phone,
                  c.address || '',
                  c.visitCount,
                  c.totalSpent,
                  c.loyaltyPoints,
                ])
              )
            }
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CRM CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-[11px] text-gray-500">
                <th className="py-2 pr-2">Customer</th>
                <th className="py-2 px-2">Address</th>
                <th className="py-2 px-2 text-right">Visits</th>
                <th className="py-2 px-2 text-right">Total Spent</th>
                <th className="py-2 px-2 text-right">Loyalty Pts</th>
                <th className="py-2 pl-2 text-right">Bonus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCustomers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="py-2.5 pr-2">
                    <div className="font-bold text-gray-900">{c.name}</div>
                    <div className="text-[11px] font-mono text-gray-500">{c.phone}</div>
                  </td>
                  <td className="py-2.5 px-2 text-gray-600 max-w-[200px] truncate">
                    {c.address || '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono">{c.visitCount}</td>
                  <td className="py-2.5 px-2 text-right font-mono font-semibold">
                    {currency}
                    {c.totalSpent.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono font-extrabold text-emerald-700">
                    {c.loyaltyPoints} pts
                  </td>
                  <td className="py-2.5 pl-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(
                          '/api/customers',
                          'POST',
                          { id: c.id, name: c.name, phone: c.phone, loyaltyPointsDelta: 50 },
                          `+50 loyalty points added to ${c.name}!`
                        )
                      }
                      className="px-2 py-1 rounded border border-gray-200 text-[11px] font-semibold hover:bg-gray-100"
                    >
                      +50 pts
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
