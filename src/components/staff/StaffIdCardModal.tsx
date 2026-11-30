import React, { useState } from 'react';
import { CreditCard, Download, Edit3, Printer, X } from 'lucide-react';
import { ROLE_LABELS, StaffMember } from '../../types/restaurant';
import { QrCodeSvg } from '../QrCodeSvg';
import {
  ROLE_URDU,
  downloadStaffIdCardPng,
  getInitials,
  waiterQrUrl,
} from './staffHelpers';

interface StaffIdCardModalProps {
  cardTarget: StaffMember;
  restaurantName: string;
  brandName: string;
  onClose: () => void;
  onEditBio: (s: StaffMember) => void;
}

export const StaffIdCardModal: React.FC<StaffIdCardModalProps> = ({
  cardTarget,
  restaurantName,
  brandName,
  onClose,
  onEditBio,
}) => {
  const [downloadingPng, setDownloadingPng] = useState(false);

  const handlePrintIdCard = () => {
    document.body.classList.add('printing-id-card');
    const cleanup = () => {
      document.body.classList.remove('printing-id-card');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 80);
  };

  const handleDownload = async () => {
    setDownloadingPng(true);
    try {
      await downloadStaffIdCardPng(cardTarget, restaurantName, brandName);
    } finally {
      setDownloadingPng(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl border border-gray-200 p-6 space-y-5 my-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                Staff ID Card Preview &amp; Print · {cardTarget.name} (
                {cardTarget.employeeCode || cardTarget.id.toUpperCase()})
              </span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Is card ka QR scan kar ke waiter ki Hazri (IN) aur Chutti (OUT) lag sakti hai, aur yeh card print/download bhi hota hai.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          id="staff-id-card-print-area"
          className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-gray-50 p-4 rounded-xl border border-gray-200"
        >
          {/* Front Side */}
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm flex flex-col justify-between">
            <div className="bg-[#8B1E3F] text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/logohowweb.webp"
                  alt={brandName}
                  className="w-9 h-9 rounded-lg object-cover border border-white/30 bg-black shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold tracking-wide uppercase truncate">
                    {restaurantName}
                  </div>
                  <div className="text-[10px] text-amber-200 font-semibold truncate">
                    {brandName} · OFFICIAL STAFF ID
                  </div>
                </div>
              </div>
              <div className="bg-gray-900 text-white font-mono font-bold text-xs px-2.5 py-1 rounded-md border border-white/20 shrink-0">
                {cardTarget.employeeCode || cardTarget.id.toUpperCase()}
              </div>
            </div>

            <div className="p-4 flex gap-3.5 items-start">
              {cardTarget.photoUrl ? (
                <img
                  src={cardTarget.photoUrl}
                  alt={cardTarget.name}
                  className="w-24 h-28 rounded-xl object-cover border-2 border-[#8B1E3F]/20 shrink-0"
                />
              ) : (
                <div className="w-24 h-28 rounded-xl bg-[#8B1E3F]/10 border border-[#8B1E3F]/20 flex items-center justify-center text-2xl font-extrabold text-[#8B1E3F] shrink-0">
                  {getInitials(cardTarget.name)}
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-base font-extrabold text-gray-900 truncate">
                  {cardTarget.name}
                </div>
                <div className="text-xs text-gray-600">
                  {cardTarget.gender === 'female' ? 'D/O' : 'S/O'}:{' '}
                  <span className="font-semibold text-gray-800">
                    {cardTarget.fatherName || '—'}
                  </span>
                </div>
                <div className="inline-block px-2 py-0.5 rounded bg-[#8B1E3F]/10 text-[#8B1E3F] text-[11px] font-bold">
                  {ROLE_LABELS[cardTarget.role]} ({ROLE_URDU[cardTarget.role]}) ·{' '}
                  {cardTarget.gender === 'female' ? 'Female' : 'Gents'}
                </div>
                <div className="text-xs text-gray-700 font-mono pt-1">
                  {cardTarget.phone || '—'}
                </div>
                <div className="text-[11px] text-gray-500">
                  Shift:{' '}
                  <strong className="text-gray-800">
                    {cardTarget.dutyInTime || '09:00'} – {cardTarget.dutyOutTime || '18:00'}
                  </strong>
                </div>
              </div>

              <div className="shrink-0 text-center">
                <div className="p-1 bg-white border border-gray-200 rounded-lg">
                  <QrCodeSvg value={waiterQrUrl(cardTarget)} size={66} />
                </div>
                <div className="text-[9px] font-bold text-gray-500 mt-1">HAZRI QR</div>
              </div>
            </div>

            <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-600">
              <span>Blood: {cardTarget.bloodGroup || '—'}</span>
              <span className="font-mono">CNIC: {cardTarget.cnic || 'On File'}</span>
              <span className="font-bold text-[#8B1E3F]">Authorized</span>
            </div>
          </div>

          {/* Back Side */}
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm flex flex-col justify-between">
            <div className="bg-gray-900 text-white px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide uppercase">
                Bio-Data &amp; Emergency Contact (Back)
              </span>
              <span className="text-[11px] font-mono text-amber-300">
                {cardTarget.employeeCode || cardTarget.id.toUpperCase()}
              </span>
            </div>

            <div className="p-4 space-y-3 flex-1">
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">
                  Emergency Family Contact · ایمرجنسی گھر کا نمبر
                </div>
                <div className="text-sm font-bold text-gray-900">
                  {cardTarget.emergencyContactName || cardTarget.fatherName || 'Family Contact'}
                </div>
                <div className="text-base font-mono font-extrabold text-rose-800">
                  {cardTarget.emergencyPhone || cardTarget.phone || '—'}
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <div className="text-[10px] font-bold uppercase text-gray-500">
                  Home Address · گھر کا پتہ
                </div>
                <div className="font-medium text-gray-900">
                  {cardTarget.address || 'Address on restaurant file'}
                </div>
              </div>

              <div className="text-[11px] text-gray-600 flex flex-wrap gap-x-4 gap-y-1">
                <span>Off Day: {cardTarget.weeklyOffDay || 'Sunday'}</span>
                <span>
                  Duty: {cardTarget.assignedDutyZone || 'Main Hall'}
                  {cardTarget.assignedTableFrom && cardTarget.assignedTableTo
                    ? ` (T${cardTarget.assignedTableFrom}–T${cardTarget.assignedTableTo})`
                    : ''}
                </span>
              </div>
            </div>

            <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-500 text-center">
              Scan Card QR at Main Terminal for Attendance (In / Out Chutti).
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              const t = cardTarget;
              onClose();
              onEditBio(t);
            }}
            className="px-3.5 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Bio / Photo</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloadingPng}
              onClick={handleDownload}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 text-xs font-semibold hover:bg-gray-50 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingPng ? 'Generating PNG...' : 'Download Card PNG'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintIdCard}
              className="px-4 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold hover:bg-[#731834] inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print ID Card · پرنٹ کارڈ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
