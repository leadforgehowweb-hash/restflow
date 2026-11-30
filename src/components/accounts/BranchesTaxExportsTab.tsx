import React, { useState } from 'react';
import { Building2, Download, FileSpreadsheet, Plus, Printer, ReceiptText } from 'lucide-react';
import { BranchProfile, PublicRestaurantState } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import { downloadCsv } from '../../utils/exportReports';
import { computeStaffPerformance } from '../../utils/staffPerformance';

interface BranchesTaxExportsTabProps {
  currency: string;
  state: PublicRestaurantState;
  activeBranch?: BranchProfile;
  totalSupplierPayable: number;
  apiCall: ApiCallFn;
  onPrintSection: () => void;
}

export const BranchesTaxExportsTab: React.FC<BranchesTaxExportsTabProps> = ({
  currency,
  state,
  activeBranch,
  totalSupplierPayable,
  apiCall,
  onPrintSection,
}) => {
  const [gstInput, setGstInput] = useState<number>(state.settings.gstPct ?? 5);
  const [scInput, setScInput] = useState<number>(state.settings.serviceChargePct ?? 0);
  const [branchName, setBranchName] = useState('');
  const [branchCity, setBranchCity] = useState('Lahore');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState('');

  const branches = state.branches || [];
  const expenses = state.expenses || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 min-w-0 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-[#8B1E3F]" />
              <span>GST / Tax &amp; Service Charge Settings</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-gray-500 block mb-1">GST / Sales Tax (%)</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={gstInput}
                  onChange={(e) => setGstInput(Number(e.target.value))}
                  className="w-full text-xs font-mono border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-500 block mb-1">Service Charge (%)</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={scInput}
                  onChange={(e) => setScInput(Number(e.target.value))}
                  className="w-full text-xs font-mono border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                apiCall(
                  '/api/settings/tax-branch',
                  'PATCH',
                  { gstPct: gstInput, serviceChargePct: scInput },
                  'GST & Service Charge updated across POS & Receipts!'
                )
              }
              className="w-full py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800"
            >
              Save Tax &amp; Service Charge
            </button>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#8B1E3F]" />
              <span>Add Restaurant Branch</span>
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await apiCall(
                  '/api/branches',
                  'POST',
                  {
                    name: branchName,
                    city: branchCity,
                    address: branchAddress,
                    phone: branchPhone,
                    activate: true,
                  },
                  `Branch ${branchName} added & activated!`
                );
                if (res.ok) {
                  setBranchName('');
                  setBranchAddress('');
                  setBranchPhone('');
                }
              }}
              className="space-y-2.5"
            >
              <input
                required
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Branch Name (e.g. Bahria Town Branch) *"
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={branchCity}
                  onChange={(e) => setBranchCity(e.target.value)}
                  placeholder="City"
                  className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
                />
                <input
                  value={branchPhone}
                  onChange={(e) => setBranchPhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2"
                />
              </div>
              <input
                required
                value={branchAddress}
                onChange={(e) => setBranchAddress(e.target.value)}
                placeholder="Full Street Address *"
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
              >
                Create &amp; Switch Branch
              </button>
            </form>
          </div>
        </div>

        <div className="xl:col-span-7 min-w-0 space-y-5">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#8B1E3F]" />
              <span>Multi-Branch Manager (Switch Active Location)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {branches.map((br) => {
                const isActive = br.id === activeBranch?.id;
                return (
                  <div
                    key={br.id}
                    className={`rounded-xl border p-4 space-y-2 ${
                      isActive ? 'border-[#8B1E3F] bg-rose-50/30' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-gray-900">{br.name}</div>
                        <div className="text-[11px] text-gray-500">
                          {br.city} · {br.phone}
                        </div>
                      </div>
                      {isActive ? (
                        <span className="px-2 py-0.5 rounded bg-[#8B1E3F] text-white text-[10px] font-bold">
                          Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            apiCall(
                              '/api/settings/tax-branch',
                              'PATCH',
                              { activeBranchId: br.id },
                              `Switched active branch to ${br.name}`
                            )
                          }
                          className="px-2.5 py-1 rounded border border-gray-200 text-xs font-semibold hover:bg-gray-100"
                        >
                          Switch
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-600">{br.address}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                <span>Excel (CSV) &amp; PDF Report Export Center</span>
              </h3>
              <p className="text-xs text-gray-500">
                One-click Excel-compatible UTF-8 CSV downloads aur printable summary reports.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'howweb-sales-payments',
                    [
                      'Receipt #',
                      'Date',
                      'Type',
                      'Table / Token',
                      'Customer',
                      'Subtotal',
                      'Discount',
                      'GST',
                      'Service Charge',
                      'Delivery',
                      'Tip',
                      'Total',
                      'Method',
                      'Branch',
                    ],
                    state.payments.map((p) => [
                      p.receiptNumber,
                      new Date(p.paidAt).toLocaleString(),
                      p.orderType || 'dine_in',
                      p.tokenNumber || p.tableLabel,
                      p.customerName || '',
                      p.subtotal,
                      p.discountTotal,
                      p.gstAmount || 0,
                      p.serviceChargeAmount || 0,
                      p.deliveryFee || 0,
                      p.tipAmount,
                      p.total,
                      p.method,
                      p.branchName || activeBranch?.name || '',
                    ])
                  )
                }
                className="p-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-left flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-gray-900">Sales &amp; Bills Ledger</div>
                  <div className="text-[11px] text-gray-500">{state.payments.length} receipts</div>
                </div>
                <Download className="w-4 h-4 text-gray-500" />
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'howweb-store-inventory',
                    ['SKU', 'Item Name', 'Category', 'Quantity', 'Unit', 'Par Level', 'Unit Cost', 'Stock Value', 'Supplier'],
                    state.inventory.map((i) => [
                      i.sku,
                      i.name,
                      i.category,
                      i.quantity,
                      i.unit,
                      i.parLevel,
                      i.unitCost,
                      Math.round(i.quantity * i.unitCost),
                      i.supplier,
                    ])
                  )
                }
                className="p-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-left flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-gray-900">Store Stock Valuation</div>
                  <div className="text-[11px] text-gray-500">{state.inventory.length} store items</div>
                </div>
                <Download className="w-4 h-4 text-gray-500" />
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'howweb-staff-payroll',
                    ['Code', 'Name', 'Role', 'Base Salary', 'Total %', 'Net Payable', 'Advance', 'Deduction'],
                    state.staff.map((st) => {
                      const perf = computeStaffPerformance(st, state);
                      return [
                        st.employeeCode || st.id,
                        st.name,
                        st.role,
                        st.baseSalary || 0,
                        `${perf.totalPct}%`,
                        perf.salary.netPayable,
                        perf.salary.advanceTaken,
                        perf.salary.totalDeduction,
                      ];
                    })
                  )
                }
                className="p-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-left flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-gray-900">Staff Salaries &amp; KPI</div>
                  <div className="text-[11px] text-gray-500">{state.staff.length} staff accounts</div>
                </div>
                <Download className="w-4 h-4 text-gray-500" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const area = document.getElementById('branch-summary-print');
                  if (area) {
                    area.id = 'report-print-area';
                    onPrintSection();
                    setTimeout(() => {
                      area.id = 'branch-summary-print';
                    }, 400);
                  }
                }}
                className="p-3 rounded-xl border border-gray-900 bg-gray-900 text-white hover:bg-gray-800 text-left flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold">Print Business Summary PDF</div>
                  <div className="text-[11px] text-gray-300">{activeBranch?.name}</div>
                </div>
                <Printer className="w-4 h-4" />
              </button>
            </div>

            <div
              id="branch-summary-print"
              className="border border-gray-200 rounded-xl p-4 bg-gray-50 text-xs space-y-2"
            >
              <div className="flex justify-between font-bold text-gray-900 border-b border-gray-200 pb-1.5">
                <span>
                  {state.settings.restaurantName} — {activeBranch?.name}
                </span>
                <span>{new Date().toLocaleDateString()}</span>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div>
                  <span className="text-gray-500 block">Total Sales</span>
                  <strong className="font-mono">
                    {currency}
                    {state.payments.reduce((s, p) => s + p.total, 0).toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500 block">Daily Expenses</span>
                  <strong className="font-mono text-rose-700">
                    {currency}
                    {expenses.reduce((s, e) => s + e.amount, 0).toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500 block">Supplier Udhaar</span>
                  <strong className="font-mono text-amber-700">
                    {currency}
                    {totalSupplierPayable.toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
