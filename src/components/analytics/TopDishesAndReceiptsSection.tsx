import React from 'react';
import { Printer } from 'lucide-react';
import { PaymentRecord, StaffMember } from '../../types/restaurant';
import { ReceiptPayload } from '../ThermalReceiptModal';

interface TopDishRow {
  name: string;
  qty: number;
  revenue: number;
  category: string;
}

interface TopDishesAndReceiptsSectionProps {
  currency: string;
  topDishes: TopDishRow[];
  staff: StaffMember[];
  payments: PaymentRecord[];
  onOpenReceipt: (payload: ReceiptPayload) => void;
}

export const TopDishesAndReceiptsSection: React.FC<TopDishesAndReceiptsSectionProps> = ({
  currency,
  topDishes,
  staff,
  payments,
  onOpenReceipt,
}) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-gray-900">Top Selling Dishes (Live)</h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] text-gray-500">
              <th className="py-2">Dish</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {topDishes.map((d) => (
              <tr key={d.name}>
                <td className="py-2.5 pr-2">
                  <div className="font-semibold text-gray-900">{d.name}</div>
                  <div className="text-[11px] text-gray-400">{d.category}</div>
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums text-gray-700">{d.qty}</td>
                <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-gray-900">
                  {currency}
                  {d.revenue.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-gray-900">Staff Performance</h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] text-gray-500">
              <th className="py-2">Staff</th>
              <th className="py-2 text-right">Orders</th>
              <th className="py-2 text-right">Resp.</th>
              <th className="py-2 text-right">Tips</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {staff.map((st) => (
              <tr key={st.id}>
                <td className="py-2.5 pr-2">
                  <div className="font-semibold text-gray-900">{st.name}</div>
                  <div className="text-[11px] text-gray-400 capitalize">{st.role}</div>
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums text-gray-700">
                  {st.ordersHandled}
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums text-gray-500">
                  {st.avgResponseSec > 0 ? `${st.avgResponseSec}s` : '—'}
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-gray-900">
                  {currency}
                  {st.tipsEarned}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900">Recent Receipts · 80mm Print</h3>
          <span className="text-[11px] font-mono text-gray-500">{payments.length} bills</span>
        </div>
        <div className="divide-y divide-gray-100">
          {payments.slice(0, 6).map((p) => (
            <div key={p.id} className="py-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-gray-900">
                    {p.tableLabel} · {p.receiptNumber}
                  </span>
                  <span className="ml-1.5 text-[11px] text-gray-500">({p.method})</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono font-bold text-gray-900">
                    {currency}
                    {p.total.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenReceipt({ kind: 'bill', payment: p })}
                    className="px-2 py-1 rounded border border-gray-200 bg-gray-50 hover:bg-gray-100 text-[11px] font-semibold text-gray-700 inline-flex items-center gap-1"
                    title="80mm Print / WhatsApp"
                  >
                    <Printer className="w-3 h-3" />
                    <span>Bill</span>
                  </button>
                </div>
              </div>
              {p.review && (
                <p className="text-[11px] text-gray-600 flex items-center gap-1">
                  <span className="font-mono font-bold text-amber-600">{p.review.rating}.0★</span>
                  <span className="truncate">{p.review.comment || 'Verified Guest Review'}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
