import React from 'react';
import { CheckCircle2, Mail, Minus, Plus, Receipt, Star } from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import {
  PaymentMethod,
  PaymentRecord,
  PortionSize,
  TableState,
} from '../../types/restaurant';
import { GuestLangMode, URDU_DISHES, URDU_PAY_METHODS, bi } from '../../utils/urduGuestCopy';
import { GuestTab } from './types';

interface GuestPayTabProps {
  table: TableState;
  lang: GuestLangMode;
  currency: string;
  latestPayment: PaymentRecord | null;
  receiptEmail: string;
  setReceiptEmail: (email: string) => void;
  emailSent: boolean;
  setEmailSent: (sent: boolean) => void;
  reviewSubmitted: boolean;
  setReviewSubmitted: (sub: boolean) => void;
  reviewRating: number;
  setReviewRating: (r: number) => void;
  reviewComment: string;
  setReviewComment: (c: string) => void;
  billItems: {
    menuItemId: string;
    name: string;
    size: PortionSize;
    qty: number;
    lineTotal: number;
  }[];
  billGrandTotal: number;
  splitWays: number;
  setSplitWays: React.Dispatch<React.SetStateAction<number>>;
  perPersonAmount: number;
  tipPct: number;
  setTipPct: (pct: number) => void;
  payMethod: PaymentMethod;
  setPayMethod: (m: PaymentMethod) => void;
  paying: boolean;
  handlePayBill: () => void;
  setActiveTab: (tab: GuestTab) => void;
  apiCall: ApiCallFn;
}

export const GuestPayTab: React.FC<GuestPayTabProps> = ({
  table,
  lang,
  currency,
  latestPayment,
  receiptEmail,
  setReceiptEmail,
  emailSent,
  setEmailSent,
  reviewSubmitted,
  setReviewSubmitted,
  reviewRating,
  setReviewRating,
  reviewComment,
  setReviewComment,
  billItems,
  billGrandTotal,
  splitWays,
  setSplitWays,
  perPersonAmount,
  tipPct,
  setTipPct,
  payMethod,
  setPayMethod,
  paying,
  handlePayBill,
  setActiveTab,
  apiCall,
}) => {
  return (
    <div className="space-y-3">
      {latestPayment ? (
        <div className="space-y-3">
          <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-[#8B1E3F]" />
                {bi(lang, `Receipt ${latestPayment.receiptNumber}`, 'ڈیجیٹل رسید')}
              </span>
              <span className="text-xs font-semibold text-emerald-700">
                {bi(lang, 'Paid', 'ادا شدہ')} · {latestPayment.method}
              </span>
            </div>
            <div className="text-xs space-y-1 border-t border-b border-gray-100 py-2">
              <div className="flex justify-between text-gray-600">
                <span>{bi(lang, 'Subtotal', 'کل رقم')}</span>
                <span className="font-mono">
                  {currency}
                  {latestPayment.subtotal}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>{bi(lang, 'Tip', 'ٹپ')}</span>
                <span className="font-mono">
                  {currency}
                  {latestPayment.tipAmount}
                </span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 text-sm pt-1">
                <span>{bi(lang, 'Total Paid', 'مکمل ادائیگی')}</span>
                <span className="font-mono">
                  {currency}
                  {latestPayment.total}
                </span>
              </div>
            </div>
            {emailSent ? (
              <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {bi(lang, `Sent to ${receiptEmail}`, 'رسید ای میل کر دی گئی')}
                </span>
              </div>
            ) : (
              <div className="flex gap-1.5">
                <input
                  type="email"
                  value={receiptEmail}
                  onChange={(e) => setReceiptEmail(e.target.value)}
                  placeholder={lang === 'ur' ? 'رسید کے لیے ای میل' : 'Email for receipt'}
                  className="flex-1 text-xs border border-gray-200 rounded-lg px-2.5 py-2"
                />
                <button
                  onClick={async () => {
                    const r = await apiCall(
                      '/api/guest/receipt-email',
                      'POST',
                      { paymentId: latestPayment.id, email: receiptEmail },
                      'Receipt emailed!'
                    );
                    if (r.ok) setEmailSent(true);
                  }}
                  className="px-3 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold"
                >
                  <Mail className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-bold text-gray-900">
              {bi(lang, 'How was your meal?', 'کھانا کیسا لگا؟ ریویو دیں')}
            </div>
            {reviewSubmitted ? (
              <div className="text-xs font-semibold text-emerald-700">
                {bi(lang, `Review posted (${reviewRating}/5)`, 'شکریہ! ریویو پوسٹ ہو گیا')}
              </div>
            ) : (
              <>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      onClick={() => setReviewRating(s)}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          s <= reviewRating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    lang === 'ur' ? 'اپنی رائے لکھیں (اختیاری)' : 'Quick comment (optional)'
                  }
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
                />
                <button
                  onClick={async () => {
                    const r = await apiCall(
                      '/api/guest/review',
                      'POST',
                      {
                        paymentId: latestPayment.id,
                        rating: reviewRating,
                        comment: reviewComment,
                      },
                      'Review posted!'
                    );
                    if (r.ok) setReviewSubmitted(true);
                  }}
                  className="w-full py-2.5 rounded-lg bg-[#8B1E3F] text-white text-xs font-bold"
                >
                  {bi(lang, 'Post Review', 'ریویو پوسٹ کریں')}
                </button>
              </>
            )}
          </div>
        </div>
      ) : billItems.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 text-center space-y-2">
          <p className="text-xs font-bold text-gray-900">
            {bi(lang, `No open bill on ${table.label}`, 'ابھی کوئی بل موجود نہیں')}
          </p>
          <p className="text-[11px] text-gray-500">
            {bi(
              lang,
              'Order from the QR menu first.',
              'ادائیگی کے لیے پہلے مینو سے آرڈر دیں۔'
            )}
          </p>
          <button
            onClick={() => setActiveTab('menu')}
            className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold"
          >
            {bi(lang, 'Open Menu', 'مینو کھولیں')}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2">
            <div className="flex justify-between text-xs font-bold text-gray-900">
              <span>{bi(lang, `Table ${table.number} Bill`, 'ٹیبل کا بل')}</span>
              <span className="font-mono">
                {currency}
                {billGrandTotal}
              </span>
            </div>
            <div className="divide-y divide-gray-100 text-xs">
              {billItems.map((b, idx) => {
                const urD = URDU_DISHES[b.menuItemId];
                return (
                  <div key={idx} className="py-1.5 flex justify-between">
                    <span className="text-gray-600">
                      {lang === 'ur' && urD ? urD.name : b.name} ({b.size}) ×{b.qty}
                    </span>
                    <span className="font-mono font-semibold">
                      {currency}
                      {b.lineTotal}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-gray-900">
                {bi(
                  lang,
                  `Split ${splitWays} ways · ${currency}${perPersonAmount} each`,
                  `${splitWays} حصوں میں تقسیم`
                )}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setSplitWays((w) => Math.max(1, w - 1))}
                  className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  onClick={() => setSplitWays((w) => Math.min(8, w + 1))}
                  className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[0, 5, 10, 15].map((p) => (
                <button
                  key={p}
                  onClick={() => setTipPct(p)}
                  className={`py-1.5 rounded-lg text-xs font-semibold border ${
                    tipPct === p
                      ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                      : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  {lang === 'ur' ? `ٹپ ${p}%` : `Tip ${p}%`}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(['JazzCash', 'Card', 'Bank Transfer', 'Cash'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setPayMethod(m)}
                  className={`py-2 px-2 rounded-lg text-[11px] font-semibold border ${
                    payMethod === m
                      ? 'border-[#8B1E3F] bg-[#8B1E3F]/5 text-[#8B1E3F]'
                      : 'border-gray-200 text-gray-700'
                  }`}
                >
                  {bi(lang, m, URDU_PAY_METHODS[m] || m)}
                </button>
              ))}
            </div>

            <button
              disabled={paying}
              onClick={handlePayBill}
              className="w-full min-h-[44px] rounded-xl bg-[#8B1E3F] text-white text-xs font-bold hover:bg-[#731834]"
            >
              {paying
                ? bi(lang, 'Settling...', 'ادائیگی ہو رہی ہے...')
                : bi(
                    lang,
                    `Pay ${currency}${billGrandTotal}`,
                    `${currency}${billGrandTotal} ادا کریں`
                  )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
