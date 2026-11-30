import React, { useEffect, useRef, useState } from 'react';
import { Camera, Trash2, Upload, UserCheck, X } from 'lucide-react';
import { ROLE_LABELS, RoleId, StaffMember } from '../../types/restaurant';
import { BioFormState, ROLES, ROLE_URDU, WEEK_DAYS, resizeImageToJpegDataUrl } from './staffHelpers';

interface StaffBioModalProps {
  mode: 'add' | 'edit';
  editingStaff: StaffMember | null;
  bioForm: BioFormState;
  setBioForm: React.Dispatch<React.SetStateAction<BioFormState>>;
  tableZones: string[];
  currency: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StaffBioModal: React.FC<StaffBioModalProps> = ({
  mode,
  editingStaff,
  bioForm,
  setBioForm,
  tableZones,
  currency,
  onClose,
  onSubmit,
}) => {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera browser mein available nahi hai. Upload Photo button use karein.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 60);
    } catch {
      setCameraError(
        'Camera permission nahi mili ya device attach nahi hai. Aap neeche Upload Photo se image select kar sakte hain.'
      );
      stopCamera();
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const dataUrl = resizeImageToJpegDataUrl(video, video.videoWidth, video.videoHeight, 400);
    if (dataUrl) {
      setBioForm((prev) => ({ ...prev, photoUrl: dataUrl }));
    }
    stopCamera();
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCameraError('Sirf image file (JPG, PNG, WEBP) select karein.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const dataUrl = resizeImageToJpegDataUrl(img, img.width, img.height, 400);
        if (dataUrl) {
          setBioForm((prev) => ({ ...prev, photoUrl: dataUrl }));
          setCameraError(null);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={onSubmit}
        className="bg-white w-full max-w-2xl rounded-2xl border border-gray-200 p-6 space-y-5 my-auto max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#8B1E3F]" />
              <span>
                {mode === 'add'
                  ? 'Add Staff Member, Bio-Data & Duty Schedule'
                  : `Edit Bio-Data, Duty & Photo · ${editingStaff?.name}`}
              </span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Bio-data, Emergency numbers, Duty In/Out time, Tables duty aur Camera/Uploaded photo save karein.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Photo Camera & Upload Studio */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            {bioForm.photoUrl ? (
              <img
                src={bioForm.photoUrl}
                alt="Staff preview"
                className="w-24 h-24 rounded-xl object-cover border-2 border-[#8B1E3F]/40 bg-white shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 bg-white flex flex-col items-center justify-center text-gray-400 shrink-0 text-[11px] font-semibold">
                <Camera className="w-6 h-6 mb-1" />
                <span>No Photo</span>
              </div>
            )}

            <div className="space-y-2 flex-1 min-w-[220px]">
              <div className="text-xs font-bold text-gray-900">
                Staff / Waiter Picture (کیمرہ سے کھینچیں یا تصویر اپلوڈ کریں)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={cameraOpen ? stopCamera : startCamera}
                  className="px-3 py-1.5 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#731834]"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{cameraOpen ? 'Close Camera' : 'Take Photo (Camera)'}</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gray-100"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image (اپلوڈ)</span>
                </button>

                {bioForm.photoUrl && (
                  <button
                    type="button"
                    onClick={() => setBioForm((p) => ({ ...p, photoUrl: null }))}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {cameraError && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {cameraError}
            </div>
          )}

          {cameraOpen && (
            <div className="bg-black rounded-xl p-3 space-y-2">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-60 rounded-lg object-cover mx-auto"
              />
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture Photo · تصویر کھینچیں</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-3 py-2 rounded-lg bg-gray-700 text-white text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Identity & Bio Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Full Name · پورا نام *
            </label>
            <input
              required
              value={bioForm.name}
              onChange={(e) => setBioForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Bilal Ahmed"
              className="w-full border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Father&apos;s Name · والد کا نام
            </label>
            <input
              value={bioForm.fatherName}
              onChange={(e) => setBioForm((p) => ({ ...p, fatherName: e.target.value }))}
              placeholder="e.g. Muhammad Bashir"
              className="w-full border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Role · عہدہ</label>
            <select
              value={bioForm.role}
              onChange={(e) => setBioForm((p) => ({ ...p, role: e.target.value as RoleId }))}
              className="w-full border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]} ({ROLE_URDU[r]})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Gender · جنس</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBioForm((p) => ({ ...p, gender: 'male' }))}
                className={`py-2 rounded-lg border font-semibold ${
                  bioForm.gender === 'male'
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                Gents · مرد
              </button>
              <button
                type="button"
                onClick={() => setBioForm((p) => ({ ...p, gender: 'female' }))}
                className={`py-2 rounded-lg border font-semibold ${
                  bioForm.gender === 'female'
                    ? 'bg-rose-700 text-white border-rose-700'
                    : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                Female · خواتین
              </button>
            </div>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Unique ID Number · منفرد آئی ڈی
            </label>
            <input
              value={bioForm.employeeCode}
              onChange={(e) =>
                setBioForm((p) => ({ ...p, employeeCode: e.target.value.toUpperCase() }))
              }
              placeholder="Auto (e.g. SG-WTR-105)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              CNIC Number · شناختی کارڈ
            </label>
            <input
              value={bioForm.cnic}
              onChange={(e) => setBioForm((p) => ({ ...p, cnic: e.target.value }))}
              placeholder="35202-1234567-1"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Personal Phone · ذاتی نمبر
            </label>
            <input
              value={bioForm.phone}
              onChange={(e) => setBioForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+92 300 1234567"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Email</label>
            <input
              type="email"
              value={bioForm.email}
              onChange={(e) => setBioForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="Auto @spicegarden.pk"
              className="w-full border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-gray-700 block mb-1">
              Home Address · گھر کا پتہ
            </label>
            <input
              value={bioForm.address}
              onChange={(e) => setBioForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="House #, Street, Mohalla / Town, City"
              className="w-full border border-gray-200 rounded-lg px-3 py-2"
            />
          </div>

          <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3 sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-rose-900 block mb-1">
                Relative / Family Name · رشتہ دار کا نام
              </label>
              <input
                value={bioForm.emergencyContactName}
                onChange={(e) =>
                  setBioForm((p) => ({ ...p, emergencyContactName: e.target.value }))
                }
                placeholder="e.g. Tariq Mehmood (Father)"
                className="w-full border border-rose-200 bg-white rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-rose-900 block mb-1">
                Emergency / Family Phone · ایمرجنسی نمبر
              </label>
              <input
                value={bioForm.emergencyPhone}
                onChange={(e) =>
                  setBioForm((p) => ({ ...p, emergencyPhone: e.target.value }))
                }
                placeholder="+92 300 0000000"
                className="w-full border border-rose-200 bg-white rounded-lg px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-emerald-950 block mb-1">
                Duty In Time · ڈیوٹی شروع
              </label>
              <input
                type="time"
                value={bioForm.dutyInTime}
                onChange={(e) => setBioForm((p) => ({ ...p, dutyInTime: e.target.value }))}
                className="w-full border border-emerald-200 bg-white rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-emerald-950 block mb-1">
                Out / Chutti Time · چھٹی ٹائم
              </label>
              <input
                type="time"
                value={bioForm.dutyOutTime}
                onChange={(e) => setBioForm((p) => ({ ...p, dutyOutTime: e.target.value }))}
                className="w-full border border-emerald-200 bg-white rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-emerald-950 block mb-1">
                Weekly Off · ہفتہ وار چھٹی
              </label>
              <select
                value={bioForm.weeklyOffDay}
                onChange={(e) => setBioForm((p) => ({ ...p, weeklyOffDay: e.target.value }))}
                className="w-full border border-emerald-200 bg-white rounded-lg px-2.5 py-2"
              >
                {WEEK_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-gray-800 block mb-1">
                Assigned Section / Duty Zone
              </label>
              <select
                value={bioForm.assignedDutyZone}
                onChange={(e) =>
                  setBioForm((p) => ({ ...p, assignedDutyZone: e.target.value }))
                }
                className="w-full border border-emerald-200 bg-white rounded-lg px-2.5 py-2"
              >
                <option value="All Sections">All Sections</option>
                {tableZones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
                <option value="Kitchen Display (KDS)">Kitchen Display (KDS)</option>
                <option value="POS Counter">POS Counter</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-gray-800 block mb-1">
                Assigned Table From #
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={bioForm.assignedTableFrom}
                onChange={(e) =>
                  setBioForm((p) => ({ ...p, assignedTableFrom: e.target.value }))
                }
                placeholder="e.g. 1"
                className="w-full border border-emerald-200 bg-white rounded-lg px-2.5 py-2"
              />
            </div>

            <div>
              <label className="font-semibold text-gray-800 block mb-1">
                Assigned Table To #
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={bioForm.assignedTableTo}
                onChange={(e) =>
                  setBioForm((p) => ({ ...p, assignedTableTo: e.target.value }))
                }
                placeholder="e.g. 35"
                className="w-full border border-emerald-200 bg-white rounded-lg px-2.5 py-2"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="font-semibold text-gray-800 block mb-1">
                Daily Responsibility / Duty Note (آج کی ذمہ داری)
              </label>
              <input
                value={bioForm.assignedDutyNote}
                onChange={(e) =>
                  setBioForm((p) => ({ ...p, assignedDutyNote: e.target.value }))
                }
                placeholder="e.g. Family Hall Service, Water & Bill Assistance"
                className="w-full border border-emerald-200 bg-white rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:col-span-2">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Monthly Salary ({currency})
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={bioForm.baseSalary}
                onChange={(e) => setBioForm((p) => ({ ...p, baseSalary: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-2 font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Advance Taken ({currency})
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={bioForm.advanceTaken}
                onChange={(e) => setBioForm((p) => ({ ...p, advanceTaken: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-2 font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Blood Group</label>
              <select
                value={bioForm.bloodGroup}
                onChange={(e) => setBioForm((p) => ({ ...p, bloodGroup: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-2 bg-white"
              >
                {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Joining Date</label>
              <input
                type="date"
                value={bioForm.joiningDate}
                onChange={(e) => setBioForm((p) => ({ ...p, joiningDate: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          {mode === 'add' && (
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Optional Terminal PIN (4–6 digits)
              </label>
              <input
                type="password"
                value={bioForm.pin}
                onChange={(e) => setBioForm((p) => ({ ...p, pin: e.target.value }))}
                placeholder="Optional"
                className="w-full border border-gray-200 rounded-lg px-3 py-2"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#8B1E3F] text-white text-xs font-semibold hover:bg-[#731834]"
          >
            {mode === 'add' ? 'Create Staff & Assign Unique ID' : 'Save Bio & Duty Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};
