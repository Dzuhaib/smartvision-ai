import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Pin,
  PinOff,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  REVIEW_PROGRAM_TAGS,
  REVIEWS_UPDATED_EVENT,
  ReviewItem,
  compressAvatarImageFile,
  getInitialsFromName,
  reviewsStore,
} from '../../services/reviewsStore';

interface AdminReviewsModuleProps {
  globalSearch: string;
}

interface ReviewFormState {
  editingId: string | null;
  userName: string;
  cityAndRole: string;
  rating: 1 | 2 | 3 | 4 | 5;
  programTag: string;
  headline: string;
  reviewText: string;
  avatarDataUrl?: string;
  isVerified: boolean;
  isPinned: boolean;
  isVisible: boolean;
}

const DEFAULT_FORM_STATE: ReviewFormState = {
  editingId: null,
  userName: '',
  cityAndRole: '',
  rating: 5,
  programTag: REVIEW_PROGRAM_TAGS[0],
  headline: '',
  reviewText: '',
  avatarDataUrl: undefined,
  isVerified: true,
  isPinned: false,
  isVisible: true,
};

export const AdminReviewsModule: React.FC<AdminReviewsModuleProps> = ({
  globalSearch,
}) => {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [form, setForm] = useState<ReviewFormState>(DEFAULT_FORM_STATE);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [pendingDeleteReview, setPendingDeleteReview] =
    useState<ReviewItem | null>(null);
  const [isSavingReview, setIsSavingReview] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const sync = async () => {
      try {
        const nextReviews = await reviewsStore.getAllReviews();
        if (active) setReviews(nextReviews);
      } catch (error) {
        if (active) {
          setFormError(
            error instanceof Error ? error.message : 'Could not load reviews.'
          );
        }
      }
    };
    const handleUpdate = () => void sync();
    const realtime = reviewsStore.subscribeToChanges(handleUpdate);
    window.addEventListener(REVIEWS_UPDATED_EVENT, handleUpdate);
    void sync();
    return () => {
      active = false;
      if (realtime) void realtime.unsubscribe();
      window.removeEventListener(REVIEWS_UPDATED_EVENT, handleUpdate);
    };
  }, []);

  const filteredReviews = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter(
      (r) =>
        r.userName.toLowerCase().includes(q) ||
        r.cityAndRole.toLowerCase().includes(q) ||
        r.headline.toLowerCase().includes(q) ||
        r.reviewText.toLowerCase().includes(q) ||
        r.programTag.toLowerCase().includes(q)
    );
  }, [reviews, globalSearch]);

  const stats = useMemo(() => {
    const visible = reviews.filter((r) => r.isVisible);
    const pinned = reviews.filter((r) => r.isPinned);
    const avg =
      visible.length > 0
        ? (
            visible.reduce((sum, r) => sum + r.rating, 0) / visible.length
          ).toFixed(1)
        : '0.0';
    return {
      total: reviews.length,
      visibleCount: visible.length,
      pinnedCount: pinned.length,
      avgRating: avg,
    };
  }, [reviews]);

  const showToast = (msg: string) => {
    setSaveToast(msg);
    window.setTimeout(() => setSaveToast(null), 2800);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setIsCompressingPhoto(true);
    try {
      const compressedDataUrl = await compressAvatarImageFile(file);
      setForm((prev) => ({ ...prev, avatarDataUrl: compressedDataUrl }));
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Could not compress image. Please try another photo.'
      );
    } finally {
      setIsCompressingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (form.userName.trim().length < 2) {
      setFormError('Please enter the student / user name.');
      return;
    }
    if (form.cityAndRole.trim().length < 2) {
      setFormError('Please enter City & Role (e.g. "Lahore · Student").');
      return;
    }
    if (form.headline.trim().length < 4) {
      setFormError('Please enter a short bold outcome headline.');
      return;
    }
    if (form.reviewText.trim().length < 10) {
      setFormError('Please enter detailed review feedback (at least 10 characters).');
      return;
    }

    const wasEditing = Boolean(form.editingId);
    setIsSavingReview(true);
    try {
      const updatedList = await reviewsStore.saveReview({
        id: form.editingId || undefined,
        userName: form.userName,
        cityAndRole: form.cityAndRole,
        rating: form.rating,
        headline: form.headline,
        reviewText: form.reviewText,
        programTag: form.programTag,
        avatarDataUrl: form.avatarDataUrl,
        isVerified: form.isVerified,
        isPinned: form.isPinned,
        isVisible: form.isVisible,
      });
      setReviews(updatedList);
      setForm(DEFAULT_FORM_STATE);
      setPhotoError(null);
      showToast(
        wasEditing
          ? 'Review updated and synced to Landing Page!'
          : 'New review saved and published!'
      );
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not save this review.'
      );
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleStartEdit = (item: ReviewItem) => {
    setFormError(null);
    setPhotoError(null);
    setForm({
      editingId: item.id,
      userName: item.userName,
      cityAndRole: item.cityAndRole,
      rating: item.rating,
      programTag: item.programTag,
      headline: item.headline,
      reviewText: item.reviewText,
      avatarDataUrl: item.avatarDataUrl,
      isVerified: item.isVerified,
      isPinned: item.isPinned,
      isVisible: item.isVisible,
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCancelEdit = () => {
    setForm(DEFAULT_FORM_STATE);
    setFormError(null);
    setPhotoError(null);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteReview) return;
    const deletedId = pendingDeleteReview.id;
    try {
      const next = await reviewsStore.deleteReview(deletedId);
      setReviews(next);
      if (form.editingId === deletedId) {
        setForm(DEFAULT_FORM_STATE);
      }
      setPendingDeleteReview(null);
      showToast('Review deleted.');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not delete this review.'
      );
    }
  };

  const handlePinToggle = async (item: ReviewItem) => {
    try {
      setReviews(
        await reviewsStore.togglePinReview(item.id, item.isPinned)
      );
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not update pinned status.'
      );
    }
  };

  const handleVisibilityToggle = async (item: ReviewItem) => {
    try {
      setReviews(
        await reviewsStore.toggleVisibilityReview(item.id, item.isVisible)
      );
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not update visibility.'
      );
    }
  };

  const displayRating = hoverRating ?? form.rating;
  const initialsPreview = getInitialsFromName(form.userName || 'Student');

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#00F5D4]">
            Social Proof Control Center
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
            Reviews Manager
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
            Add verified student reviews, upload compressed client avatars, pin highlights, or toggle public visibility in real time.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center sm:w-auto">
          <div className="rounded-xl border border-white/[0.08] bg-[#0B0E17] px-3.5 py-2.5">
            <p className="font-mono text-[10px] uppercase text-[#94A3B8]">
              Total
            </p>
            <p className="font-mono text-base font-extrabold tabular-nums text-white">
              {stats.total}
            </p>
          </div>
          <div className="rounded-xl border border-[#10B981]/30 bg-[#0B0E17] px-3.5 py-2.5">
            <p className="font-mono text-[10px] uppercase text-[#94A3B8]">
              Visible
            </p>
            <p className="font-mono text-base font-extrabold tabular-nums text-[#10B981]">
              {stats.visibleCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#FF9500]/30 bg-[#0B0E17] px-3.5 py-2.5">
            <p className="font-mono text-[10px] uppercase text-[#94A3B8]">
              Avg Rating
            </p>
            <p className="font-mono text-base font-extrabold tabular-nums text-[#FF9500]">
              {stats.avgRating} ★
            </p>
          </div>
        </div>
      </div>

      {saveToast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/45 bg-[#10B981]/15 px-4 py-3 text-xs font-semibold text-[#10B981]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* ADD / EDIT REVIEW FORM */}
      <div
        ref={formRef}
        className="glass-card rounded-2xl border border-white/[0.1] bg-[#0B0E17]/95 p-5 sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-lg font-bold text-white">
            {form.editingId ? 'Edit Existing Review' : 'Add New Verified Review'}
          </h3>
          {form.editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#06070B] px-3 py-1.5 text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Avatar Photo Upload Column */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#06070B]/80 p-5 text-center">
              <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[#00F5D4]/45 bg-gradient-to-br from-[#FF5C00]/30 via-[#0E111A] to-[#00F5D4]/30 shadow-[0_0_24px_rgba(0,245,212,0.18)]">
                {form.avatarDataUrl ? (
                  <img
                    src={form.avatarDataUrl}
                    alt={form.userName || 'Uploaded user avatar'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-2xl font-extrabold text-white">
                    {initialsPreview}
                  </span>
                )}
              </div>

              <p className="mt-3 text-xs font-semibold text-white">
                Client Avatar Photo (Optional)
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                Auto-cropped &amp; compressed to 160×160 JPEG so storage stays fast even with 40+ photos.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoUpload(e)}
                className="sr-only"
                aria-label="Upload client avatar photo"
              />

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={isCompressingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#00F5D4]/45 bg-[#00F5D4]/12 px-3.5 py-2 text-xs font-bold text-[#00F5D4] hover:bg-[#00F5D4]/22 transition-colors disabled:opacity-50"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>
                    {isCompressingPhoto
                      ? 'Compressing...'
                      : form.avatarDataUrl
                      ? 'Change Photo'
                      : 'Upload Photo'}
                  </span>
                </button>

                {form.avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, avatarDataUrl: undefined }))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove Photo</span>
                  </button>
                )}
              </div>

              {photoError && (
                <p className="mt-2.5 text-[11px] font-medium text-rose-400">
                  {photoError}
                </p>
              )}
            </div>

            {/* Primary Review Fields Column */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    User Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.userName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, userName: e.target.value }))
                    }
                    placeholder="e.g., Usman Ali"
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#00F5D4] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    City &amp; Role *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.cityAndRole}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        cityAndRole: e.target.value,
                      }))
                    }
                    placeholder="e.g., Islamabad · University Student"
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#00F5D4] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Star Rating *
                  </label>
                  <div
                    className="mt-1.5 flex h-11 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5"
                    onMouseLeave={() => setHoverRating(null)}
                  >
                    {([1, 2, 3, 4, 5] as const).map((starVal) => {
                      const active = starVal <= displayRating;
                      return (
                        <button
                          key={starVal}
                          type="button"
                          onMouseEnter={() => setHoverRating(starVal)}
                          onClick={() =>
                            setForm((prev) => ({ ...prev, rating: starVal }))
                          }
                          aria-label={`Rate ${starVal} out of 5 stars`}
                          className="p-1 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`h-5 w-5 transition-colors ${
                              active
                                ? 'fill-[#FBBF24] text-[#FF9500] drop-shadow-[0_0_8px_rgba(255,149,0,0.65)]'
                                : 'text-[#475569]'
                            }`}
                          />
                        </button>
                      );
                    })}
                    <span className="ml-auto font-mono text-xs font-bold tabular-nums text-[#FF9500]">
                      {form.rating}.0 / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1]">
                    Program / Deal Tag *
                  </label>
                  <select
                    value={form.programTag}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, programTag: e.target.value }))
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5 text-xs sm:text-sm text-white focus:border-[#00F5D4] focus:outline-none"
                  >
                    {REVIEW_PROGRAM_TAGS.map((tag) => (
                      <option key={tag} value={tag} className="bg-[#0B0E17]">
                        {tag}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Bold Outcome Headline *
                </label>
                <input
                  type="text"
                  required
                  value={form.headline}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, headline: e.target.value }))
                  }
                  placeholder="e.g., Wrong career se bach gaya aur 1st client mil gaya"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Review Feedback *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.reviewText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, reviewText: e.target.value }))
                  }
                  placeholder="Write authentic user feedback about their checkup or course experience..."
                  className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06070B] p-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              {/* Visibility & Verification Toggles */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  aria-pressed={form.isVerified}
                  onClick={() =>
                    setForm((prev) => ({ ...prev, isVerified: !prev.isVerified }))
                  }
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    form.isVerified
                      ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
                      : 'border-white/[0.1] bg-[#06070B] text-[#94A3B8]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>✓ Verified Student Badge</span>
                </button>

                <button
                  type="button"
                  aria-pressed={form.isPinned}
                  onClick={() =>
                    setForm((prev) => ({ ...prev, isPinned: !prev.isPinned }))
                  }
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    form.isPinned
                      ? 'border-[#FF9500]/55 bg-[#FF5C00]/15 text-[#FF9500]'
                      : 'border-white/[0.1] bg-[#06070B] text-[#94A3B8]'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                  <span>📌 Pin to Top</span>
                </button>

                <button
                  type="button"
                  aria-pressed={form.isVisible}
                  onClick={() =>
                    setForm((prev) => ({ ...prev, isVisible: !prev.isVisible }))
                  }
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    form.isVisible
                      ? 'border-[#00F5D4]/50 bg-[#00F5D4]/15 text-[#00F5D4]'
                      : 'border-white/[0.1] bg-[#06070B] text-[#94A3B8]'
                  }`}
                >
                  {form.isVisible ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  <span>👁 Show on Website</span>
                </button>
              </div>
            </div>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300">
              {formError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            {form.editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="rounded-xl border border-white/[0.12] bg-[#06070B] px-5 py-2.5 text-xs font-bold text-[#CBD5E1] hover:text-white transition-colors"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={isSavingReview}
              className="amber-cta no-border-anim rounded-xl px-6 py-2.5 text-xs sm:text-sm font-bold text-white"
            >
              {isSavingReview
                ? 'Saving…'
                : form.editingId
                ? 'Update Review'
                : 'Save Review'}
            </button>
          </div>
        </form>
      </div>

      {/* ADMIN REVIEWS MANAGEMENT LIST */}
      <div className="glass-card rounded-2xl border border-white/[0.1] bg-[#0B0E17]/95 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-lg font-bold text-white">
            Saved Reviews ({filteredReviews.length})
          </h3>
          <span className="text-xs text-[#94A3B8]">
            Pinned reviews appear first on the public Landing Page.
          </span>
        </div>

        {filteredReviews.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-white">
              No reviews match your current view.
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Use the form above to add a new verified student or checkup review.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredReviews.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                  !item.isVisible
                    ? 'border-white/[0.06] bg-[#06070B]/45 opacity-75'
                    : item.isPinned
                    ? 'border-[#FF9500]/35 bg-[#06070B]/85'
                    : 'border-white/[0.08] bg-[#06070B]/75'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {/* Avatar Thumbnail */}
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#00F5D4]/40 bg-gradient-to-br from-[#FF5C00]/35 via-[#0E111A] to-[#00F5D4]/30">
                    {item.avatarDataUrl ? (
                      <img
                        src={item.avatarDataUrl}
                        alt={item.userName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-xs font-extrabold text-white">
                        {getInitialsFromName(item.userName)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-white">
                        {item.userName}
                      </span>
                      <span className="text-xs text-[#94A3B8]">
                        {item.cityAndRole}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < item.rating
                                ? 'fill-[#FBBF24] text-[#FF9500]'
                                : 'text-[#334155]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-[#00F5D4]/30 bg-[#00F5D4]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#00F5D4]">
                        {item.programTag}
                      </span>
                      {item.isPinned && (
                        <span className="rounded-md border border-[#FF9500]/45 bg-[#FF5C00]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF9500]">
                          Pinned
                        </span>
                      )}
                      {!item.isVisible && (
                        <span className="rounded-md border border-slate-600/40 bg-slate-800/60 px-2 py-0.5 font-mono text-[10px] font-bold text-[#94A3B8]">
                          Hidden
                        </span>
                      )}
                      {item.isVerified && (
                        <span className="rounded-md border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#10B981]">
                          ✓ Verified
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-white">
                      {item.headline}
                    </p>
                    <p className="text-xs leading-relaxed text-[#CBD5E1] line-clamp-2">
                      {item.reviewText}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handlePinToggle(item)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      item.isPinned
                        ? 'border-[#FF9500]/45 bg-[#FF5C00]/15 text-[#FF9500]'
                        : 'border-white/[0.1] bg-[#0E111A] text-[#CBD5E1] hover:border-[#FF9500]/50'
                    }`}
                  >
                    {item.isPinned ? (
                      <>
                        <PinOff className="h-3.5 w-3.5" />
                        <span>Unpin</span>
                      </>
                    ) : (
                      <>
                        <Pin className="h-3.5 w-3.5" />
                        <span>Pin</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleVisibilityToggle(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0E111A] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F5D4]/50 hover:text-white transition-colors"
                  >
                    {item.isVisible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5 text-[#10B981]" />
                        <span>Show</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0E111A] px-2.5 py-1.5 text-xs font-semibold text-[#00F5D4] hover:border-[#00F5D4]/50 transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDeleteReview(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sleek Dark-Obsidian Confirmation Popup for Review Deletion */}
      {pendingDeleteReview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-review-confirm-title"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div className="glass-card relative w-full max-w-md overflow-hidden rounded-2xl border border-rose-500/35 bg-[#0B0E17]/95 shadow-[0_0_60px_rgba(244,63,94,0.2)]">
            <div className="h-1 w-full bg-gradient-to-r from-rose-500 via-[#FF5C00] to-[#FF9500]" />
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3
                      id="delete-review-confirm-title"
                      className="font-display text-base sm:text-lg font-extrabold text-white"
                    >
                      Delete Review Permanently?
                    </h3>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      {pendingDeleteReview.userName} · {pendingDeleteReview.programTag}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDeleteReview(null)}
                  aria-label="Close delete confirmation"
                  className="rounded-lg border border-white/[0.1] p-1.5 text-[#94A3B8] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                This review will be permanently removed from Admin and the public Landing Page. You can alternatively use Hide if you want to keep it saved privately.
              </p>

              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingDeleteReview(null)}
                  className="rounded-xl border border-white/[0.14] bg-[#06070B] px-4 py-2.5 text-xs font-bold text-[#CBD5E1] hover:border-white/30 hover:text-white transition-colors"
                >
                  No, Keep Review
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmDelete()}
                  className="rounded-xl border border-rose-500/60 bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-500 transition-colors"
                >
                  Yes, Delete Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
