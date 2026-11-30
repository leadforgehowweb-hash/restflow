import React, { useState } from 'react';
import { Download, HandCoins } from 'lucide-react';
import { SupplierAccount, SupplierTransaction } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { downloadCsv } from '../../utils/exportReports';

interface SupplierKhataTabProps {
  currency: string;
  suppliers: SupplierAccount[];
  supplierTransactions: SupplierTransaction[];
  totalSupplierPayable: number;
  apiCall: ApiCallFn;
}

export const SupplierKhataTab: React.FC<SupplierKhataTabProps> = ({
  currency,
  suppliers,
  supplierTransactions,
  totalSupplierPayable,
  apiCall,
}) => {
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCat, setSupCat] = useState('Grains & Rice');
  const [supOpening, setSupOpening] = useState('');
  const [txSupplierId, setTxSupplierId] = useState<string>('');
  const [txType, setTxType] = useState<'credit_purchase' | 'payment'>('payment');
  const [txAmount, setTxAmount] = useState('');
  const [txMethod, setTxMethod] = useState('Cash');
  const [txRef, setTxRef] = useState('');
  const [txNote, setTxNote] = useState('');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 min-w-0 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <HandCoins className="w-4 h-4 text-[#8B1E3F]" />
              <span>Record Udhaar / Payment Entry</span>
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const sid = txSupplierId || suppliers[0]?.id;
                if (!sid) return;
                const res = await apiCall(
                  '/api/suppliers/transaction',
                  'POST',
                  {
                    supplierId: sid,
                    type: txType,
                    amount: Number(txAmount),
                    method: txType === 'payment' ? txMethod : undefined,
                    invoiceRef: txRef,
                    note: txNote,
                  },
                  'Supplier Khata updated!'
                );
                if (res.ok) {
                  setTxAmount('');
                  setTxRef('');
                  setTxNote('');
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-[11px] text-gray-500 block mb-1">Supplier Account</label>
                <select
                  value={txSupplierId || suppliers[0]?.id || ''}
                  onChange={(e) => setTxSupplierId(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Baqaya: {currency}
                      {s.balance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTxType('credit_purchase')}
                  className={`py-2 rounded-lg text-xs font-bold border ${
                    txType === 'credit_purchase'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  + Udhaar Bill
                </button>
                <button
                  type="button"
                  onClick={() => setTxType('payment')}
                  className={`py-2 rounded-lg text-xs font-bold border ${
                    txType === 'payment'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  - Pay Supplier
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">Amount ({currency}) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full text-xs font-mono border border-gray-200 rounded-lg px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-gray-500 block mb-1">
                    {txType === 'payment' ? 'Method' : 'Invoice #'}
                  </label>
                  {txType === 'payment' ? (
                    <select
                      value={txMethod}
                      onChange={(e) => setTxMethod(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="JazzCash">JazzCash</option>
                    </select>
                  ) : (
                    <input
                      value={txRef}
                      onChange={(e) => setTxRef(e.target.value)}
                      placeholder="INV-102"
                      className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
                    />
                  )}
                </div>
              </div>
              <input
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder="Details (e.g. 100kg Rice bill / weekly payment)"
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800"
              >
                Save Khata Entry
              </button>
            </form>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-gray-900">+ Add New Supplier</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await apiCall(
                  '/api/suppliers',
                  'POST',
                  {
                    name: supName,
                    phone: supPhone,
                    category: supCat,
                    openingBalance: Number(supOpening || 0),
                  },
                  `Supplier ${supName} created!`
                );
                if (res.ok) {
                  setSupName('');
                  setSupPhone('');
                  setSupOpening('');
                }
              }}
              className="space-y-2.5"
            >
              <input
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Supplier / Party Name *"
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
                />
                <input
                  type="number"
                  min={0}
                  value={supOpening}
                  onChange={(e) => setSupOpening(e.target.value)}
                  placeholder="Opening Udhaar"
                  className="w-full text-xs font-mono border border-gray-200 rounded-lg px-2.5 py-2"
                />
              </div>
              <input
                value={supCat}
                onChange={(e) => setSupCat(e.target.value)}
                placeholder="Category (e.g. Meat, Oil, Produce)"
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl border border-gray-900 text-gray-900 text-xs font-bold hover:bg-gray-50"
              >
                Create Supplier Account
              </button>
            </form>
          </div>
        </div>

        <div className="xl:col-span-7 min-w-0 space-y-5">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Supplier Accounts · سپلائرز کھاتہ
                </h3>
                <p className="text-xs text-gray-500">
                  Total Payable (Baqaya):{' '}
                  <strong className="font-mono text-[#8B1E3F]">
                    {currency}
                    {totalSupplierPayable.toLocaleString()}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'howweb-supplier-khata',
                    ['Supplier', 'Category', 'Phone', 'Opening', 'Total Credit', 'Total Paid', 'Remaining Balance'],
                    suppliers.map((s) => [
                      s.name,
                      s.category,
                      s.phone || '',
                      s.openingBalance,
                      s.totalCredit,
                      s.totalPaid,
                      s.balance,
                    ])
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Khata CSV</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {suppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="min-w-0 border border-gray-200 rounded-xl p-4 space-y-2 bg-gray-50/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-gray-900 truncate">{sup.name}</div>
                      <div className="text-[11px] text-gray-500 truncate">
                        {sup.category} {sup.phone ? `· ${sup.phone}` : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-gray-500">Baqaya</div>
                      <div className="text-sm font-mono font-extrabold text-[#8B1E3F]">
                        {currency}
                        {sup.balance.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600 pt-2 border-t border-gray-200">
                    <span>Credit: {currency}{sup.totalCredit.toLocaleString()}</span>
                    <span>Paid: {currency}{sup.totalPaid.toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setTxSupplierId(sup.id);
                        setTxType('payment');
                      }}
                      className="font-bold text-[#8B1E3F] hover:underline"
                    >
                      Quick Pay
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-gray-900">Recent Supplier Ledger Entries</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-[11px] text-gray-500">
                    <th className="py-2 pr-2">Supplier</th>
                    <th className="py-2 px-2">Type</th>
                    <th className="py-2 px-2">Ref / Method</th>
                    <th className="py-2 px-2">Note</th>
                    <th className="py-2 pl-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {supplierTransactions.slice(0, 20).map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2 pr-2 font-semibold text-gray-900">{tx.supplierName}</td>
                      <td className="py-2 px-2">
                        <span
                          className={`font-bold ${
                            tx.type === 'credit_purchase' ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {tx.type === 'credit_purchase' ? '+ Udhaar Bill' : '- Payment'}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-gray-600">
                        {tx.method || tx.invoiceRef || 'Ledger'}
                      </td>
                      <td className="py-2 px-2 text-gray-500">{tx.note || '—'}</td>
                      <td className="py-2 pl-2 text-right font-mono font-bold tabular-nums">
                        {currency}
                        {tx.amount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
