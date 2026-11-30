import React, { useMemo, useState } from 'react';
import { Wallet } from 'lucide-react';
import { Permission, PublicRestaurantState } from '../types/restaurant';
import { ApiCallFn } from '../types/api';
import { DailyExpensesTab } from './accounts/DailyExpensesTab';
import { SupplierKhataTab } from './accounts/SupplierKhataTab';
import { ShiftZReportTab } from './accounts/ShiftZReportTab';
import { CustomerCrmTab } from './accounts/CustomerCrmTab';
import { BranchesTaxExportsTab } from './accounts/BranchesTaxExportsTab';

interface AccountsKhataViewProps {
  state: PublicRestaurantState;
  hasPermission: (p: Permission) => boolean;
  apiCall: ApiCallFn;
}

export const AccountsKhataView: React.FC<AccountsKhataViewProps> = ({
  state,
  hasPermission,
  apiCall,
}) => {
  const currency = state.settings.currency || 'Rs. ';
  const [tab, setTab] = useState<'expenses' | 'khata' | 'shift' | 'crm' | 'branches'>('expenses');

  const expenses = state.expenses || [];
  const suppliers = state.suppliers || [];
  const supplierTransactions = state.supplierTransactions || [];
  const shiftClosings = state.shiftClosings || [];
  const customers = state.customers || [];
  const branches = state.branches || [];
  const activeBranch = branches.find((b) => b.id === state.settings.activeBranchId) || branches[0];

  const totalSupplierPayable = useMemo(
    () => suppliers.reduce((s, sup) => s + sup.balance, 0),
    [suppliers]
  );

  const printSectionReport = () => {
    document.body.classList.add('printing-report');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-report');
    }, 300);
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#8B1E3F]" />
            <span>Accounts, Khata, Shift Z-Report, CRM &amp; Branches</span>
          </h2>
          <p className="text-xs text-gray-500">
            Rozana kharchay, supplier udhaar ledger, cash drawer audit, customer loyalty, GST/Service settings &amp; Excel exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-gray-100 rounded-lg">
          {[
            { id: 'expenses', label: 'Daily Expenses' },
            { id: 'khata', label: 'Supplier Khata' },
            { id: 'shift', label: 'Shift Closing (Z-Report)' },
            { id: 'crm', label: `Customers CRM (${customers.length})` },
            { id: 'branches', label: 'Branches, GST & Exports' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                tab === item.id ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'expenses' && (
        <DailyExpensesTab
          currency={currency}
          expenses={expenses}
          activeBranch={activeBranch}
          hasPermission={hasPermission}
          apiCall={apiCall}
        />
      )}

      {tab === 'khata' && (
        <SupplierKhataTab
          currency={currency}
          suppliers={suppliers}
          supplierTransactions={supplierTransactions}
          totalSupplierPayable={totalSupplierPayable}
          apiCall={apiCall}
        />
      )}

      {tab === 'shift' && (
        <ShiftZReportTab
          currency={currency}
          shiftOpenedAt={state.settings.shiftOpenedAt}
          shiftOpeningCash={state.settings.shiftOpeningCash}
          payments={state.payments}
          expenses={expenses}
          shiftClosings={shiftClosings}
          activeBranch={activeBranch}
          hasPermission={hasPermission}
          apiCall={apiCall}
          onPrintSection={printSectionReport}
        />
      )}

      {tab === 'crm' && (
        <CustomerCrmTab
          currency={currency}
          customers={customers}
          apiCall={apiCall}
        />
      )}

      {tab === 'branches' && (
        <BranchesTaxExportsTab
          currency={currency}
          state={state}
          activeBranch={activeBranch}
          totalSupplierPayable={totalSupplierPayable}
          apiCall={apiCall}
          onPrintSection={printSectionReport}
        />
      )}
    </div>
  );
};
