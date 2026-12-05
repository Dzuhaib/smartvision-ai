import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { Language } from '../types/career';
import { telemetryStore } from '../services/telemetryStore';
import {
  sanitizeEmailInput,
  sanitizePhoneInput,
  sanitizeTextInput,
} from '../utils/inputSanitizer';

interface HelpSupportModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
}

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({
  isOpen,
  language,
  onClose,
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const isRoman = language === 'roman';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeTextInput(fullName, 120);
    const cleanPhone = sanitizePhoneInput(phone);
    const cleanEmail = sanitizeEmailInput(email);
    const cleanMessage = sanitizeTextInput(message, 1500);

    if (cleanName.length < 2) {
      setError(
        isRoman
          ? 'Barah-e-karam apna mukammal naam likhein.'
          : 'Please enter your full name.'
      );
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      setError(
        isRoman
          ? 'Valid Phone / WhatsApp number darj karein.'
          : 'Please enter a valid Phone / WhatsApp number.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(
        isRoman
          ? 'Valid email address darj karein.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    if (cleanMessage.length < 6) {
      setError(
        isRoman
          ? 'Apna sawal ya payment query tafseel se likhein.'
          : 'Please describe your question or payment query.'
      );
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const record = await telemetryStore.submitSupportQuery({
        fullName: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        message: cleanMessage,
      });
      setSubmittedId(record.id);
      setFullName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch {
      setError(
        isRoman
          ? 'Query bhejne mein masla aaya. Dobara koshish karein.'
          : 'Unable to send your query right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSubmittedId(null);
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-support-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-3xl border border-[#2563EB]/45 bg-[#050508] shadow-[0_24px_80px_rgba(37,99,235,0.28),0_0_40px_rgba(245,158,11,0.12)] overflow-hidden my-auto">
        {/* Top Sapphire & Gold Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-[#2563EB] via-[#F59E0B] to-[#38BDF8]" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#2563EB]/25 bg-[#0C0B14]/95 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className="w-10 h-10 shrink-0 rounded-full object-cover border border-amber-400/50 shadow-[0_0_15px_rgba(245,158,11,0.35)]"
            />
            <div>
              <h2
                id="help-support-modal-title"
                className="font-display text-lg sm:text-xl font-extrabold text-[#F8FAFC]"
              >
                Help &amp; Support Center
              </h2>
              <p className="text-xs text-[#CBD5E1]">
                {isRoman
                  ? 'Payment verification, account ya career diagnostic ke kisi bhi sawal ke liye message bhejein.'
                  : 'Send your payment verification, account, or diagnostic question directly to our team.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Help and Support Center"
            className="no-border-anim flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#050508] text-[#CBD5E1] hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 bg-[#050508]">
          {submittedId ? (
            <div className="rounded-2xl border border-[#10B981]/45 bg-[#0C0B14] p-5 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#10B981]/50 bg-[#10B981]/15">
                <CheckCircle2 className="h-6 w-6 text-[#34D399]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-extrabold text-white">
                  {isRoman ? 'Aapki Query Receive Ho Gayi!' : 'Support Query Received'}
                </h3>
                <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                  {isRoman
                    ? 'Hamari support team ne aapka message receive kar liya hai aur jald aapke diye gaye Phone / Email par rabta karegi.'
                    : 'Our support team has received your inquiry and will respond to your provided Phone / Email shortly.'}
                </p>
                <p className="text-[11px] font-mono text-[#FEF08A]">
                  Ticket Ref: {submittedId}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="no-border-anim rounded-xl border border-[#2563EB]/45 bg-[#050508] px-4 py-2 text-xs font-bold text-[#93C5FD] hover:text-white transition-colors"
                >
                  {isRoman ? 'Ek Aur Sawal Bhejein' : 'Send Another Query'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="no-border-anim rounded-xl bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#F59E0B] px-5 py-2 text-xs font-extrabold text-white"
                >
                  {isRoman ? 'Band Karein' : 'Done'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                    <User className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>Full Name *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isRoman ? 'e.g. Ayesha Khan' : 'Enter your full name'}
                    className="w-full rounded-xl border border-[#2563EB]/35 bg-[#0C0B14] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#F59E0B]/70 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                    <Phone className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>Phone / WhatsApp Number *</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full rounded-xl border border-[#2563EB]/35 bg-[#0C0B14] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#F59E0B]/70 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                  <Mail className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>Email Address *</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-[#2563EB]/35 bg-[#0C0B14] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#F59E0B]/70 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                  <MessageSquare className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Your Question / Payment Query *</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isRoman
                      ? 'Payment TID, verification status, ya career report ke mutalliq apna sawal likhein...'
                      : 'Write your payment TID, verification question, or diagnostic inquiry here...'
                  }
                  className="w-full rounded-xl border border-[#2563EB]/35 bg-[#0C0B14] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#F59E0B]/70 focus:outline-none resize-none"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5]">
                  {error}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>Direct encrypted delivery to Admin Desk</span>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="no-border-anim inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#F59E0B] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(37,99,235,0.35)] hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  <Send className="h-4 w-4" />
                  <span>{isSubmitting ? 'Sending...' : 'Submit Support Query'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
