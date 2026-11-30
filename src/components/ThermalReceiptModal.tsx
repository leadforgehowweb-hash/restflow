import React, { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Printer, Receipt, Utensils, X } from 'lucide-react';
import { BranchProfile, Order, PaymentRecord, RestaurantSettings } from '../types/restaurant';

export interface ReceiptPayload {
  kind: 'bill' | 'kot';
  payment?: PaymentRecord;
  order?: Order;
}

interface ThermalReceiptModalProps {
  payload: ReceiptPayload | null;
  settings: RestaurantSettings;
  branches?: BranchProfile[];
  onClose: () => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  payload,
  settings,
  branches,
  onClose,
}) => {
  const [mode, setMode] = useState<'bill' | 'kot'>(payload?.kind || 'bill');
  const [waPhone, setWaPhone] = useState<string>(
    payload?.payment?.customerPhone || payload?.order?.customerPhone || ''
  );
  const [copied, setCopied] = useState(false);

  const branch = useMemo(() => {
    const id = payload?.payment?.branchId || payload?.order?.branchId || settings.activeBranchId;
    return (
      (branches || []).find((b) => b.id === id) ||
      (branches || [])[0] || {
        id: 'br-main',
        name: 'Gulberg Main Branch',
        city: 'Lahore',
        address: 'MM Alam Road, Gulberg III, Lahore',
        phone: '+92 42 35751122',
        active: true,
      }
    );
  }, [branches, payload, settings.activeBranchId]);

  const currency = settings.currency || 'Rs. ';

  const billItems = useMemo(() => {
    if (payload?.payment) {
      return payload.payment.items.map((it, i) => ({
        id: `p-${i}`,
        name: `${it.name} (${it.size})`,
        qty: it.qty,
        total: it.lineTotal,
        station: 'Main',
        notes: undefined as string | undefined,
      }));
    }
    if (payload?.order) {
      return payload.order.items.map((it) => ({
        id: it.id,
        name: `${it.name} (${it.size})`,
        qty: it.qty,
        total: it.lineTotal,
        station: it.station,
        notes: it.notes,
      }));
    }
    return [];
  }, [payload]);

  const summary = useMemo(() => {
    if (payload?.payment) {
      const p = payload.payment;
      return {
        receiptNo: p.receiptNumber,
        label: p.tableLabel,
        date: new Date(p.paidAt).toLocaleString(),
        customerName: p.customerName,
        customerPhone: p.customerPhone,
        deliveryAddress: p.deliveryAddress,
        riderName: p.riderName,
        method: p.method,
        subtotal: p.subtotal,
        discountTotal: p.discountTotal,
        loyaltyDiscount: p.loyaltyDiscount || 0,
        gstPct: p.gstPct || 0,
        gstAmount: p.gstAmount || 0,
        serviceChargePct: p.serviceChargePct || 0,
        serviceChargeAmount: p.serviceChargeAmount || 0,
        deliveryFee: p.deliveryFee || 0,
        tipAmount: p.tipAmount || 0,
        total: p.total,
        tokenNumber: p.tokenNumber,
      };
    }
    const o = payload?.order;
    const net = o ? Math.max(0, o.subtotal - o.discountTotal) : 0;
    const gstPct = Number(settings.gstPct ?? 0);
    const scPct = Number(settings.serviceChargePct ?? 0);
    const gstAmt = Math.round((net * gstPct) / 100);
    const scAmt = Math.round((net * scPct) / 100);
    const delFee = o?.orderType === 'delivery' ? o.deliveryFee || 0 : 0;
    return {
      receiptNo: o?.receiptNumber || o?.orderNumber || '#OPEN',
      label: o?.tableLabel || 'Table',
      date: new Date(o?.createdAt || Date.now()).toLocaleString(),
      customerName: o?.customerName,
      customerPhone: o?.customerPhone,
      deliveryAddress: o?.deliveryAddress,
      riderName: o?.riderName || undefined,
      method: o?.paidAt ? 'Paid' : 'Unpaid / Open Check',
      subtotal: net,
      discountTotal: o?.discountTotal || 0,
      loyaltyDiscount: 0,
      gstPct,
      gstAmount: gstAmt,
      serviceChargePct: scPct,
      serviceChargeAmount: scAmt,
      deliveryFee: delFee,
      tipAmount: 0,
      total: net + gstAmt + scAmt + delFee,
      tokenNumber: o?.tokenNumber,
    };
  }, [payload, settings.gstPct, settings.serviceChargePct]);

  if (!payload) return null;

  const whatsappText = [
    `*${settings.restaurantName}* (${branch.name})`,
    `Powered by ${settings.brandName}`,
    `Receipt: ${summary.receiptNo} | ${summary.label}`,
    `Date: ${summary.date}`,
    summary.customerName ? `Customer: ${summary.customerName}` : '',
    summary.deliveryAddress ? `Address: ${summary.deliveryAddress}` : '',
    `------------------------------`,
    ...billItems.map((it) => `${it.qty}x ${it.name} — ${currency}${it.total}`),
    `------------------------------`,
    `Subtotal: ${currency}${summary.subtotal}`,
    summary.discountTotal > 0 ? `Discount: -${currency}${summary.discountTotal}` : '',
    summary.loyaltyDiscount > 0 ? `Loyalty Redeem: -${currency}${summary.loyaltyDiscount}` : '',
    summary.gstAmount > 0 ? `GST (${summary.gstPct}%): ${currency}${summary.gstAmount}` : '',
    summary.serviceChargeAmount > 0
      ? `Service Charge (${summary.serviceChargePct}%): ${currency}${summary.serviceChargeAmount}`
      : '',
    summary.deliveryFee > 0 ? `Delivery Fee: ${currency}${summary.deliveryFee}` : '',
    summary.tipAmount > 0 ? `Tip: ${currency}${summary.tipAmount}` : '',
    `*TOTAL PAID (${summary.method}): ${currency}${summary.total}*`,
    `Shukriya! Thank you for dining with us.`,
  ]
    .filter(Boolean)
    .join('\n');

  const cleanWaDigits = (() => {
    const d = waPhone.replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.startsWith('0')) return `92${d.slice(1)}`;
    return d;
  })();

  const waUrl = cleanWaDigits
    ? `https://wa.me/${cleanWaDigits}?text=${encodeURIComponent(whatsappText)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleThermalPrint = () => {
    document.body.classList.add('printing-receipt');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-receipt');
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-md overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gray-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold">
              80mm Thermal Print &amp; WhatsApp Bill
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10"
            aria-label="Close receipt modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-5 pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('bill')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 ${
              mode === 'bill'
                ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                : 'bg-gray-50 text-gray-700 border-gray-200'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Customer Bill (80mm)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('kot')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 ${
              mode === 'kot'
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-gray-50 text-gray-700 border-gray-200'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Kitchen KOT Slip</span>
          </button>
        </div>

        {/* 80mm Preview Paper */}
        <div className="p-5 flex justify-center bg-gray-100 mt-3 max-h-[55vh] overflow-y-auto">
          <div
            id="thermal-receipt-print-area"
            className="w-[302px] bg-white text-black font-mono text-[11px] leading-snug p-4 border border-dashed border-gray-300 shadow-sm"
          >
            <div className="text-center border-b border-dashed border-gray-400 pb-2.5 mb-2.5">
              <div className="text-sm font-extrabold uppercase tracking-tight">
                {settings.restaurantName}
              </div>
              <div className="text-[10px] font-semibold">{branch.name}</div>
              <div className="text-[10px] text-gray-600">{branch.address}</div>
              <div className="text-[10px] text-gray-600">Tel: {branch.phone}</div>
              <div className="mt-1.5 inline-block px-2 py-0.5 border border-black text-[10px] font-bold">
                {mode === 'kot' ? 'KITCHEN ORDER TICKET (KOT)' : 'TAX / CUSTOMER RECEIPT'}
              </div>
            </div>

            <div className="space-y-0.5 border-b border-dashed border-gray-400 pb-2 mb-2 text-[10px]">
              <div className="flex justify-between">
                <span>Ref / No:</span>
                <span className="font-bold">{summary.receiptNo}</span>
              </div>
              {summary.tokenNumber && (
                <div className="flex justify-between">
                  <span>Token:</span>
                  <span className="font-bold">{summary.tokenNumber}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Order / Table:</span>
                <span className="font-bold text-right">{summary.label}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{summary.date}</span>
              </div>
              {summary.customerName && (
                <div className="flex justify-between">
                  <span>Guest:</span>
                  <span className="font-bold">{summary.customerName}</span>
                </div>
              )}
              {summary.customerPhone && (
                <div className="flex justify-between">
                  <span>Phone:</span>
                  <span>{summary.customerPhone}</span>
                </div>
              )}
              {summary.deliveryAddress && (
                <div>
                  <span className="font-bold">Addr:</span> {summary.deliveryAddress}
                </div>
              )}
              {summary.riderName && (
                <div className="flex justify-between">
                  <span>Rider:</span>
                  <span className="font-bold">{summary.riderName}</span>
                </div>
              )}
            </div>

            {mode === 'kot' ? (
              <div className="space-y-1.5 border-b border-dashed border-gray-400 pb-2.5 mb-2">
                <div className="flex justify-between font-bold border-b border-gray-300 pb-1">
                  <span>QTY · ITEM</span>
                  <span>STATION</span>
                </div>
                {billItems.map((it) => (
                  <div key={it.id} className="space-y-0.5">
                    <div className="flex justify-between font-bold text-xs">
                      <span>
                        {it.qty}x {it.name}
                      </span>
                      <span>[{it.station}]</span>
                    </div>
                    {it.notes && (
                      <div className="text-[10px] pl-3">Note: {it.notes}</div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="space-y-1 border-b border-dashed border-gray-400 pb-2 mb-2">
                  <div className="flex justify-between font-bold border-b border-gray-300 pb-1">
                    <span>ITEM</span>
                    <span>AMT</span>
                  </div>
                  {billItems.map((it) => (
                    <div key={it.id} className="flex justify-between gap-2">
                      <span className="flex-1">
                        {it.qty}x {it.name}
                      </span>
                      <span className="font-bold tabular-nums">
                        {currency}
                        {it.total}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-0.5 border-b border-dashed border-gray-400 pb-2 mb-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="tabular-nums">
                      {currency}
                      {summary.subtotal}
                    </span>
                  </div>
                  {summary.discountTotal > 0 && (
                    <div className="flex justify-between">
                      <span>Discount:</span>
                      <span className="tabular-nums">
                        -{currency}
                        {summary.discountTotal}
                      </span>
                    </div>
                  )}
                  {summary.loyaltyDiscount > 0 && (
                    <div className="flex justify-between">
                      <span>Loyalty Redeem:</span>
                      <span className="tabular-nums">
                        -{currency}
                        {summary.loyaltyDiscount}
                      </span>
                    </div>
                  )}
                  {summary.gstAmount > 0 && (
                    <div className="flex justify-between">
                      <span>GST ({summary.gstPct}%):</span>
                      <span className="tabular-nums">
                        {currency}
                        {summary.gstAmount}
                      </span>
                    </div>
                  )}
                  {summary.serviceChargeAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Service Charge ({summary.serviceChargePct}%):</span>
                      <span className="tabular-nums">
                        {currency}
                        {summary.serviceChargeAmount}
                      </span>
                    </div>
                  )}
                  {summary.deliveryFee > 0 && (
                    <div className="flex justify-between">
                      <span>Delivery Charges:</span>
                      <span className="tabular-nums">
                        {currency}
                        {summary.deliveryFee}
                      </span>
                    </div>
                  )}
                  {summary.tipAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Staff Tip:</span>
                      <span className="tabular-nums">
                        {currency}
                        {summary.tipAmount}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs font-extrabold pt-1 border-t border-gray-300">
                    <span>GRAND TOTAL:</span>
                    <span className="tabular-nums">
                      {currency}
                      {summary.total}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span>Payment:</span>
                    <span className="font-bold">{summary.method}</span>
                  </div>
                </div>
              </>
            )}

            <div className="text-center text-[10px] space-y-0.5 pt-1">
              <div className="font-bold">Thank You! Shukriya!</div>
              <div className="text-gray-600">Powered by {settings.brandName}</div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-5 space-y-3 bg-white border-t border-gray-200">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={waPhone}
              onChange={(e) => setWaPhone(e.target.value)}
              placeholder="WhatsApp Number (e.g. 03001234567)"
              className="flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(whatsappText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  // ignore clipboard restrictions
                }
              }}
              className="px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleThermalPrint}
              className="py-2.5 px-3 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print {mode === 'kot' ? 'KOT Slip' : '80mm Bill'}</span>
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
