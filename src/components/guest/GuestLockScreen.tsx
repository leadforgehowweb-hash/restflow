import React, { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { PublicRestaurantState, TableState } from '../../types/restaurant';
import { GuestLangMode, URDU_ZONES, bi } from '../../utils/urduGuestCopy';

interface GuestLockScreenProps {
  state: PublicRestaurantState;
  table: TableState;
  lang: GuestLangMode;
  sessionEndedNotice: boolean;
  pendingRequestId: string | null;
  onSetPendingRequestId: (reqId: string | null) => void;
  onUnlockSuccess: (guestToken: string, sessionId: string, accessEpoch: number) => void;
  apiCall: ApiCallFn;
  onOpenStaffPreviewUnlock?: () => void;
  isStaffPreview?: boolean;
}

export const GuestLockScreen: React.FC<GuestLockScreenProps> = ({
  state,
  table,
  lang,
  sessionEndedNotice,
  pendingRequestId,
  onSetPendingRequestId,
  onUnlockSuccess,
  apiCall,
  onOpenStaffPreviewUnlock,
  isStaffPreview = false,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [guestCount, setGuestCount] = useState<number>(2);
  const [unlockingPin, setUnlockingPin] = useState(false);
  const [requestingCheckIn, setRequestingCheckIn] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const isUr = lang === 'ur';
  const urZone = URDU_ZONES[table.zone] || table.zone;
  const reqStatus = table.guestCheckInRequest?.status || null;
  const isWaitingForWaiter = Boolean(pendingRequestId && reqStatus === 'pending');
  const wasDeclined = reqStatus === 'declined' && !table.guestAccessLocked;

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockingPin) return;
    const clean = pinInput.replace(/\D/g, '').slice(0, 4);
    if (clean.length !== 4) {
      setPinError(
        bi(
          lang,
          'Please enter the 4-digit Table Code.',
          'براہِ کرم 4 ہندسوں کا ٹیبل کوڈ درج کریں۔'
        )
      );
      return;
    }
    setPinError(null);
    setUnlockingPin(true);
    const res = await apiCall<{
      guestToken: string;
      sessionId: string;
      accessEpoch: number;
    }>('/api/guest/unlock-pin', 'POST', {
      tableId: table.id,
      pin: clean,
    });
    setUnlockingPin(false);
    if (res.ok && res.data?.guestToken) {
      setPinInput('');
      onUnlockSuccess(
        res.data.guestToken,
        res.data.sessionId,
        res.data.accessEpoch
      );
    } else {
      setPinError(
        res.error ||
          bi(
            lang,
            'Incorrect code. Ask your waiter for the active 4-digit code.',
            'غلط کوڈ۔ اپنے ویٹر سے درست کوڈ پوچھیں۔'
          )
      );
    }
  };

  const handleRequestCheckIn = async () => {
    if (requestingCheckIn || table.guestAccessLocked) return;
    setPinError(null);
    setRequestingCheckIn(true);
    const res = await apiCall<{ requestId: string }>(
      '/api/guest/request-checkin',
      'POST',
      {
        tableId: table.id,
        guestCount,
      },
      bi(
        lang,
        'Activation request sent to waiter!',
        'ویٹر کو ٹیبل آن کرنے کی درخواست بھیج دی گئی!'
      )
    );
    setRequestingCheckIn(false);
    if (res.ok && res.data?.requestId) {
      onSetPendingRequestId(res.data.requestId);
    }
  };

  return (
    <div className="space-y-4 pb-6 pt-1">
      {/* Top Status Hero Card */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-5 shadow-[0_2px_10px_rgba(0,0,0,0.04)] text-center space-y-3">
        <div
          className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
            table.guestAccessLocked || sessionEndedNotice
              ? 'bg-amber-50 text-amber-700 border border-amber-200'
              : 'bg-[#8B1E3F]/10 text-[#8B1E3F] border border-[#8B1E3F]/20'
          }`}
        >
          {table.guestAccessLocked || sessionEndedNotice ? (
            <Lock className="w-7 h-7" />
          ) : (
            <ShieldCheck className="w-7 h-7" />
          )}
        </div>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-bold">
            <span>
              {isUr ? `ٹیبل ${table.number}` : `Table ${table.number}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{isUr ? urZone : table.zone}</span>
          </div>

          <h2
            className={`text-base font-extrabold text-stone-900 ${
              isUr ? 'font-urdu text-lg leading-[1.9]' : ''
            }`}
          >
            {table.guestAccessLocked
              ? bi(lang, 'Table Ordering Locked', 'ٹیبل آرڈرنگ بند ہے')
              : sessionEndedNotice
              ? bi(lang, 'Table Visit Ended', 'آپ کا ٹیبل سیشن ختم ہو گیا')
              : bi(lang, 'Activate Your Table', 'اپنی ٹیبل فعال کریں')}
          </h2>

          <p
            className={`text-xs text-stone-500 leading-relaxed max-w-[290px] mx-auto ${
              isUr ? 'font-urdu leading-[1.9]' : ''
            }`}
          >
            {table.guestAccessLocked
              ? bi(
                  lang,
                  'Ordering is currently paused by restaurant staff. Please speak to your waiter.',
                  'اسٹاف نے اس ٹیبل کی آرڈرنگ عارضی طور پر بند کی ہے۔ براہِ کرم ویٹر سے رابطہ کریں۔'
                )
              : sessionEndedNotice
              ? bi(
                  lang,
                  'Thank you for dining with us! To start a new visit at this table, verify below.',
                  'تشریف آوری کا شکریہ! نیا آرڈر شروع کرنے کے لیے نیچے تصدیق کریں۔'
                )
              : bi(
                  lang,
                  'To stop fake orders from outside, please unlock while seated at this table.',
                  'جعلی آرڈرز روکنے کے لیے، براہِ کرم ٹیبل پر بیٹھ کر تصدیق کریں۔'
                )}
          </p>
        </div>

        {isStaffPreview && onOpenStaffPreviewUnlock && (
          <button
            type="button"
            onClick={onOpenStaffPreviewUnlock}
            className="w-full min-h-[42px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Staff Preview · Unlock Immediately</span>
          </button>
        )}
      </div>

      {!table.guestAccessLocked && (
        <>
          {/* Method 1: 1-Tap Ask Waiter */}
          <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#8B1E3F]/10 text-[#8B1E3F] flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div
                  className={`text-xs font-extrabold text-stone-900 ${
                    isUr ? 'font-urdu leading-[1.8]' : ''
                  }`}
                >
                  {bi(lang, 'Option 1 · Ask Waiter (1 Tap)', 'طریقہ 1 · ویٹر سے ٹیبل آن کروائیں')}
                </div>
                <div className="text-[11px] text-stone-500">
                  {bi(
                    lang,
                    'Waiter sees you at the table and unlocks instantly.',
                    'ویٹر آپ کو ٹیبل پر دیکھ کر فوراً مینو کھول دیں گے۔'
                  )}
                </div>
              </div>
            </div>

            {isWaitingForWaiter ? (
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-center">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
                  <Clock className="w-4 h-4 text-sky-600 animate-pulse" />
                  <span className={isUr ? 'font-urdu leading-[1.8]' : ''}>
                    {bi(
                      lang,
                      'Waiting for Waiter Approval...',
                      'ویٹر کی منظوری کا انتظار ہے...'
                    )}
                  </span>
                </div>
                <p
                  className={`text-[11px] text-sky-800 ${
                    isUr ? 'font-urdu leading-[1.8]' : ''
                  }`}
                >
                  {bi(
                    lang,
                    'Your phone will unlock automatically once approved.',
                    'منظور ہوتے ہی آپ کا فون خود بخود کھل جائے گا۔'
                  )}
                </p>
                <button
                  type="button"
                  onClick={handleRequestCheckIn}
                  disabled={requestingCheckIn}
                  className="text-[11px] font-bold text-sky-700 underline"
                >
                  {bi(lang, 'Ping Waiter Again', 'دوبارہ پیغام بھیجیں')}
                </button>
              </div>
            ) : (
              <>
                {wasDeclined && (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800 font-semibold">
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className={isUr ? 'font-urdu leading-[1.8]' : ''}>
                      {bi(
                        lang,
                        'Request declined — table appeared empty. Contact staff.',
                        'درخواست مسترد ہو گئی۔ براہِ کرم ریسٹورنٹ اسٹاف سے بات کریں۔'
                      )}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 bg-stone-50 border border-stone-200/80 rounded-2xl px-3 py-2">
                  <span
                    className={`text-[11px] font-bold text-stone-700 inline-flex items-center gap-1.5 ${
                      isUr ? 'font-urdu leading-[1.8]' : ''
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-stone-500" />
                    <span>{bi(lang, 'Guests', 'مہمان')}</span>
                  </span>
                  <div className="flex items-center gap-1" dir="ltr">
                    {[1, 2, 4, 6, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGuestCount(n)}
                        className={`w-8 h-8 rounded-xl text-xs font-mono font-bold transition-colors ${
                          guestCount === n
                            ? 'bg-[#8B1E3F] text-white'
                            : 'bg-white border border-stone-200 text-stone-700'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={requestingCheckIn}
                  onClick={handleRequestCheckIn}
                  className="w-full min-h-[48px] rounded-2xl bg-[#8B1E3F] hover:bg-[#731834] active:scale-[0.99] transition-all text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span className={isUr ? 'font-urdu text-sm leading-[1.8]' : ''}>
                    {requestingCheckIn
                      ? bi(lang, 'Sending...', 'بھیجا جا رہا ہے...')
                      : bi(
                          lang,
                          `I'm at Table ${table.number} · Activate`,
                          `میں ٹیبل ${table.number} پر ہوں · آن کریں`
                        )}
                  </span>
                </button>
              </>
            )}
          </div>

          {/* Method 2: 4-Digit Table Code */}
          <form
            onSubmit={handlePinSubmit}
            className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div
                  className={`text-xs font-extrabold text-stone-900 ${
                    isUr ? 'font-urdu leading-[1.8]' : ''
                  }`}
                >
                  {bi(lang, 'Option 2 · 4-Digit Table Code', 'طریقہ 2 · 4 ہندسوں کا ٹیبل کوڈ')}
                </div>
                <div className="text-[11px] text-stone-500">
                  {bi(
                    lang,
                    'Enter the code given by your waiter or host.',
                    'ویٹر سے ملا 4 ہندسوں کا کوڈ درج کریں۔'
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2" dir="ltr">
              <input
                type="tel"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError(null);
                }}
                placeholder="• • • •"
                aria-label="4-digit Table Code"
                className="flex-1 min-h-[46px] text-center font-mono text-lg font-extrabold tracking-[0.35em] rounded-2xl border border-stone-200 bg-stone-50 text-stone-900 focus:outline-none focus:border-[#8B1E3F]"
              />
              <button
                type="submit"
                disabled={unlockingPin || pinInput.length < 4}
                className="min-h-[46px] px-5 rounded-2xl bg-stone-900 hover:bg-black text-white text-xs font-extrabold disabled:opacity-40 shrink-0"
              >
                {unlockingPin
                  ? '...'
                  : bi(lang, 'Unlock', 'کھولیں')}
              </button>
            </div>

            {pinError && (
              <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {pinError}
              </p>
            )}
          </form>
        </>
      )}

      {/* Read-Only Menu Preview Hint */}
      <div className="text-center text-[11px] text-stone-400 px-3">
        {state.settings.restaurantName} · {bi(lang, 'Protected Table Ordering', 'محفوظ ٹیبل آرڈرنگ سسٹم')}
      </div>
    </div>
  );
};
