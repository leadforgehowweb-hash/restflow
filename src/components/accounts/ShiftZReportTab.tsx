import React, { useMemo, useState } from 'react';
import { Calculator, Download, Printer } from 'lucide-react';
import {
  BranchProfile,
  ExpenseRecord,
  PaymentRecord,
  Permission,
  ShiftClosingReport,
} from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { downloadCsv } from '../../utils/exportReports';

interface ShiftZReportTabProps {
  currency: string;
  shiftOpenedAt?: number;
  shiftOpeningCash?: number;
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  shiftClosings: ShiftClosingReport[];
  activeBranch?: BranchProfile;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
  onPrintSection: () => void;
}

export const ShiftZReportTab: React.FC<ShiftZReportTabProps> = ({
  currency,
  shiftOpenedAt,
  shiftOpeningCash,
  payments,
  expenses,
  shiftClosings,
  activeBranch,
  hasPermission,
  apiCall,
  onPrintSection,
}) => {
  const [openingCashInput, setOpeningCashInput] = useState<number>(shiftOpeningCash ?? 10000);
  const [countedCash, setCountedCash] = useState<string>('');
  const [shiftNotes, setShiftNotes] = useState('');
  const [printZReport, setPrintZReport] = useState<ShiftClosingReport | null>(null);

  const liveShiftStats = useMemo(() => {
    const openedAt = shiftOpenedAt || Date.now() - 12 * 60 * 60 * 1000;
    const periodPayments = payments.filter((p) => p.paidAt >= openedAt);
    let cashSales = 0;
    let cardSales = 0;
    let jazzCashSales = 0;
    let bankSales = 0;
    for (const p of periodPayments) {
      if (p.method === 'Cash') cashSales += p.total;
      else if (p.method === 'Card') cardSales += p.total;
      else if (p.method === 'JazzCash') jazzCashSales += p.total;
      else if (p.method === 'Bank Transfer') bankSales += p.total;
    }
    const cashExpensesPaid = expenses
      .filter((e) => e.createdAt >= openedAt && e.source === 'Cash Drawer')
      .reduce((s, e) => s + e.amount, 0);
    const expectedCash = openingCashInput + cashSales - cashExpensesPaid;
    return {
      openedAt,
      cashSales,
      cardSales,
      jazzCashSales,
      bankSales,
      totalSales: cashSales + cardSales + jazzCashSales + bankSales,
      cashExpensesPaid,
      expectedCash,
      orderCount: periodPayments.length,
    };
  }, [shiftOpenedAt, payments, expenses, openingCashInput]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-5 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#8B1E3F]" />
              <span>Close Current Shift &amp; Audit Cash Drawer</span>
            </h3>
            <p className="text-xs text-gray-500">
              Since {new Date(liveShiftStats.openedAt).toLocaleString()} · {activeBranch?.name}
            </p>
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-gray-600">Opening Cash Float (Galla):</span>
            <span className="font-mono font-bold">
              {currency}
              {openingCashInput.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Cash Sales Collected:</span>
            <span className="font-mono font-bold text-emerald-700">
              +{currency}
              {liveShiftStats.cashSales.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Card / JazzCash / Bank Sales:</span>
            <span className="font-mono font-semibold text-gray-800">
              {currency}
              {(
                liveShiftStats.cardSales +
                liveShiftStats.jazzCashSales +
                liveShiftStats.bankSales
              ).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Cash Expenses Paid from Drawer:</span>
            <span className="font-mono font-bold text-rose-700">
              -{currency}
              {liveShiftStats.cashExpensesPaid.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-gray-200 text-sm font-extrabold text-gray-900">
            <span>Expected Cash in Drawer:</span>
            <span className="font-mono text-[#8B1E3F]">
              {currency}
              {liveShiftStats.expectedCash.toLocaleString()}
            </span>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiCall<{ report: ShiftClosingReport }>(
              '/api/shifts/close',
              'POST',
              {
                openingCash: openingCashInput,
                actualCountedCash: Number(countedCash || 0),
                notes: shiftNotes,
              },
              'Shift Closed & Z-Report saved!'
            );
            if (res.ok && res.data?.report) {
              setPrintZReport(res.data.report);
              setCountedCash('');
              setShiftNotes('');
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-gray-500 block mb-1">Opening Float</label>
              <input
                type="number"
                min={0}
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(Math.max(0, Number(e.target.value)))}
                className="w-full text-xs font-mono border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-gray-500 block mb-1">
                Actual Counted Cash *
              </label>
              <input
                required
                type="number"
                min={0}
                value={countedCash}
                onChange={(e) => setCountedCash(e.target.value)}
                placeholder={String(liveShiftStats.expectedCash)}
                className="w-full text-xs font-mono font-bold border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          {countedCash !== '' && (
            <div
              className={`text-xs font-bold rounded-lg px-3 py-2 border ${
                Number(countedCash) - liveShiftStats.expectedCash === 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : Number(countedCash) - liveShiftStats.expectedCash > 0
                  ? 'bg-sky-50 border-sky-200 text-sky-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              Drawer Variance:{' '}
              {Number(countedCash) - liveShiftStats.expectedCash >= 0 ? '+' : ''}
              {currency}
              {(Number(countedCash) - liveShiftStats.expectedCash).toLocaleString()}
            </div>
          )}

          <input
            value={shiftNotes}
            onChange={(e) => setShiftNotes(e.target.value)}
            placeholder="Shift handover note (optional)..."
            className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
          />

          <button
            type="submit"
            disabled={!hasPermission('billing:pay')}
            className="w-full py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834] disabled:opacity-40"
          >
            Close Shift &amp; Generate Z-Report
          </button>
        </form>
      </div>

      <div className="xl:col-span-7 min-w-0 bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-gray-900">Shift Closing Z-Report History</h3>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'howweb-shift-z-reports',
                [
                  'Closed At',
                  'Branch',
                  'Closed By',
                  'Opening Cash',
                  'Cash Sales',
                  'Card Sales',
                  'JazzCash',
                  'Bank',
                  'Cash Expenses',
                  'Expected Cash',
                  'Counted Cash',
                  'Variance',
                ],
                shiftClosings.map((r) => [
                  new Date(r.closedAt).toLocaleString(),
                  r.branchName,
                  r.closedByStaffName,
                  r.openingCash,
                  r.cashSales,
                  r.cardSales,
                  r.jazzCashSales,
                  r.bankSales,
                  r.cashExpensesPaid,
                  r.expectedCashInDrawer,
                  r.actualCountedCash,
                  r.variance,
                ])
              )
            }
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Z-Reports CSV</span>
          </button>
        </div>

        <div className="space-y-3">
          {shiftClosings.map((r) => (
            <div
              key={r.id}
              id={printZReport?.id === r.id ? 'report-print-area' : undefined}
              className="border border-gray-200 rounded-xl p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-gray-900">
                    {r.branchName} · Closed by {r.closedByStaffName}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {new Date(r.closedAt).toLocaleString()} · {r.orderCount} checks
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                      r.variance === 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : r.variance < 0
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-sky-50 text-sky-700'
                    }`}
                  >
                    Diff: {r.variance >= 0 ? '+' : ''}
                    {currency}
                    {r.variance}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPrintZReport(r);
                      setTimeout(onPrintSection, 80);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print PDF</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-gray-100">
                <div>
                  <span className="text-gray-400 block text-[10px]">Total Sales</span>
                  <strong className="font-mono">{currency}{r.totalSales.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px]">Expected Cash</span>
                  <strong className="font-mono">{currency}{r.expectedCashInDrawer.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px]">Counted Cash</span>
                  <strong className="font-mono">{currency}{r.actualCountedCash.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px]">Cash Expenses</span>
                  <strong className="font-mono text-rose-700">{currency}{r.cashExpensesPaid.toLocaleString()}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
