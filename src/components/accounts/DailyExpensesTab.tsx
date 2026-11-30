import React, { useMemo, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import {
  BranchProfile,
  ExpenseCategory,
  ExpenseRecord,
  Permission,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { downloadCsv } from '../../utils/exportReports';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Utilities (Bijli / Gas)',
  'Kitchen Supplies',
  'Staff Meal / Tea',
  'Rent & Maintenance',
  'Rider Fuel',
  'Misc Petty Cash',
];

interface DailyExpensesTabProps {
  currency: string;
  expenses: ExpenseRecord[];
  activeBranch?: BranchProfile;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
}

export const DailyExpensesTab: React.FC<DailyExpensesTabProps> = ({
  currency,
  expenses,
  activeBranch,
  hasPermission,
  apiCall,
}) => {
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('Kitchen Supplies');
  const [expAmount, setExpAmount] = useState('');
  const [expSource, setExpSource] = useState<'Cash Drawer' | 'Bank / JazzCash'>('Cash Drawer');
  const [expNote, setExpNote] = useState('');

  const todayExpensesTotal = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return expenses
      .filter((e) => e.createdAt >= startOfDay.getTime())
      .reduce((s, e) => s + e.amount, 0);
  }, [expenses]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-5 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Record Daily Expense · روزانہ خرچہ</h3>
          <p className="text-xs text-gray-500">Bijli, Gas, Sabzi, Staff Tea, ya Maintenance bill darj karein.</p>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiCall(
              '/api/expenses',
              'POST',
              {
                title: expTitle,
                category: expCat,
                amount: Number(expAmount),
                source: expSource,
                note: expNote,
              },
              'Expense recorded in ledger!'
            );
            if (res.ok) {
              setExpTitle('');
              setExpAmount('');
              setExpNote('');
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">Expense Title *</label>
            <input
              required
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="e.g. Commercial Gas Cylinder"
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-gray-500 block mb-1">Category</label>
              <select
                value={expCat}
                onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
                className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-gray-500 block mb-1">Amount ({currency}) *</label>
              <input
                required
                type="number"
                min={1}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="1500"
                className="w-full text-xs font-mono border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">Payment Source</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Cash Drawer', 'Bank / JazzCash'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setExpSource(src)}
                  className={`py-2 rounded-lg text-xs font-semibold border ${
                    expSource === src
                      ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                      : 'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  {src}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[11px] text-gray-500 block mb-1">Notes</label>
            <input
              value={expNote}
              onChange={(e) => setExpNote(e.target.value)}
              placeholder="Optional details..."
              className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
          >
            Save Expense Entry
          </button>
        </form>
      </div>

      <div className="xl:col-span-7 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Expense Register</h3>
            <p className="text-xs text-gray-500">
              Today&apos;s Outflow:{' '}
              <strong className="font-mono text-[#8B1E3F]">
                {currency}
                {todayExpensesTotal.toLocaleString()}
              </strong>{' '}
              · Total Entries: {expenses.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'howweb-daily-expenses',
                ['Date', 'Title', 'Category', 'Amount', 'Source', 'Branch', 'Staff', 'Note'],
                expenses.map((e) => [
                  new Date(e.createdAt).toLocaleString(),
                  e.title,
                  e.category,
                  e.amount,
                  e.source,
                  e.branchName || activeBranch?.name || 'Main',
                  e.actorName,
                  e.note || '',
                ])
              )
            }
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-[11px] text-gray-500">
                <th className="py-2 pr-2">Title &amp; Note</th>
                <th className="py-2 px-2">Category</th>
                <th className="py-2 px-2">Source</th>
                <th className="py-2 px-2">By</th>
                <th className="py-2 px-2 text-right">Amount</th>
                <th className="py-2 pl-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {expenses.map((e) => (
                <tr key={e.id} className="hover:bg-gray-50">
                  <td className="py-2.5 pr-2">
                    <div className="font-semibold text-gray-900">{e.title}</div>
                    <div className="text-[11px] text-gray-400">
                      {new Date(e.createdAt).toLocaleString()} {e.note ? `· ${e.note}` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-gray-700">{e.category}</td>
                  <td className="py-2.5 px-2 text-gray-700">{e.source}</td>
                  <td className="py-2.5 px-2 text-gray-600">{e.actorName}</td>
                  <td className="py-2.5 px-2 text-right font-mono font-bold text-rose-700 tabular-nums">
                    -{currency}
                    {e.amount.toLocaleString()}
                  </td>
                  <td className="py-2.5 pl-2 text-right">
                    {hasPermission('analytics:view') && (
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(`/api/expenses/${e.id}`, 'DELETE', undefined, 'Expense removed.')
                        }
                        className="p-1 text-gray-400 hover:text-rose-600"
                        title="Delete expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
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
