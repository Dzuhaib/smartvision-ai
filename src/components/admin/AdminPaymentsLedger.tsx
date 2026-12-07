import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  ImagePlus,
  MessageCircle,
  Plus,
  QrCode,
  Save,
  ShieldCheck,
  Smartphone,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdminStudentRecord,
  PaymentAccountRecord,
} from '../../types/telemetry';
import {
  getCounselorConfigSync,
  readImageFileAsDataUrl,
} from '../../services/telemetryStore';
import { LivePaymentAccountSettingsCard } from './LivePaymentAccountSettingsCard';
import { SMART_LEARNING_WHATSAPP_DIGITS } from '../../config/contactConfig';

interface AdminPaymentsLedgerProps {
  students: AdminStudentRecord[];
  paymentAccounts: PaymentAccountRecord[];
  onInspectStudent: (student: AdminStudentRecord) => void;
  onVerifyPayment: (
    sessionId: string,
    identifiers?: {
      paymentId?: string;
      tid?: string;
      userId?: string;
      mobile?: string;
    }
  ) => void;
  onRejectPayment: (sessionId: string) => void;
  onAddPaymentAccount: (input: {
    walletName: string;
    accountTitle: string;
    accountNumber: string;
    qrCodeDataUrl?: string;
    isActive?: boolean;
  }) => void;
  onUpdatePaymentAccount: (
    id: string,
    patch: Partial<
      Pick<
        PaymentAccountRecord,
        'walletName' | 'accountTitle' | 'accountNumber' | 'qrCodeDataUrl' | 'isActive'
      >
    >
  ) => void;
  onTogglePaymentAccount: (id: string) => void;
  onDeletePaymentAccount: (id: string) => void;
}

type QueueFilterTab =
  | 'all_proofs'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'dropoffs';

function getProofBucket(
  s: AdminStudentRecord
): 'pending' | 'approved' | 'rejected' | 'dropoffs' {
  if (
    s.payment?.verificationStatus === 'REJECTED' ||
    s.payment?.status === 'Rejected'
  ) {
    return 'rejected';
  }
  if (
    s.payment?.verificationStatus === 'PENDING_MANUAL_REVIEW' ||
    s.payment?.status === 'Pending Verification' ||
    s.status === 'Pending Verification'
  ) {
    return 'pending';
  }
  if (
    s.payment?.verificationStatus === 'APPROVED' ||
    (s.status === 'Paid (PKR 99)' && s.payment?.status === 'Verified')
  ) {
    return 'approved';
  }
  return 'dropoffs';
}

function getStringField(value: unknown, key: string): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return '';
  const field = (value as Record<string, unknown>)[key];
  return typeof field === 'string' ? field.trim() : '';
}

function getApprovalIdentifiers(student: AdminStudentRecord) {
  const payment = student.payment;
  return {
    paymentId: getStringField(payment, 'id') || getStringField(payment, 'paymentId'),
    tid: student.payment?.transactionId || getStringField(payment, 'tid'),
    userId: getStringField(student, 'userId') || getStringField(student, 'vaultUserId'),
    mobile:
      getStringField(student, 'mobile') ||
      getStringField(student, 'phone') ||
      getStringField(student, 'phoneWhatsApp') ||
      getStringField(payment, 'mobile'),
  };
}

function getApprovalKeys(student: AdminStudentRecord): string[] {
  const identifiers = getApprovalIdentifiers(student);
  return [
    student.sessionId,
    identifiers.paymentId ? `payment:${identifiers.paymentId}` : '',
    identifiers.tid ? `tid:${identifiers.tid}` : '',
  ].filter(Boolean);
}

export const AdminPaymentsLedger: React.FC<AdminPaymentsLedgerProps> = ({
  students: sourceStudents,
  paymentAccounts,
  onInspectStudent,
  onVerifyPayment,
  onRejectPayment,
  onAddPaymentAccount,
  onUpdatePaymentAccount,
  onTogglePaymentAccount,
  onDeletePaymentAccount,
}) => {
  const [queueFilter, setQueueFilter] = useState<QueueFilterTab>('all_proofs');
  const [optimisticApprovals, setOptimisticApprovals] = useState<Record<string, number>>({});
  const [approvalNow, setApprovalNow] = useState(() => Date.now());
  const students = useMemo(
    () =>
      sourceStudents.map((student) =>
        getApprovalKeys(student).some(
          (key) => (optimisticApprovals[key] || 0) > approvalNow
        )
          ? {
              ...student,
              payment: {
                ...student.payment,
                transactionId: student.payment?.transactionId ?? '',
                method: student.payment?.method ?? 'jazzcash',
                grossAmountPkr: student.payment?.grossAmountPkr ?? 99,
                gatewayFeePkr: student.payment?.gatewayFeePkr ?? 0,
                netAmountPkr: student.payment?.netAmountPkr ?? 99,
                timestamp: student.payment?.timestamp ?? student.lastActiveAt,
                status: 'Verified' as const,
                verificationStatus: 'APPROVED' as const,
              },
            }
          : student
      ),
    [sourceStudents, optimisticApprovals, approvalNow]
  );

  useEffect(() => {
    if (Object.keys(optimisticApprovals).length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setApprovalNow(now);
      setOptimisticApprovals((current) => {
        const remaining = Object.fromEntries(
          Object.entries(current).filter(([, expiresAt]) => expiresAt > now)
        );
        return Object.keys(remaining).length === Object.keys(current).length
          ? current
          : remaining;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [optimisticApprovals]);

  const approvePayment = (student: AdminStudentRecord) => {
    const expiresAt = Date.now() + 10000;
    setOptimisticApprovals((current) => ({
      ...current,
      ...Object.fromEntries(
        getApprovalKeys(student).map((key) => [key, expiresAt])
      ),
    }));
    setApprovalNow(Date.now());
    onVerifyPayment(student.sessionId, getApprovalIdentifiers(student));
  };

  // Add New Account Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newWalletName, setNewWalletName] = useState('');
  const [newAccountTitle, setNewAccountTitle] = useState('');
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [newQrDataUrl, setNewQrDataUrl] = useState('');
  const [newIsActive, setNewIsActive] = useState(true);
  const [accountFormError, setAccountFormError] = useState<string | null>(null);
  const addQrInputRef = useRef<HTMLInputElement>(null);

  // Edit Existing Account State
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editWalletName, setEditWalletName] = useState('');
  const [editAccountTitle, setEditAccountTitle] = useState('');
  const [editAccountNumber, setEditAccountNumber] = useState('');
  const [editQrDataUrl, setEditQrDataUrl] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const editQrInputRef = useRef<HTMLInputElement>(null);

  // Screenshot Full-Screen Lightbox State
  const [lightboxStudent, setLightboxStudent] =
    useState<AdminStudentRecord | null>(null);

  const config = getCounselorConfigSync();
  const cleanWa = config.whatsappAdvisorNumber.replace(/[^\d]/g, '');
  const submittedPaymentRows = useMemo(
    () =>
      students.filter((s) =>
        Boolean(
          s.payment?.transactionId ||
            s.payment?.screenshotDataUrl ||
            s.payment?.screenshotHash
        )
      ),
    [students]
  );

  const paidStudents = useMemo(
    () => submittedPaymentRows.filter((s) => getProofBucket(s) === 'approved'),
    [submittedPaymentRows]
  );

  const pendingProofs = useMemo(
    () => submittedPaymentRows.filter((s) => getProofBucket(s) === 'pending'),
    [submittedPaymentRows]
  );

  const rejectedProofs = useMemo(
    () => submittedPaymentRows.filter((s) => getProofBucket(s) === 'rejected'),
    [submittedPaymentRows]
  );

  const dropoffStudents: AdminStudentRecord[] = [];

  const allSubmittedProofs = useMemo(() => {
    const rank: Record<ReturnType<typeof getProofBucket>, number> = {
      pending: 0,
      rejected: 1,
      approved: 2,
      dropoffs: 3,
    };
    return submittedPaymentRows
      .sort((a, b) => rank[getProofBucket(a)] - rank[getProofBucket(b)]);
  }, [submittedPaymentRows]);

  const visibleRows = useMemo(() => {
    switch (queueFilter) {
      case 'pending':
        return pendingProofs;
      case 'approved':
        return paidStudents;
      case 'rejected':
        return rejectedProofs;
      case 'dropoffs':
        return dropoffStudents;
      case 'all_proofs':
      default:
        return allSubmittedProofs;
    }
  }, [
    queueFilter,
    pendingProofs,
    paidStudents,
    rejectedProofs,
    dropoffStudents,
    allSubmittedProofs,
  ]);

  const grossRevenue = paidStudents.reduce(
    (sum, s) => sum + (s.payment?.grossAmountPkr ?? 0),
    0
  );
  const totalFees = paidStudents.reduce(
    (sum, s) => sum + (s.payment?.gatewayFeePkr ?? 0),
    0
  );
  const netProfit = grossRevenue - totalFees;
  const pendingPotentialRevenue =
    (pendingProofs.length + dropoffStudents.length) *
    config.consultationFeePkr;

  const activeAccountsCount = paymentAccounts.filter((a) => a.isActive).length;

  const buildRecoveryWhatsAppUrl = (s: AdminStudentRecord) => {
    const targetWa = (s.phoneWhatsApp || '').replace(/[^\d]/g, '');
    const waPrefix = targetWa.startsWith('03')
      ? `92${targetWa.slice(1)}`
      : cleanWa || SMART_LEARNING_WHATSAPP_DIGITS;
    const msg = `Assalam-o-Alaikum ${s.name}! Smart Vision AI Counselor ki team se message hai. Aapka session (${s.city}) review ke liye ready hai. Sirf PKR ${config.consultationFeePkr} mein apna complete personalized blueprint unlock karein!`;
    return `https://wa.me/${waPrefix}?text=${encodeURIComponent(msg)}`;
  };

  const handleUploadQrForNew = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readImageFileAsDataUrl(file, 600, true);
    setNewQrDataUrl(dataUrl);
  };

  const handleUploadQrForEdit = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readImageFileAsDataUrl(file, 600, true);
    setEditQrDataUrl(dataUrl);
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newWalletName.trim() ||
      !newAccountTitle.trim() ||
      !newAccountNumber.trim()
    ) {
      setAccountFormError(
        'Please fill Wallet Name, Account Title, and Account Number / IBAN.'
      );
      return;
    }
    onAddPaymentAccount({
      walletName: newWalletName.trim(),
      accountTitle: newAccountTitle.trim(),
      accountNumber: newAccountNumber.trim(),
      qrCodeDataUrl: newQrDataUrl || undefined,
      isActive: newIsActive,
    });
    setNewWalletName('');
    setNewAccountTitle('');
    setNewAccountNumber('');
    setNewQrDataUrl('');
    setNewIsActive(true);
    setAccountFormError(null);
    setShowAddForm(false);
  };

  const startEditingAccount = (acc: PaymentAccountRecord) => {
    setEditingAccountId(acc.id);
    setEditWalletName(acc.walletName);
    setEditAccountTitle(acc.accountTitle);
    setEditAccountNumber(acc.accountNumber);
    setEditQrDataUrl(acc.qrCodeDataUrl || '');
    setEditIsActive(acc.isActive);
  };

  const handleSaveEditAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccountId) return;
    if (
      !editWalletName.trim() ||
      !editAccountTitle.trim() ||
      !editAccountNumber.trim()
    ) {
      return;
    }
    onUpdatePaymentAccount(editingAccountId, {
      walletName: editWalletName.trim(),
      accountTitle: editAccountTitle.trim(),
      accountNumber: editAccountNumber.trim(),
      qrCodeDataUrl: editQrDataUrl,
      isActive: editIsActive,
    });
    setEditingAccountId(null);
  };

  const renderStatusBadge = (s: AdminStudentRecord) => {
    const bucket = getProofBucket(s);
    if (bucket === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#818CF8]/45 bg-[#818CF8]/15 px-2.5 py-1 text-[11px] font-bold text-[#C7D2FE]">
          Pending Manual Review
        </span>
      );
    }
    if (bucket === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#818CF8]/45 bg-[#818CF8]/15 px-2.5 py-1 text-[11px] font-bold text-[#A5B4FC]">
          Approved &amp; Unlocked ✓
        </span>
      );
    }
    if (bucket === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/45 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300">
          Rejected — Fake/Invalid ✗
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#94A3B8]">
        Unpaid / Drop-Off
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Financial Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sv-surface-card beam-gold-black beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <p className="text-xs font-medium text-[#94A3B8]">
              Approved Revenue (PKR)
            </p>
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              PKR {grossRevenue.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {paidStudents.length} admin-approved checkouts
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-violet-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <p className="text-xs font-medium text-[#94A3B8]">
              Gateway Fees (PKR)
            </p>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#C7D2FE]">
              PKR {totalFees.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              PKR 0 fee on manual wallet transfers
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-jade-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <p className="text-xs font-medium text-[#94A3B8]">
              Net Settled Profit (PKR)
            </p>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#A5B4FC]">
              PKR {netProfit.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#818CF8]">
              Verified direct wallet receipts
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-rev beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <p className="text-xs font-medium text-[#94A3B8]">
              Manual Review Queue
            </p>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#C7D2FE]">
              {pendingProofs.length} Pending
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              PKR {pendingPotentialRevenue.toLocaleString()} awaiting review/recovery
            </p>
          </div>
        </div>
      </div>

      {/* LIVE PAYMENT ACCOUNT SETTINGS (SINGLE-SOURCE LIVE SYNC) */}
      <LivePaymentAccountSettingsCard />

      {/* PANEL A: PAYMENT ACCOUNTS MANAGER */}
      <section className="sv-surface-card beam-gold-black beam-thick beam-slow rounded-2xl p-5 sm:p-6">
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/15 text-[#C7D2FE]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-extrabold text-white">
                    Panel A — Payment Accounts Manager
                  </h2>
                  <span className="rounded-md border border-[#818CF8]/40 bg-[#818CF8]/12 px-2 py-0.5 font-mono text-[11px] font-bold text-[#A5B4FC]">
                    {activeAccountsCount} Active in Paywall
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Manage EasyPaisa, JazzCash, SadaPay, or custom bank accounts &amp; scannable QR codes synced live to the user PKR {config.consultationFeePkr} paywall.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setAccountFormError(null);
              }}
              className="amber-cta no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap"
            >
              {showAddForm ? (
                <>
                  <X className="h-4 w-4" />
                  <span>Close Form</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>+ Add New Payment Account</span>
                </>
              )}
            </button>
          </div>

          {/* Add New Payment Account Expandable Form */}
          {showAddForm && (
            <form
              onSubmit={handleCreateAccount}
              className="rounded-2xl border border-[#818CF8]/35 bg-[#050508]/95 p-4 sm:p-5 space-y-4"
            >
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C7D2FE]">
                New Wallet / Bank Account
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">
                    Wallet / Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newWalletName}
                    onChange={(e) => setNewWalletName(e.target.value)}
                    placeholder="e.g. NayaPay / Meezan Bank"
                    className="mt-1 h-10 w-full rounded-xl border border-white/[0.12] bg-[#0C0B14] px-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">
                    Account Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAccountTitle}
                    onChange={(e) => setNewAccountTitle(e.target.value)}
                    placeholder="e.g. Smart Vision Career Lab"
                    className="mt-1 h-10 w-full rounded-xl border border-white/[0.12] bg-[#0C0B14] px-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">
                    Account Number / IBAN *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAccountNumber}
                    onChange={(e) => setNewAccountNumber(e.target.value)}
                    placeholder="e.g. 03XX-XXXXXXX or IBAN"
                    className="mt-1 h-10 w-full rounded-xl border border-white/[0.12] bg-[#0C0B14] px-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#0C0B14] p-3">
                <div className="flex items-center gap-3">
                  <input
                    ref={addQrInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handleUploadQrForNew(e)}
                    className="hidden"
                  />
                  {newQrDataUrl ? (
                    <img
                      src={newQrDataUrl}
                      alt="QR Preview"
                      className="sv-keep-light h-14 w-14 rounded-lg border border-white/[0.15] bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed border-white/[0.2] bg-[#050508] text-[#94A3B8]">
                      <QrCode className="h-6 w-6" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-white">
                      Optional Scannable QR Code (PNG/JPG/WebP)
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => addQrInputRef.current?.click()}
                        className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#C7D2FE]"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#818CF8]" />
                        <span>{newQrDataUrl ? 'Replace QR' : 'Upload QR'}</span>
                      </button>
                      {newQrDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewQrDataUrl('');
                            if (addQrInputRef.current) {
                              addQrInputRef.current.value = '';
                            }
                          }}
                          className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300"
                        >
                          Remove QR
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#E2E8F0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsActive}
                    onChange={(e) => setNewIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#818CF8]"
                  />
                  <span>Active on User Paywall</span>
                </label>
              </div>

              {accountFormError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {accountFormError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="btn-prestige no-border-anim rounded-xl px-4 py-2 text-xs font-semibold text-[#CBD5E1]"
                >
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  className="btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Payment Account</span>
                </button>
              </div>
            </form>
          )}

          {/* Configured Payment Accounts Grid */}
          {paymentAccounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.15] bg-[#050508]/80 p-6 text-center text-xs text-[#94A3B8]">
              No payment accounts configured yet. Click &quot;+ Add New Payment Account&quot; to add an EasyPaisa, JazzCash, SadaPay, or Bank destination.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {paymentAccounts.map((acc) => {
                const isEditing = editingAccountId === acc.id;

                if (isEditing) {
                  return (
                    <form
                      key={acc.id}
                      onSubmit={handleSaveEditAccount}
                      className="rounded-2xl border border-[#818CF8]/50 bg-[#050508] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold uppercase text-[#C7D2FE]">
                          Editing Account
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingAccountId(null)}
                          className="text-[#94A3B8] hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <input
                        type="text"
                        required
                        value={editWalletName}
                        onChange={(e) => setEditWalletName(e.target.value)}
                        placeholder="Wallet Name"
                        className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#0C0B14] px-3 text-xs text-white focus:border-[#818CF8] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={editAccountTitle}
                        onChange={(e) => setEditAccountTitle(e.target.value)}
                        placeholder="Account Title"
                        className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#0C0B14] px-3 text-xs text-white focus:border-[#818CF8] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={editAccountNumber}
                        onChange={(e) => setEditAccountNumber(e.target.value)}
                        placeholder="Account Number / IBAN"
                        className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#0C0B14] px-3 font-mono text-xs text-white focus:border-[#818CF8] focus:outline-none"
                      />

                      <div className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#0C0B14] p-2.5">
                        <input
                          ref={editQrInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => void handleUploadQrForEdit(e)}
                          className="hidden"
                        />
                        {editQrDataUrl ? (
                          <img
                            src={editQrDataUrl}
                            alt="QR"
                            className="sv-keep-light h-12 w-12 rounded bg-white object-contain p-0.5"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded border border-dashed border-white/[0.2] text-[#94A3B8]">
                            <QrCode className="h-5 w-5" />
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => editQrInputRef.current?.click()}
                            className="btn-prestige no-border-anim rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#C7D2FE]"
                          >
                            <span>{editQrDataUrl ? 'Replace QR' : 'Upload QR'}</span>
                          </button>
                          {editQrDataUrl && (
                            <button
                              type="button"
                              onClick={() => setEditQrDataUrl('')}
                              className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#E2E8F0]">
                          <input
                            type="checkbox"
                            checked={editIsActive}
                            onChange={(e) => setEditIsActive(e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#818CF8]"
                          />
                          <span>Active</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingAccountId(null)}
                            className="rounded-lg border border-white/[0.12] px-3 py-1.5 text-[11px] text-[#94A3B8] hover:text-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="btn-jade-dark no-border-anim inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold"
                          >
                            <Save className="h-3 w-3" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={acc.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      acc.isActive
                        ? 'border-[#818CF8]/35 bg-[#050508]/90'
                        : 'border-white/[0.08] bg-[#050508]/55 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {acc.qrCodeDataUrl ? (
                          <img
                            src={acc.qrCodeDataUrl}
                            alt={`${acc.walletName} QR`}
                            className="sv-keep-light h-12 w-12 shrink-0 rounded-xl border border-white/[0.12] bg-white object-contain p-1"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#0C0B14] text-[#94A3B8]">
                            <QrCode className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-display text-sm font-extrabold text-white truncate">
                            {acc.walletName}
                          </p>
                          <p className="text-[11px] text-[#CBD5E1] truncate">
                            {acc.accountTitle}
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-bold text-[#C7D2FE] truncate">
                            {acc.accountNumber}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePaymentAccount(acc.id)}
                        title={
                          acc.isActive
                            ? 'Click to deactivate on Paywall'
                            : 'Click to activate on Paywall'
                        }
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors ${
                          acc.isActive
                            ? 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]'
                            : 'border-white/[0.15] bg-white/[0.04] text-[#94A3B8]'
                        }`}
                      >
                        {acc.isActive ? (
                          <>
                            <ToggleRight className="h-3.5 w-3.5" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="h-3.5 w-3.5" />
                            <span>Inactive</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <span className="text-[10px] font-mono text-[#94A3B8]">
                        {acc.qrCodeDataUrl ? 'QR Ready ✓' : 'No QR Uploaded'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditingAccount(acc)}
                          className="btn-prestige no-border-anim inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#C7D2FE]"
                        >
                          <Edit3 className="h-3 w-3 text-[#818CF8]" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePaymentAccount(acc.id)}
                          aria-label={`Delete ${acc.walletName}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* PANEL B: MANUAL PAYMENT VERIFICATION QUEUE */}
      <section className="sv-surface-card beam-jade-gold beam-thick beam-slow rounded-2xl p-5 sm:p-6">
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/15 text-[#A5B4FC]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  Panel B — Manual Payment Verification Queue
                </h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Inspect submitted PKR {config.consultationFeePkr} TIDs and full payment screenshots. Approve to unlock user Vault reports or Reject fake proofs permanently.
                </p>
              </div>
            </div>
          </div>

          {/* Queue Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  id: 'all_proofs',
                  label: `All Submitted Proofs (${allSubmittedProofs.length})`,
                },
                {
                  id: 'pending',
                  label: `Pending Manual Review (${pendingProofs.length})`,
                },
                {
                  id: 'approved',
                  label: `Approved & Unlocked (${paidStudents.length})`,
                },
                {
                  id: 'rejected',
                  label: `Rejected — Fake/Invalid (${rejectedProofs.length})`,
                },
              ] as const
            ).map((tab) => {
              const active = queueFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQueueFilter(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'amber-cta no-border-anim'
                      : 'border border-white/[0.1] bg-[#050508] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Proof Ledger Table */}
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#050508]/90">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-[#0C0B14] text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Phone / City &amp; Mode</th>
                    <th className="px-4 py-3 font-semibold">Selected Wallet &amp; Sender</th>
                    <th className="px-4 py-3 font-semibold">TID</th>
                    <th className="px-4 py-3 font-semibold">Screenshot</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                      >
                        No payment records match this filter yet.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((s) => {
                      const bucket = getProofBucket(s);
                      const screenshotUrl = s.payment?.screenshotDataUrl;
                      const walletDisplay =
                        s.payment?.walletName ||
                        s.payment?.method?.toUpperCase() ||
                        s.lastPaymentMethodSelected?.toUpperCase() ||
                        'Not Selected';

                      return (
                        <tr
                          key={s.sessionId}
                          className={`hover:bg-white/[0.025] ${
                            bucket === 'pending'
                              ? 'bg-[#818CF8]/[0.04]'
                              : bucket === 'rejected'
                              ? 'bg-rose-500/[0.03]'
                              : ''
                          }`}
                        >
                          <td className="px-4 py-3.5 align-top">
                            <button
                              type="button"
                              onClick={() => onInspectStudent(s)}
                              className="font-bold text-white hover:text-[#C7D2FE] hover:underline text-left"
                            >
                              {s.name}
                            </button>
                            <p className="mt-0.5 font-mono text-[10px] text-[#94A3B8]">
                              {s.sessionId}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p className="font-mono text-xs text-white">
                              {s.phoneWhatsApp || 'No phone linked'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                              {s.city} ·{' '}
                              {s.counselorMode === 'idea'
                                ? 'Idea Validator'
                                : 'Career Discovery'}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-[#C7D2FE]">
                              {walletDisplay}
                            </p>
                            {s.payment?.recipientNumber && (
                              <p className="font-mono text-[10px] text-[#94A3B8]">
                                To: {s.payment.recipientNumber}
                              </p>
                            )}
                            {s.payment?.senderAccountNameOrNumber && (
                              <p className="mt-0.5 text-[11px] text-[#E2E8F0]">
                                Sender: {s.payment.senderAccountNameOrNumber}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            {s.payment?.transactionId ? (
                              <span className="inline-block rounded-lg border border-white/[0.12] bg-[#0C0B14] px-2.5 py-1 font-mono text-xs font-bold text-[#A5B4FC]">
                                {s.payment.transactionId}
                              </span>
                            ) : (
                              <span className="text-[11px] italic text-[#94A3B8]/60">
                                None
                              </span>
                            )}
                            {s.payment?.timestamp && (
                              <p className="mt-1 font-mono text-[10px] text-[#94A3B8]">
                                {new Date(s.payment.timestamp).toLocaleString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            {screenshotUrl ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setLightboxStudent(s)}
                                  className="group relative h-12 w-12 overflow-hidden rounded-lg border border-[#818CF8]/40 bg-black"
                                  title="Click to inspect full screenshot"
                                >
                                  <img
                                    src={screenshotUrl}
                                    alt={`Proof ${s.payment?.transactionId || s.name}`}
                                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setLightboxStudent(s)}
                                  className="btn-prestige no-border-anim inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#C7D2FE] whitespace-nowrap"
                                >
                                  <Eye className="h-3 w-3 text-[#818CF8]" />
                                  <span>View Full Screenshot</span>
                                </button>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8]/70">
                                <ImagePlus className="h-3.5 w-3.5" />
                                <span>No Screenshot</span>
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top whitespace-nowrap">
                            {renderStatusBadge(s)}
                          </td>

                          <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {bucket !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => approvePayment(s)}
                                  className="btn-jade-dark no-border-anim inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Approve &amp; Unlock Report ✓</span>
                                </button>
                              )}

                              {bucket !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => onRejectPayment(s.sessionId)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 transition-colors"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Reject Proof ✗</span>
                                </button>
                              )}

                              <a
                                href={buildRecoveryWhatsAppUrl(s)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-xl border border-white/[0.12] bg-[#0C0B14] px-2.5 py-1.5 text-[11px] font-semibold text-[#E2E8F0] hover:border-[#818CF8]/60 transition-colors"
                              >
                                <MessageCircle className="h-3.5 w-3.5 text-[#818CF8]" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-SCREEN SCREENSHOT LIGHTBOX MODAL */}
      {lightboxStudent && lightboxStudent.payment?.screenshotDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
        >
          <div className="sv-surface-elevated beam-gold-black beam-thick relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl shadow-2xl">
            <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#050508] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
                  Payment Proof Inspection
                </p>
                <h3 className="font-display text-base font-extrabold text-white">
                  {lightboxStudent.name} ·{' '}
                  {lightboxStudent.payment.walletName ||
                    lightboxStudent.payment.method.toUpperCase()}{' '}
                  · TID: {lightboxStudent.payment.transactionId}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setLightboxStudent(null)}
                aria-label="Close screenshot preview"
                className="rounded-xl border border-white/[0.12] bg-[#0C0B14] p-2 text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto bg-[#050508] p-4 sm:p-6">
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.1] bg-black/60 p-3">
                <img
                  src={lightboxStudent.payment.screenshotDataUrl}
                  alt={`Full payment proof for ${lightboxStudent.payment.transactionId}`}
                  className="max-h-[58vh] w-auto rounded-lg object-contain"
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-white/[0.08] bg-[#0C0B14] p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-[11px] text-[#94A3B8]">Sender Account / Mobile</p>
                  <p className="mt-0.5 font-semibold text-white">
                    {lightboxStudent.payment.senderAccountNameOrNumber || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#94A3B8]">Transaction ID (TID)</p>
                  <p className="mt-0.5 font-mono font-bold text-[#A5B4FC]">
                    {lightboxStudent.payment.transactionId}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#94A3B8]">SHA-256 Anti-Fraud Fingerprint</p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#A5B4FC] truncate">
                    {lightboxStudent.payment.screenshotHash || 'Legacy Record'}
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#050508] px-5 py-4">
              {renderStatusBadge(lightboxStudent)}

              <div className="flex flex-wrap items-center gap-2">
                {getProofBucket(lightboxStudent) !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      approvePayment(lightboxStudent);
                      setLightboxStudent(null);
                    }}
                    className="btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Approve &amp; Unlock Report ✓</span>
                  </button>
                )}

                {getProofBucket(lightboxStudent) !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => {
                      onRejectPayment(lightboxStudent.sessionId);
                      setLightboxStudent(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject Proof ✗</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setLightboxStudent(null)}
                  className="btn-prestige no-border-anim rounded-xl px-4 py-2 text-xs font-semibold text-[#C7D2FE]"
                >
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
