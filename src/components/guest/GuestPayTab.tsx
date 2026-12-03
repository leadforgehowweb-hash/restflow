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
  const isUr = lang === 'ur';

  return (
    <div className="space-y-4 pb-2">
      {latestPayment ? (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-[#8B1E3F]" />
                <span>{bi(lang, `Receipt ${latestPayment.receiptNumber}`, 'ڈیجیٹل رسید')}</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                {bi(lang, 'Paid', 'ادا شدہ')} · {latestPayment.method}
              </span>
            </div>
            <div className="text-xs space-y-1.5 border-t border-b border-stone-100 py-2.5">
              <div className="flex justify-between text-stone-500">
                <span>{bi(lang, 'Subtotal', 'کل رقم')}</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {latestPayment.subtotal}
                </span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>{bi(lang, 'Tip', 'ٹپ')}</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {latestPayment.tipAmount}
                </span>
              </div>
              <div className="flex justify-between font-extrabold text-stone-900 text-sm pt-1">
                <span>{bi(lang, 'Total Paid', 'کل ادائیگی')}</span>
                <span className="font-mono tabular-nums">
                  {currency}
                  {latestPayment.total}
                </span>
              </div>
            </div>
            {emailSent ? (
              <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{bi(lang, `Sent to ${receiptEmail}`, 'رسید ای میل کر دی گئی')}</span>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="email"
                  value={receiptEmail}
                  onChange={(e) => setReceiptEmail(e.target.value)}
                  placeholder={isUr ? 'رسید کے لیے ای میل' : 'Email for receipt'}
                  className="flex-1 h-10 text-xs border border-stone-200 rounded-xl px-3"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const r = await apiCall(
                      '/api/guest/receipt-email',
                      'POST',
                      { paymentId: latestPayment.id, email: receiptEmail },
                      'Receipt emailed!'
                    );
                    if (r.ok) setEmailSent(true);
                  }}
                  className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center"
                >
                  <Mail className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
            <div className={`text-xs font-extrabold text-stone-900 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
              {bi(lang, 'Rate Your Meal', 'کھانے کا ریویو دیں')}
            </div>
            {reviewSubmitted ? (
              <div className="text-xs font-bold text-emerald-700">
                {bi(lang, `Posted (${reviewRating}/5)`, 'شکریہ! ریویو جمع ہو گیا')}
              </div>
            ) : (
              <>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewRating(s)}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          s <= reviewRating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={isUr ? 'اپنی رائے لکھیں...' : 'Quick comment (optional)'}
                  className="w-full h-10 text-xs border border-stone-200 rounded-xl px-3"
                />
                <button
                  type="button"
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
                  className="w-full min-h-[42px] rounded-xl bg-[#8B1E3F] text-white text-xs font-bold"
                >
                  {bi(lang, 'Submit', 'جمع کریں')}
                </button>
              </>
            )}
          </div>
        </div>
      ) : billItems.length === 0 ? (
        <div className="bg-white border border-stone-200/80 rounded-3xl p-8 text-center space-y-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <p className={`text-sm font-extrabold text-stone-900 ${isUr ? 'font-urdu leading-[1.9]' : ''}`}>
            {bi(lang, 'No open bill', 'ابھی کوئی بل موجود نہیں')}
          </p>
          <p className={`text-xs text-stone-500 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            {bi(lang, 'Order from the menu first.', 'پہلے مینو سے آرڈر دیں۔')}
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className="px-5 py-2.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold"
          >
            {bi(lang, 'Open Menu', 'مینو کھولیں')}
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-2.5">
            <div className="flex justify-between text-xs font-extrabold text-stone-900">
              <span>{bi(lang, `Table ${table.number} Bill`, 'ٹیبل بل')}</span>
              <span className="font-mono text-sm tabular-nums">
                {currency}
                {billGrandTotal}
              </span>
            </div>
            <div className="divide-y divide-stone-100 text-xs">
              {billItems.map((b, idx) => {
                const urD = URDU_DISHES[b.menuItemId];
                return (
                  <div key={idx} className="py-2 flex justify-between gap-2">
                    <span className={`text-stone-600 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
                      {isUr && urD ? urD.name : b.name} ({b.size}) ×{b.qty}
                    </span>
                    <span className="font-mono font-bold text-stone-900 tabular-nums shrink-0">
                      {currency}
                      {b.lineTotal}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-stone-900">
                {bi(
                  lang,
                  `Split ${splitWays}× · ${currency}${perPersonAmount}/person`,
                  `${splitWays} حصے · فی کس ${currency}${perPersonAmount}`
                )}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSplitWays((w) => Math.max(1, w - 1))}
                  className="w-8 h-8 rounded-xl border border-stone-200 flex items-center justify-center"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSplitWays((w) => Math.min(8, w + 1))}
                  className="w-8 h-8 rounded-xl border border-stone-200 flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[0, 5, 10, 15].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setTipPct(p)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-colors ${
                    tipPct === p
                      ? 'bg-[#8B1E3F] text-white border-[#8B1E3F]'
                      : 'bg-white text-stone-700 border-stone-200'
                  }`}
                >
                  {isUr ? `${p}% ٹپ` : `${p}% Tip`}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['JazzCash', 'Card', 'Bank Transfer', 'Cash'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMethod(m)}
                  className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                    payMethod === m
                      ? 'border-[#8B1E3F] bg-[#8B1E3F]/5 text-[#8B1E3F]'
                      : 'border-stone-200 text-stone-700'
                  } ${isUr ? 'font-urdu leading-[1.7]' : ''}`}
                >
                  {bi(lang, m, URDU_PAY_METHODS[m] || m)}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={paying}
              onClick={handlePayBill}
              className="w-full min-h-[48px] rounded-2xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-extrabold active:scale-[0.99] transition-all"
            >
              {paying
                ? bi(lang, 'Processing...', 'ادائیگی ہو رہی ہے...')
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
