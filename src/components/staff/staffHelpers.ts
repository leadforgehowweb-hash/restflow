import QRCode from 'qrcode';
import {
  AttendanceRecord,
  ROLE_LABELS,
  RoleId,
  StaffGender,
  StaffMember,
} from '../../types/restaurant';

export const ROLES: RoleId[] = ['owner', 'manager', 'waiter', 'chef', 'cashier'];

export const ROLE_URDU: Record<RoleId, string> = {
  owner: 'مالک',
  manager: 'مینیجر',
  waiter: 'ویٹر',
  chef: 'شیف',
  cashier: 'کیشیئر',
};

export const WEEK_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'None',
];

export interface BioFormState {
  employeeCode: string;
  name: string;
  fatherName: string;
  gender: StaffGender;
  role: RoleId;
  email: string;
  phone: string;
  address: string;
  emergencyContactName: string;
  emergencyPhone: string;
  cnic: string;
  bloodGroup: string;
  joiningDate: string;
  dutyInTime: string;
  dutyOutTime: string;
  weeklyOffDay: string;
  assignedDutyZone: string;
  assignedTableFrom: string;
  assignedTableTo: string;
  assignedDutyNote: string;
  baseSalary: string;
  advanceTaken: string;
  pin: string;
  photoUrl: string | null;
}

export interface AttendanceStaffStats {
  todayOpen: AttendanceRecord | null;
  todayLatest: AttendanceRecord | null;
  weeklyMinutes: number;
  monthlyMinutes: number;
  yearlyMinutes: number;
  leaveCountYear: number;
  leaveCountMonth: number;
  presentDaysMonth: number;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function getLocalDateKey(ts = Date.now()): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function formatTimeShort(ts: number | null): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function waiterQrUrl(st: StaffMember): string {
  if (typeof window === 'undefined') return `/?mode=waiter&waiterId=${st.id}`;
  return `${window.location.origin}/?mode=waiter&waiterId=${encodeURIComponent(st.id)}`;
}

export function resizeImageToJpegDataUrl(
  source: HTMLImageElement | HTMLVideoElement,
  srcWidth: number,
  srcHeight: number,
  maxSide = 400
): string {
  const canvas = document.createElement('canvas');
  canvas.width = maxSide;
  canvas.height = maxSide;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const side = Math.min(srcWidth, srcHeight);
  const sx = (srcWidth - side) / 2;
  const sy = (srcHeight - side) / 2;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, maxSide, maxSide);
  ctx.drawImage(source, sx, sy, side, side, 0, 0, maxSide, maxSide);
  return canvas.toDataURL('image/jpeg', 0.84);
}

export async function downloadStaffIdCardPng(
  cardTarget: StaffMember,
  restaurantName: string,
  brandName: string
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1320;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const drawRoundedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    stroke?: string
  ) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };

  // FRONT CARD
  drawRoundedRect(24, 24, 624, 412, 22, '#FFFFFF', '#E5E7EB');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(24, 24, 624, 92, [22, 22, 0, 0]);
  ctx.clip();
  ctx.fillStyle = '#8B1E3F';
  ctx.fillRect(24, 24, 624, 92);
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(restaurantName.toUpperCase(), 48, 66);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`${brandName} · OFFICIAL STAFF ID`, 48, 94);

  const codeText = cardTarget.employeeCode || cardTarget.id.toUpperCase();
  drawRoundedRect(468, 46, 156, 44, 10, '#111827');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(codeText, 546, 74);
  ctx.textAlign = 'left';

  // Photo
  drawRoundedRect(48, 140, 136, 160, 14, '#F9FAFB', '#D1D5DB');
  if (cardTarget.photoUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(50, 142, 132, 156, 12);
        ctx.clip();
        ctx.drawImage(img, 50, 142, 132, 156);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = cardTarget.photoUrl || '';
    });
  } else {
    ctx.fillStyle = '#8B1E3F';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(getInitials(cardTarget.name), 116, 232);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(cardTarget.name, 206, 168);

  ctx.fillStyle = '#4B5563';
  ctx.font = '15px sans-serif';
  const relationPrefix = cardTarget.gender === 'female' ? 'D/O' : 'S/O';
  ctx.fillText(`${relationPrefix}: ${cardTarget.fatherName || '—'}`, 206, 198);

  drawRoundedRect(206, 214, 210, 32, 8, '#FDF2F4', '#F5C2CE');
  ctx.fillStyle = '#8B1E3F';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(
    `${ROLE_LABELS[cardTarget.role].toUpperCase()} · ${
      cardTarget.gender === 'female' ? 'FEMALE' : 'GENTS'
    }`,
    220,
    235
  );

  ctx.fillStyle = '#374151';
  ctx.font = '15px sans-serif';
  ctx.fillText(`Mobile: ${cardTarget.phone || '—'}`, 206, 274);
  ctx.fillText(
    `Shift: ${cardTarget.dutyInTime || '09:00'} – ${cardTarget.dutyOutTime || '18:00'}`,
    206,
    300
  );

  const qrDataUrl = await QRCode.toDataURL(waiterQrUrl(cardTarget), {
    width: 120,
    margin: 1,
  });
  await new Promise<void>((resolve) => {
    const qImg = new Image();
    qImg.onload = () => {
      drawRoundedRect(504, 150, 120, 120, 10, '#FFFFFF', '#E5E7EB');
      ctx.drawImage(qImg, 510, 156, 108, 108);
      resolve();
    };
    qImg.onerror = () => resolve();
    qImg.src = qrDataUrl;
  });
  ctx.fillStyle = '#6B7280';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCAN HAZRI / QR', 564, 288);
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#E5E7EB';
  ctx.beginPath();
  ctx.moveTo(48, 344);
  ctx.lineTo(624, 344);
  ctx.stroke();

  ctx.fillStyle = '#6B7280';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Joining: ${cardTarget.joiningDate || '2024'}`, 48, 376);
  ctx.fillText(`CNIC: ${cardTarget.cnic || 'Verified on File'}`, 230, 376);
  ctx.fillStyle = '#8B1E3F';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Authorized Sign', 515, 376);

  // BACK CARD
  drawRoundedRect(672, 24, 624, 412, 22, '#FFFFFF', '#E5E7EB');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(672, 24, 624, 64, [22, 22, 0, 0]);
  ctx.clip();
  ctx.fillStyle = '#111827';
  ctx.fillRect(672, 24, 624, 64);
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('EMERGENCY & BIO-DATA RECORD (BACK SIDE)', 696, 63);

  drawRoundedRect(696, 110, 576, 118, 14, '#FEF2F2', '#FECACA');
  ctx.fillStyle = '#B91C1C';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('IN CASE OF EMERGENCY / FAMILY CONTACT:', 716, 142);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    `Relative: ${cardTarget.emergencyContactName || cardTarget.fatherName || 'Family Guardian'}`,
    716,
    176
  );
  ctx.fillStyle = '#991B1B';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`Phone: ${cardTarget.emergencyPhone || cardTarget.phone || '—'}`, 716, 210);

  ctx.fillStyle = '#374151';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('HOME ADDRESS:', 696, 260);
  ctx.fillStyle = '#111827';
  ctx.font = '16px sans-serif';
  ctx.fillText((cardTarget.address || 'Lahore, Pakistan').slice(0, 62), 696, 286);

  ctx.fillStyle = '#4B5563';
  ctx.font = '14px sans-serif';
  ctx.fillText(
    `Blood: ${cardTarget.bloodGroup || '—'}  |  Off Day: ${cardTarget.weeklyOffDay || 'Sunday'}`,
    696,
    330
  );
  ctx.fillText(
    `Duty: ${cardTarget.assignedDutyZone || 'Main Hall'} ${
      cardTarget.assignedTableFrom && cardTarget.assignedTableTo
        ? `(T${cardTarget.assignedTableFrom}-T${cardTarget.assignedTableTo})`
        : ''
    }`,
    696,
    356
  );

  ctx.fillStyle = '#6B7280';
  ctx.font = '12px sans-serif';
  ctx.fillText(
    'Scan this card at Main System Desk for Check-In (Hazri) & Check-Out (Chutti).',
    696,
    406
  );

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${codeText}-staff-id-card.png`;
  a.click();
}
