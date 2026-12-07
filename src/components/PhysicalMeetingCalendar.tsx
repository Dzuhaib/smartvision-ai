import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  LifeBuoy,
  Mail,
  MapPin,
  Phone,
  Ticket,
  User,
  Users,
  Video,
} from 'lucide-react';
import { CounselorMode, Language } from '../types/career';
import {
  ConsultationMeetingPlatform,
  ConsultationMeetingType,
  PhysicalMeetingRecord,
} from '../types/telemetry';
import {
  getActiveSessionMeetingSync,
  getCounselorConfigSync,
  telemetryStore,
} from '../services/telemetryStore';
import { SMART_LEARNING_CAMPUS_ADDRESS } from '../config/contactConfig';
import {
  sanitizeCityInput,
  sanitizeEmailInput,
  sanitizeNameInput,
  sanitizePhoneInput,
} from '../utils/inputSanitizer';

export const SINGLE_OFFICE_LOCATION = SMART_LEARNING_CAMPUS_ADDRESS;

interface PhysicalMeetingCalendarProps {
  language: Language;
  counselorMode?: CounselorMode;
  studentName: string;
  city?: string;
  recommendedSkill: string;
  onOpenSupport?: () => void;
  initialMeetingType?: 'physical' | 'online';
}

const TIME_SLOTS = ['11:00 AM', '01:30 PM', '03:30 PM', '05:30 PM'];

interface DayOption {
  iso: string;
  dayShort: string;
  dateNum: string;
  monthShort: string;
  isSunday: boolean;
  isPast: boolean;
}

function buildUpcomingDays(count = 14): DayOption[] {
  const days: DayOption[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 1; i <= count; i++) {
    const d = new Date(today.getTime() + i * 86400_000);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    days.push({
      iso,
      dayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dateNum: String(d.getDate()).padStart(2, '0'),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
      isSunday: d.getDay() === 0,
      isPast: false,
    });
  }
  return days;
}

function formatModeLabel(
  meetingType?: ConsultationMeetingType,
  meetingPlatform?: ConsultationMeetingPlatform
): string {
  if (meetingType === 'online') {
    return meetingPlatform === 'zoom'
      ? 'Online (Zoom)'
      : 'Online (Google Meet)';
  }
  return 'Physical Meeting · Wah Cantt';
}

export const PhysicalMeetingCalendar: React.FC<PhysicalMeetingCalendarProps> = ({
  language,
  counselorMode = 'career',
  studentName,
  city = '',
  recommendedSkill,
  onOpenSupport,
  initialMeetingType = 'physical',
}) => {
  const upcomingDays = useMemo(() => buildUpcomingDays(14), []);
  const firstAvailableDay = useMemo(
    () => upcomingDays.find((d) => !d.isSunday)?.iso || upcomingDays[0]?.iso || '',
    [upcomingDays]
  );

  const [existingPass, setExistingPass] = useState<PhysicalMeetingRecord | undefined>(() =>
    getActiveSessionMeetingSync()
  );
  const [meetingType, setMeetingType] = useState<ConsultationMeetingType>(initialMeetingType);
  const [onlinePlatform, setOnlinePlatform] = useState<'google_meet' | 'zoom'>(
    'google_meet'
  );
  const [fullNameInput, setFullNameInput] = useState<string>(studentName || '');
  const [emailInput, setEmailInput] = useState<string>('');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [cityInput, setCityInput] = useState<string>(
    city && city !== 'Pakistan' && city !== 'Pending' ? city : ''
  );
  const [selectedDate, setSelectedDate] = useState<string>(firstAvailableDay);
  const [selectedSlot, setSelectedSlot] = useState<string>(TIME_SLOTS[1]);
  const [bringingParents, setBringingParents] = useState<boolean>(
    counselorMode === 'career'
  );
  const [copiedPass, setCopiedPass] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const config = getCounselorConfigSync();
  const minDateIso = upcomingDays[0]?.iso || '';
  const isIdea = counselorMode === 'idea';
  const isRoman = language === 'roman';

  const handleDateInputChange = (val: string) => {
    if (!val) return;
    const picked = new Date(`${val}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (picked <= today) {
      setError(
        isRoman
          ? 'Barah-e-karam aaj ke baad ki koi aane wali date chunein.'
          : 'Please choose an upcoming future date (tomorrow or later).'
      );
      return;
    }
    if (picked.getDay() === 0) {
      setError(
        isRoman
          ? 'Sunday ko counseling band hoti hai — Monday se Saturday ke darmiyan date chunein.'
          : 'Consultations are closed on Sundays — please select a Monday–Saturday date.'
      );
      return;
    }
    setError(null);
    setSelectedDate(val);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeNameInput(fullNameInput);
    const cleanEmail = sanitizeEmailInput(emailInput);
    const cleanPhone = sanitizePhoneInput(phoneInput);
    const cleanCity = sanitizeCityInput(cityInput);

    if (cleanName.length < 2) {
      setError(
        isRoman
          ? 'Barah-e-karam apna mukammal naam darj karein.'
          : 'Please enter your full name.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(
        isRoman
          ? 'Barah-e-karam apna valid Email address darj karein.'
          : 'Please enter a valid Email address.'
      );
      return;
    }
    const cleanDigits = cleanPhone.replace(/[^\d+]/g, '');
    if (cleanDigits.length < 9) {
      setError(
        isRoman
          ? 'Barah-e-karam apna valid Phone / WhatsApp number darj karein (maslan 0300-1234567).'
          : 'Please enter a valid Phone / WhatsApp number (e.g., 0300-1234567).'
      );
      return;
    }
    if (cleanCity.length < 2) {
      setError(
        isRoman
          ? 'Barah-e-karam apna City darj karein.'
          : 'Please enter your City.'
      );
      return;
    }
    if (!selectedDate) {
      setError(
        isRoman
          ? 'Meeting date select karein.'
          : 'Please select a valid meeting date.'
      );
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const resolvedPlatform: ConsultationMeetingPlatform =
      meetingType === 'online' ? onlinePlatform : 'in_person';
    const locationOrPlatform =
      meetingType === 'online'
        ? onlinePlatform === 'zoom'
          ? 'Online Video Call · Zoom'
          : 'Online Video Call · Google Meet'
        : SINGLE_OFFICE_LOCATION;

    const record = await telemetryStore.recordPhysicalMeeting({
      studentName: cleanName,
      email: cleanEmail,
      phoneWhatsApp: cleanPhone,
      city: cleanCity,
      meetingType,
      meetingPlatform: resolvedPlatform,
      date: selectedDate,
      timeSlot: selectedSlot,
      campus: locationOrPlatform,
      bringingParents,
      recommendedSkill,
      language,
    });

    setExistingPass(record);
    setIsSubmitting(false);
  };

  const formatReadableDate = (iso: string) => {
    try {
      return new Date(`${iso}T00:00:00`).toLocaleDateString('en-PK', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  const handleCopyBookingPass = async (pass: PhysicalMeetingRecord) => {
    const modeText = formatModeLabel(pass.meetingType, pass.meetingPlatform);
    const summary = [
      `Smart Vision AI Consultation Pass`,
      `Booking ID: ${pass.bookingId}`,
      `Name: ${pass.studentName}`,
      pass.email ? `Email: ${pass.email}` : null,
      `Phone: ${pass.phoneWhatsApp}`,
      pass.city ? `City: ${pass.city}` : null,
      `Format: ${modeText}`,
      `Location / Link: ${pass.campus}`,
      `Date & Time: ${formatReadableDate(pass.date)} at ${pass.timeSlot}`,
      `Track: ${pass.recommendedSkill}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedPass(true);
      window.setTimeout(() => setCopiedPass(false), 2200);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <section
      id="physical-meeting-booking"
      className="sv-surface-card beam-gold-black beam-thick beam-slow print-surface print-break-inside-avoid relative overflow-hidden rounded-2xl p-4 sm:p-8 shadow-[0_0_45px_rgba(129,140,248,0.12)]"
    >
      <div className="no-print pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#4F46E5]/12 blur-[100px]" />

      <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <img
            src="/smart-vision-logo.png"
            alt="Smart Vision AI"
            className="mt-0.5 w-10 h-10 shrink-0 rounded-full object-cover border border-amber-indigo-400/50 shadow-[0_0_15px_rgba(129,140,248,0.35)]"
          />
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#A5B4FC]">
              {isIdea
                ? `1-on-1 Venture Strategy Consultation · Included in PKR ${config.consultationFeePkr}`
                : `1-on-1 Career Consultation · Included in PKR ${config.consultationFeePkr}`}
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
              {isIdea
                ? 'Book Your 1-on-1 Physical or Online Venture Consultation'
                : 'Book Your 1-on-1 Physical or Online Career Consultation'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#94A3B8] print-text-muted">
              {isRoman
                ? 'Wah Cantt campus par face-to-face Physical Meeting book karein ya Pakistan ke kisi bhi shehar se Google Meet / Zoom ke zariye live Online Meeting chunein.'
                : 'Choose an in-person Physical Meeting at our Wah Cantt campus or join an Online Video Consultation from any city via Google Meet or Zoom.'}
            </p>
          </div>
        </div>
      </div>

      {existingPass ? (
        <div className="sv-surface-elevated beam-jade-gold beam-slow relative z-10 mt-6 overflow-hidden rounded-2xl p-4 sm:p-7 shadow-[0_0_35px_rgba(129,140,248,0.16)]">
          <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-white/[0.1] pb-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/20 text-[#A5B4FC]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#A5B4FC]">
                  Confirmed {formatModeLabel(existingPass.meetingType, existingPass.meetingPlatform)} Pass
                </span>
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-white print-text-dark">
                  {isRoman
                    ? `${existingPass.studentName}, Aapki Seat Book Ho Gayi!`
                    : `Appointment Confirmed for ${existingPass.studentName}`}
                </h3>
              </div>
            </div>

            <div className="no-border-anim inline-flex items-center gap-2 self-start rounded-xl border border-[#818CF8]/50 bg-[#050508] px-4 py-2 sm:self-center">
              <Ticket className="h-4 w-4 text-[#A5B4FC]" />
              <span className="font-mono text-sm font-extrabold tracking-wider text-white">
                {existingPass.bookingId}
              </span>
            </div>
          </div>

          <div className="relative z-10 mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/85 p-3.5">
              <p className="flex items-center gap-1.5 text-[#94A3B8]">
                <Calendar className="h-3.5 w-3.5 text-[#A5B4FC]" />
                <span>Date &amp; Time Slot</span>
              </p>
              <p className="mt-1.5 font-mono text-sm font-bold text-white">
                {formatReadableDate(existingPass.date)}
              </p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-[#C7D2FE]">
                {existingPass.timeSlot}
              </p>
            </div>

            <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/85 p-3.5">
              <p className="flex items-center gap-1.5 text-[#94A3B8]">
                {existingPass.meetingType === 'online' ? (
                  <Video className="h-3.5 w-3.5 text-[#818CF8]" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-[#A5B4FC]" />
                )}
                <span>
                  {existingPass.meetingType === 'online'
                    ? 'Online Video Platform'
                    : 'Office Location'}
                </span>
              </p>
              <p className="mt-1.5 font-semibold text-white leading-snug">
                {formatModeLabel(
                  existingPass.meetingType,
                  existingPass.meetingPlatform
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-[#CBD5E1] leading-snug">
                {existingPass.meetingType === 'online'
                  ? 'Meeting link will be sent to your Email & Phone before slot.'
                  : existingPass.campus}
              </p>
            </div>

            <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/85 p-3.5">
              <p className="flex items-center gap-1.5 text-[#94A3B8]">
                <Users className="h-3.5 w-3.5 text-[#818CF8]" />
                <span>{isIdea ? 'Session Format' : 'Parents / Guardian'}</span>
              </p>
              <p className="mt-1.5 font-display text-sm font-bold text-white">
                {isIdea
                  ? existingPass.bringingParents
                    ? 'With Partner / Guardian'
                    : '1-on-1 Founder Review'
                  : existingPass.bringingParents
                  ? isRoman
                    ? 'Haan — Parents Sath Honge'
                    : 'Yes — Bringing Parents'
                  : isRoman
                  ? 'Individual Session'
                  : 'Attending Individually'}
              </p>
              {existingPass.city && (
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  City: {existingPass.city}
                </p>
              )}
            </div>

            <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/85 p-3.5">
              <p className="flex items-center gap-1.5 text-[#94A3B8]">
                <Phone className="h-3.5 w-3.5 text-[#A5B4FC]" />
                <span>Contact Details</span>
              </p>
              <p className="mt-1.5 font-mono text-sm font-bold text-white">
                {existingPass.phoneWhatsApp}
              </p>
              {existingPass.email && (
                <p className="mt-0.5 truncate text-[11px] text-[#93C5FD]">
                  {existingPass.email}
                </p>
              )}
              <p className="mt-0.5 truncate text-[11px] text-[#A5B4FC]">
                {existingPass.recommendedSkill}
              </p>
            </div>
          </div>

          <div className="no-print relative z-10 mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyBookingPass(existingPass)}
                className="amber-cta no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm font-extrabold"
              >
                {copiedPass ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Booking Pass Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Booking Pass</span>
                  </>
                )}
              </button>

              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="btn-prestige no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#4F46E5]/45 px-4 py-3 text-xs font-bold text-[#93C5FD]"
                >
                  <LifeBuoy className="h-4 w-4 text-[#818CF8]" />
                  <span>Need Help? Help &amp; Support</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setExistingPass(undefined)}
              className="btn-prestige no-border-anim inline-flex w-full sm:w-auto items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors"
            >
              <span>{isRoman ? 'Date / Time Change Karein' : 'Reschedule Appointment'}</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleConfirmBooking(e)} className="relative z-10 mt-6 space-y-6">
          {/* Step 1: Consultation Format Selector (Physical vs Online) */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
              <Globe className="h-4 w-4 text-[#818CF8]" />
              <span>
                1. {isRoman ? 'Consultation Mode Chunein' : 'Select Consultation Format'}
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setMeetingType('physical');
                  setError(null);
                }}
                className={`no-border-anim flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                  meetingType === 'physical'
                    ? 'border-[#818CF8] bg-gradient-to-br from-[#818CF8]/20 to-[#0C0B14] shadow-[0_0_24px_rgba(129,140,248,0.2)]'
                    : 'border-white/[0.1] bg-[#050508]/85 hover:border-white/25'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    meetingType === 'physical'
                      ? 'border-[#818CF8]/60 bg-[#818CF8]/20 text-[#C7D2FE]'
                      : 'border-white/10 bg-white/5 text-[#94A3B8]'
                  }`}
                >
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white">
                    Physical Meeting
                  </p>
                  <p className="mt-0.5 text-xs text-[#CBD5E1]">
                    Face-to-face session at {SINGLE_OFFICE_LOCATION}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMeetingType('online');
                  setError(null);
                }}
                className={`no-border-anim flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                  meetingType === 'online'
                    ? 'border-[#4F46E5] bg-gradient-to-br from-[#4F46E5]/25 to-[#0C0B14] shadow-[0_0_24px_rgba(79,70,229,0.25)]'
                    : 'border-white/[0.1] bg-[#050508]/85 hover:border-white/25'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    meetingType === 'online'
                      ? 'border-[#818CF8]/60 bg-[#4F46E5]/25 text-[#93C5FD]'
                      : 'border-white/10 bg-white/5 text-[#94A3B8]'
                  }`}
                >
                  <Video className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white">
                    Online Meeting (Google Meet / Zoom)
                  </p>
                  <p className="mt-0.5 text-xs text-[#CBD5E1]">
                    Join live 1-on-1 video counseling from any city
                  </p>
                </div>
              </button>
            </div>

            {meetingType === 'online' && (
              <div className="rounded-2xl border border-[#4F46E5]/35 bg-[#0C0B14]/90 p-3.5 sm:p-4">
                <p className="text-xs font-bold text-[#93C5FD] mb-2.5">
                  Choose Your Preferred Online Video Platform
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOnlinePlatform('google_meet')}
                    className={`no-border-anim flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                      onlinePlatform === 'google_meet'
                        ? 'border-[#818CF8] bg-[#4F46E5]/20 text-white shadow-[0_0_16px_rgba(129,140,248,0.2)]'
                        : 'border-white/10 bg-[#050508] text-[#CBD5E1] hover:border-white/25'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
                      <Video className="h-4 w-4 text-[#818CF8]" />
                      <span>Google Meet</span>
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase text-[#A5B4FC]">
                      Instant Browser Link
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOnlinePlatform('zoom')}
                    className={`no-border-anim flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                      onlinePlatform === 'zoom'
                        ? 'border-[#818CF8] bg-[#4F46E5]/20 text-white shadow-[0_0_16px_rgba(129,140,248,0.2)]'
                        : 'border-white/10 bg-[#050508] text-[#CBD5E1] hover:border-white/25'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
                      <Video className="h-4 w-4 text-[#818CF8]" />
                      <span>Zoom Meeting</span>
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase text-[#93C5FD]">
                      HD Video Session
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Appointment Date */}
          <div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                <Calendar className="h-4 w-4 text-[#A5B4FC]" />
                <span>
                  2. {isRoman ? 'Meeting Ki Date Chunein (Mon–Sat)' : 'Select Appointment Date (Mon–Sat)'}
                </span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#94A3B8]">
                  {isRoman ? 'Ya custom date:' : 'Or pick date:'}
                </span>
                <input
                  type="date"
                  min={minDateIso}
                  value={selectedDate}
                  onChange={(e) => handleDateInputChange(e.target.value)}
                  className="h-9 rounded-lg border border-white/[0.12] bg-[#050508] px-2.5 font-mono text-xs text-white focus:border-[#818CF8] focus:outline-none [color-scheme:dark]"
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {upcomingDays.map((day) => {
                const isSelected = selectedDate === day.iso && !day.isSunday;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    disabled={day.isSunday || day.isPast}
                    onClick={() => {
                      setError(null);
                      setSelectedDate(day.iso);
                    }}
                    className={`no-border-anim flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-all ${
                      day.isSunday
                        ? 'cursor-not-allowed border-white/[0.04] bg-[#050508]/40 opacity-40'
                        : isSelected
                        ? 'border-[#818CF8] bg-gradient-to-br from-[#818CF8]/25 to-[#A5B4FC]/15 text-white shadow-[0_0_20px_rgba(129,140,248,0.28)]'
                        : 'border-white/[0.1] bg-[#050508]/85 text-[#E2E8F0] hover:border-[#818CF8]/50'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase text-[#94A3B8]">
                      {day.dayShort}
                    </span>
                    <span className="mt-0.5 font-mono text-base font-extrabold text-white">
                      {day.dateNum}
                    </span>
                    <span className="text-[10px] text-[#A5B4FC]">
                      {day.isSunday ? 'Closed' : day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Time Slots + User Information */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <div>
                <label className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                  <Clock className="h-4 w-4 text-[#A5B4FC]" />
                  <span>
                    3. {isRoman ? 'Preferred Time Slot Chunein' : 'Select Preferred Time Slot'}
                  </span>
                </label>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const active = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`no-border-anim flex items-center justify-center rounded-xl border px-3 py-3 font-mono text-xs font-bold transition-all ${
                          active
                            ? 'border-[#6366F1] bg-[#6366F1]/18 text-[#A5B4FC] shadow-[0_0_20px_rgba(99,102,241,0.22)]'
                            : 'border-white/[0.1] bg-[#050508] text-[#E2E8F0] hover:border-white/25'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                  {meetingType === 'online' ? (
                    <Video className="h-4 w-4 text-[#818CF8]" />
                  ) : (
                    <MapPin className="h-4 w-4 text-[#A5B4FC]" />
                  )}
                  <span>
                    {meetingType === 'online'
                      ? 'Selected Online Platform'
                      : 'Campus Location'}
                  </span>
                </p>
                <div className="no-border-anim mt-2 rounded-xl border border-[#818CF8]/40 bg-[#050508] px-4 py-3 text-xs sm:text-sm font-semibold text-white">
                  {meetingType === 'online'
                    ? onlinePlatform === 'zoom'
                      ? 'Zoom Video Consultation (Invite sent via Email & Phone)'
                      : 'Google Meet Video Consultation (Invite sent via Email & Phone)'
                    : SINGLE_OFFICE_LOCATION}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="meeting-fullname-input"
                  className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white"
                >
                  <User className="h-4 w-4 text-[#A5B4FC]" />
                  <span>Full Name *</span>
                </label>
                <input
                  id="meeting-fullname-input"
                  type="text"
                  required
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-2 h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-4 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-email-input"
                  className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white"
                >
                  <Mail className="h-4 w-4 text-[#818CF8]" />
                  <span>Email Address *</span>
                </label>
                <input
                  id="meeting-email-input"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-2 h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-4 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-phone-input"
                  className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white"
                >
                  <Phone className="h-4 w-4 text-[#818CF8]" />
                  <span>Phone / WhatsApp Number *</span>
                </label>
                <input
                  id="meeting-phone-input"
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="mt-2 h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-4 font-mono text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-city-input"
                  className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white"
                >
                  <MapPin className="h-4 w-4 text-[#A5B4FC]" />
                  <span>City *</span>
                </label>
                <input
                  id="meeting-city-input"
                  type="text"
                  required
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="e.g. Lahore, Karachi, Wah Cantt"
                  className="mt-2 h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-4 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 4: Companion Checkbox + Confirm CTA */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#050508]/80 p-4 sm:flex-row sm:items-center">
            <label className="flex cursor-pointer items-center gap-3 text-xs sm:text-sm text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={bringingParents}
                onChange={(e) => setBringingParents(e.target.checked)}
                className="h-4.5 w-4.5 rounded border-white/20 bg-[#0C0B14] accent-[#818CF8]"
              />
              <span className="font-medium">
                {isIdea
                  ? 'I will include my Co-Founder / Guardian in this session'
                  : 'I will include my Parents / Guardian in this session'}
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="btn-prestige no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#4F46E5]/45 px-4 py-3.5 text-xs sm:text-sm font-bold text-[#93C5FD] whitespace-nowrap"
                >
                  <LifeBuoy className="h-4 w-4 text-[#818CF8]" />
                  <span>Help &amp; Support</span>
                </button>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="amber-cta no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-xs sm:text-sm font-extrabold whitespace-nowrap disabled:opacity-50"
              >
                <Calendar className="h-4 w-4" />
                <span>
                  {isSubmitting
                    ? 'Confirming...'
                    : meetingType === 'online'
                    ? `Confirm ${onlinePlatform === 'zoom' ? 'Zoom' : 'Google Meet'} Consultation`
                    : 'Confirm Physical Meeting'}
                </span>
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
};
