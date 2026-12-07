import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Language, PaymentMethod, SmartLearningCourse } from '../types/career';
import { getCounselorConfigSync } from '../services/telemetryStore';

interface CourseEnrollmentDrawerProps {
  course: SmartLearningCourse | null;
  language: Language;
  studentName: string;
  voucherCode: string;
  onClose: () => void;
}

export const CourseEnrollmentDrawer: React.FC<CourseEnrollmentDrawerProps> = ({
  course,
  language,
  studentName,
  voucherCode,
  onClose,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('raast');
  const [phoneInput, setPhoneInput] = useState('');
  const [status, setStatus] = useState<'form' | 'submitting' | 'confirmed'>('form');
  const [error, setError] = useState<string | null>(null);

  if (!course) return null;

  const config = getCounselorConfigSync();
  const netPrice = Math.max(500, course.originalPricePkr - config.vipDiscountPkr);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim() || phoneInput.trim().length < 7) {
      setError(
        language === 'roman'
          ? 'Barah-e-karam apna WhatsApp / mobile number darj karein taake Smart Learning portal credentials mil sakein.'
          : 'Please enter your WhatsApp or mobile number to receive your Smart Learning portal access.'
      );
      return;
    }
    setError(null);
    setStatus('submitting');
    window.setTimeout(() => {
      setStatus('confirmed');
    }, 1200);
  };

  const handleResetAndClose = () => {
    setStatus('form');
    setPhoneInput('');
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-course-title"
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#050508]/80 backdrop-blur-sm"
    >
      <div className="relative flex h-full w-full max-w-lg flex-col border-l border-[#818CF8]/25 bg-[#0C0B14] shadow-2xl">
        {/* Top Accent */}
        <div className="h-1 w-full bg-gradient-to-r from-[#6366F1] via-[#A5B4FC] to-[#818CF8]" />

        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <p className="text-xs font-semibold text-[#A5B4FC]">
              Smart Learning Official Enrollment
            </p>
            <h2
              id="drawer-course-title"
              className="mt-0.5 font-display text-lg font-bold text-white"
            >
              {course.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close enrollment drawer"
            className="rounded-lg border border-white/[0.1] p-2 text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {status === 'confirmed' ? (
            <div className="sv-surface-card beam-jade-gold beam-slow rounded-2xl p-6 text-center">
              <div className="relative z-10">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#818CF8]" />
                <h3 className="mt-4 font-display text-xl font-extrabold text-white">
                  {language === 'roman'
                    ? `Mubarak Ho, ${studentName}! Seat Reserve Ho Gayi`
                    : `Enrollment Reserved for ${studentName}!`}
                </h3>
                <p className="mt-2 text-sm text-[#E2E8F0]">
                  {language === 'roman'
                    ? `Aapke voucher ${voucherCode} par PKR 1,000 instant discount apply ho chuka hai. Smart Learning advisor aapko ${phoneInput} par portal activation link bhej dega.`
                    : `Your PKR 1,000 scholarship (${voucherCode}) has been applied. Our Smart Learning coordinator will send portal login credentials to ${phoneInput}.`}
                </p>

                <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#050508] p-4 text-left text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Course</span>
                    <span className="font-semibold text-white">{course.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">VIP Voucher Applied</span>
                    <span className="font-mono font-bold text-[#C7D2FE]">{voucherCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Net Fee Payable</span>
                    <span className="font-mono font-bold text-[#A5B4FC]">
                      PKR {netPrice.toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="amber-cta no-border-anim mt-6 w-full rounded-xl py-3 text-sm font-extrabold"
                >
                  <span>
                    {language === 'roman' ? 'Dashboard Par Wapas Jayein' : 'Return to Dashboard'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Pricing Summary with VIP Discount */}
              <div className="sv-surface-card beam-gold-black beam-med rounded-xl p-5">
                <div className="relative z-10">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>{course.levelBadge}</span>
                    <span>{course.classesCount} Classes · {course.duration}</span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between">
                    <div>
                      <span className="text-xs text-[#94A3B8] line-through font-mono">
                        PKR {course.originalPricePkr.toLocaleString()}
                      </span>
                      <p className="font-mono text-2xl font-extrabold text-[#A5B4FC]">
                        PKR {netPrice.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C7D2FE]">
                        <Sparkles className="h-3.5 w-3.5 text-[#A5B4FC]" />
                        <span>PKR {config.vipDiscountPkr.toLocaleString()} Off</span>
                      </span>
                      <p className="font-mono text-xs text-white">{voucherCode}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Included Highlights */}
              <div>
                <p className="text-xs font-semibold text-[#94A3B8]">
                  {language === 'roman' ? 'Is Course Mein Shamil Hai:' : 'Included in Smart Learning Portal:'}
                </p>
                <ul className="mt-2.5 space-y-2">
                  {course.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-[#E2E8F0]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Enrollment Form */}
              <form onSubmit={handleConfirm} className="space-y-4 border-t border-white/[0.08] pt-5">
                <div>
                  <label className="block text-xs font-semibold text-white">
                    {language === 'roman'
                      ? 'Student WhatsApp / Mobile Number'
                      : 'Student WhatsApp / Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-4 font-mono text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-2">
                    {language === 'roman' ? 'Payment Preference' : 'Payment Method'}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['raast', 'jazzcash', 'easypaisa'] as PaymentMethod[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`rounded-lg border py-2 text-xs font-semibold capitalize transition-colors ${
                          paymentMethod === m
                            ? 'border-[#818CF8] bg-[#818CF8]/20 text-[#C7D2FE]'
                            : 'border-white/[0.08] bg-[#050508] text-[#94A3B8]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {error && <p className="text-xs text-[#FDA4AF]">{error}</p>}

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="amber-cta no-border-anim flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-extrabold"
                >
                  {status === 'submitting' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>
                        {language === 'roman'
                          ? `Confirm Seat — PKR ${netPrice.toLocaleString()}`
                          : `Complete Enrollment — PKR ${netPrice.toLocaleString()}`}
                      </span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
