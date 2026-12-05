import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Pin,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { Language } from '../types/career';
import {
  compressAvatarImageFile,
  getInitialsFromName,
  REVIEW_PROGRAM_TAGS,
  ReviewAlreadySubmittedError,
  REVIEWS_UPDATED_EVENT,
  ReviewItem,
  reviewsStore,
} from '../services/reviewsStore';
import { telemetryStore } from '../services/telemetryStore';

type ReviewFilter = 'all' | 'career' | 'idea';

interface VerifiedReviewsSectionProps {
  language: Language;
}

const REVIEW_BEAMS = [
  'beam-gold-black beam-fast',
  'beam-violet-gold beam-med beam-rev',
  'beam-jade-gold beam-slow',
  'beam-rose-gold beam-xslow beam-rev',
];

function isIdeaCheckupTag(tag: string): boolean {
  return tag.toLowerCase().includes('idea');
}

function getNeutralPublicTag(tag: string): string {
  if (isIdeaCheckupTag(tag)) {
    return 'Idea Checkup (PKR 99)';
  }
  if (tag.toLowerCase().includes('deal')) {
    return 'Career Checkup (PKR 99)';
  }
  return tag;
}

export const VerifiedReviewsSection: React.FC<VerifiedReviewsSectionProps> = ({
  language,
}) => {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<ReviewFilter>('all');
  const [brokenAvatarIds, setBrokenAvatarIds] = useState<Record<string, boolean>>({});
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewForm, setReviewForm] = useState<{
    userName: string;
    cityAndRole: string;
    rating: 1 | 2 | 3 | 4 | 5;
    programTag: string;
    headline: string;
    reviewText: string;
    avatarDataUrl?: string;
  }>({
    userName: '',
    cityAndRole: '',
    rating: 5 as 1 | 2 | 3 | 4 | 5,
    programTag: REVIEW_PROGRAM_TAGS[0],
    headline: '',
    reviewText: '',
    avatarDataUrl: undefined as string | undefined,
  });
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const syncReviews = async () => {
      try {
        const nextReviews = await reviewsStore.getVisibleReviews();
        if (active) {
          setReviews(nextReviews);
          setBrokenAvatarIds({});
          setLoadError(null);
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Could not load reviews.'
          );
        }
      }
    };

    const realtime = reviewsStore.subscribeToChanges(() => void syncReviews());
    const handleLocalUpdate = () => void syncReviews();
    window.addEventListener(REVIEWS_UPDATED_EVENT, handleLocalUpdate);
    void syncReviews();
    return () => {
      active = false;
      if (realtime) void realtime.unsubscribe();
      window.removeEventListener(REVIEWS_UPDATED_EVENT, handleLocalUpdate);
    };
  }, []);

  const filteredReviews = useMemo(() => {
    if (activeFilter === 'career') {
      return reviews.filter((r) => !isIdeaCheckupTag(r.programTag));
    }
    if (activeFilter === 'idea') {
      return reviews.filter((r) => isIdeaCheckupTag(r.programTag));
    }
    return reviews;
  }, [reviews, activeFilter]);

  const stats = useMemo(() => {
    if (reviews.length === 0) {
      return { avg: '0.0', verifiedPct: 0 };
    }
    const totalStars = reviews.reduce((sum, item) => sum + item.rating, 0);
    const verifiedCount = reviews.filter((item) => item.isVerified).length;
    return {
      avg: (totalStars / reviews.length).toFixed(1),
      verifiedPct: Math.round((verifiedCount / reviews.length) * 100),
    };
  }, [reviews]);

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setIsCompressingPhoto(true);
    try {
      const avatarDataUrl = await compressAvatarImageFile(file);
      setReviewForm((previous) => ({ ...previous, avatarDataUrl }));
    } catch (error) {
      setPhotoError(
        error instanceof Error ? error.message : 'Could not process this photo.'
      );
    } finally {
      setIsCompressingPhoto(false);
    }
  };

  const handleReviewSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setReviewError(null);
    setSubmitNotice(null);
    setIsSubmittingReview(true);
    try {
      await reviewsStore.submitPublicReview(reviewForm);
      void telemetryStore.logEvent(
        'REVIEW_SUBMITTED',
        'Submitted a public review',
        language
      );
      const visibleReviews = await reviewsStore.getVisibleReviews();
      setReviews(visibleReviews);
      setSubmitNotice(
        reviewForm.rating >= 4
          ? 'Thank you! Your review is now live.'
          : 'Thank you! Your review was received for moderation.'
      );
      setReviewForm({
        userName: '',
        cityAndRole: '',
        rating: 5,
        programTag: REVIEW_PROGRAM_TAGS[0],
        headline: '',
        reviewText: '',
        avatarDataUrl: undefined,
      });
      setIsReviewModalOpen(false);
    } catch (error) {
      setReviewError(
        error instanceof ReviewAlreadySubmittedError
          ? 'You have already submitted your review. Thank you!'
          : error instanceof Error
          ? error.message
          : 'Could not submit your review. Please try again.'
      );
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const filterOptions: Array<{ id: ReviewFilter; labelEn: string; labelRoman: string }> = [
    { id: 'all', labelEn: 'All Checkups', labelRoman: 'Sab Reviews' },
    { id: 'career', labelEn: 'Career Checkup', labelRoman: 'Career Checkup' },
    { id: 'idea', labelEn: 'Idea Checkup', labelRoman: 'Idea Checkup' },
  ];

  return (
    <section
      id="verified-reviews"
      className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12"
    >
      {/* Subtle Ambient Aura Behind Section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-6 -z-10 mx-auto h-64 max-w-4xl rounded-full bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.09)_0%,rgba(139,92,246,0.08)_45%,rgba(245,158,11,0.06)_70%,transparent_85%)] blur-2xl"
      />

      {/* Section Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="beam-jade-gold beam-fast no-border-anim inline-flex items-center gap-2 rounded-full bg-[#050508] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em]">
            <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
            <span className="text-grad-jade">
              {language === 'roman'
                ? 'Students ke Reviews'
                : 'Student Reviews'}
            </span>
          </div>

          <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-4xl">
            <span className="text-grad-gold">Career &amp; Idea</span> Checkup Reviews
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
            {language === 'roman'
              ? 'PKR 99 Career Verification aur Idea Viability Checkup ke baad students aur founders ne kya real clarity aur outcomes hasil kiye — unhi ke alfaz mein.'
              : 'Real clarity and outcomes shared by students, freelancers, and founders after taking our PKR 99 Career & Idea Verification.'}
          </p>
        </div>

        {/* Live Rating Badge + Filter Tabs */}
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <div className="sv-surface-card beam-gold-black beam-med no-border-anim inline-flex flex-wrap items-center gap-2.5 rounded-2xl bg-[#050508] px-4 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.65)]">
            <div className="flex items-center gap-1.5">
              <Star className="h-4 w-4 fill-[#F59E0B] text-[#FDE047]" />
              <span className="font-mono text-sm font-extrabold tabular-nums text-grad-gold">
                {stats.avg}
              </span>
            </div>
            <span className="text-xs font-semibold text-[#CBD5E1]">
              {language === 'roman' ? 'Average Rating' : 'Average Rating'}
            </span>
            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#6EE7B7]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
              {stats.verifiedPct}% {language === 'roman' ? 'Verified' : 'Verified'}
            </span>
            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
            <span className="font-mono text-xs font-bold tabular-nums text-[#C4B5FD]">
              {reviews.length} {language === 'roman' ? 'Reviews' : 'Reviews'}
            </span>
          </div>

          {/* Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter verified reviews"
            className="beam-violet-gold beam-slow beam-rev no-border-anim inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#0C0B14] p-1"
          >
            {filterOptions.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`relative z-10 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#FEF08A] via-[#F59E0B] to-[#B45309] text-[#050508] shadow-[0_0_16px_rgba(245,158,11,0.35)]'
                      : 'text-[#CBD5E1] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {language === 'roman' ? tab.labelRoman : tab.labelEn}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setReviewError(null);
              setPhotoError(null);
              setIsReviewModalOpen(true);
            }}
            className="amber-cta no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#050508] shadow-[0_0_20px_rgba(245,158,11,0.2)]"
          >
            <Star className="h-4 w-4 fill-current" />
            <span>Write a Review</span>
          </button>
        </div>
      </div>

      {submitNotice && (
        <p className="mt-4 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm text-[#6EE7B7]">
          {submitNotice}
        </p>
      )}
      {loadError && (
        <p role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {loadError}
        </p>
      )}

      {/* Reviews Grid or Filtered Empty State */}
      {filteredReviews.length === 0 ? (
        <div className="sv-surface-card beam-gold-black mt-8 rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-[#CBD5E1]">
            {language === 'roman'
              ? 'Is category mein abhi koi review maujood nahi hai.'
              : 'No verified reviews found in this category yet.'}
          </p>
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="btn-prestige no-border-anim mt-3 inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
          >
            <span>{language === 'roman' ? 'Sab Reviews Dekhen' : 'Show All Reviews'}</span>
          </button>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredReviews.map((review, idx) => {
            const isIdea = isIdeaCheckupTag(review.programTag);
            const displayTag = getNeutralPublicTag(review.programTag);
            const hasAvatar = Boolean(review.avatarDataUrl) && !brokenAvatarIds[review.id];
            const initials = getInitialsFromName(review.userName);
            const beamClass = REVIEW_BEAMS[idx % REVIEW_BEAMS.length];

            return (
              <article
                key={review.id}
                className={`sv-surface-card ${beamClass} group relative flex h-full flex-col justify-between rounded-2xl p-5 sm:p-6 shadow-[0_14px_40px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:-translate-y-0.5`}
              >
                <div className="relative z-10">
                  {/* 1. Top Row: 5 Stars + Verified Badge + Optional Pin */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {([1, 2, 3, 4, 5] as const).map((starIdx) => {
                        const filled = starIdx <= review.rating;
                        return (
                          <Star
                            key={starIdx}
                            className={`h-4 w-4 ${
                              filled
                                ? 'fill-[#F59E0B] text-[#FDE047] drop-shadow-[0_0_6px_rgba(245,158,11,0.45)]'
                                : 'text-white/15'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {review.isPinned && (
                        <span
                          title="Featured Review"
                          className="no-border-anim inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FEF08A]"
                        >
                          <Pin className="h-2.5 w-2.5" />
                          <span>{language === 'roman' ? 'Top' : 'Pinned'}</span>
                        </span>
                      )}

                      {review.isVerified && (
                        <span className="no-border-anim inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#6EE7B7]">
                          <CheckCircle2 className="h-3 w-3 text-[#10B981]" />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 2. Bold Outcome Headline */}
                  <h3 className="mt-4 font-display text-base sm:text-lg font-bold leading-snug text-[#F8FAFC]">
                    “{review.headline}”
                  </h3>

                  {/* 3. Readable Review Text */}
                  <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                    {review.reviewText}
                  </p>
                </div>

                {/* Footer: Checkup Type Label + Author Profile */}
                <div className="relative z-10 mt-5 border-t border-white/[0.08] pt-4">
                  {/* 4. Checkup Type Badge */}
                  <div className="mb-3.5">
                    <span
                      className={`no-border-anim inline-flex max-w-full items-center truncate rounded-lg border px-2.5 py-1 text-[11px] font-bold tracking-wide ${
                        isIdea
                          ? 'border-[#10B981]/35 bg-[#10B981]/12 text-[#6EE7B7]'
                          : 'border-[#8B5CF6]/35 bg-[#8B5CF6]/12 text-[#C4B5FD]'
                      }`}
                    >
                      {displayTag}
                    </span>
                  </div>

                  {/* 5. Circular Avatar + Name + City & Role */}
                  <div className="flex items-center gap-3">
                    {hasAvatar ? (
                      <img
                        src={review.avatarDataUrl}
                        alt={review.userName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenAvatarIds((prev) => ({
                            ...prev,
                            [review.id]: true,
                          }))
                        }
                        className="h-10 w-10 shrink-0 rounded-full border border-[#F59E0B]/40 object-cover shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                      />
                    ) : (
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F59E0B]/50 bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#050508] text-xs font-extrabold text-[#050508] shadow-[0_0_15px_rgba(245,158,11,0.24)]"
                      >
                        {initials}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#F8FAFC]">
                        {review.userName}
                      </p>
                      <p className="truncate text-xs text-[#94A3B8]">
                        {review.cityAndRole}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {isReviewModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsReviewModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-review-title"
            className="glass-card relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#F59E0B]/35 bg-[#0B0E17]/95 p-5 shadow-[0_0_60px_rgba(245,158,11,0.16)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <h3
                  id="public-review-title"
                  className="font-display text-xl font-extrabold text-white"
                >
                  Write a Review
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  Share your experience without phone, email, or social-link details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                aria-label="Close review form"
                className="rounded-lg border border-white/[0.12] p-2 text-[#94A3B8] transition-colors hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F59E0B]/50 bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#050508] text-lg font-extrabold text-[#050508]">
                  {reviewForm.avatarDataUrl ? (
                    <img
                      src={reviewForm.avatarDataUrl}
                      alt="Review avatar preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitialsFromName(reviewForm.userName || 'SV')
                  )}
                </div>
                <div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(event) => void handlePhotoUpload(event)}
                    className="sr-only"
                    aria-label="Choose optional avatar photo"
                  />
                  <button
                    type="button"
                    disabled={isCompressingPhoto}
                    onClick={() => avatarInputRef.current?.click()}
                    className="amber-cta no-border-anim inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold text-[#050508] disabled:opacity-50"
                  >
                    <ImagePlus className="h-4 w-4" />
                    {isCompressingPhoto ? 'Preparing photo…' : 'Avatar Photo (Optional)'}
                  </button>
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    Square-cropped and compressed to 160×160 JPEG.
                  </p>
                  {photoError && (
                    <p role="alert" className="mt-1 text-xs text-rose-300">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Full Name *
                  <input
                    required
                    type="text"
                    maxLength={80}
                    autoComplete="name"
                    value={reviewForm.userName}
                    onChange={(event) =>
                      setReviewForm((previous) => ({
                        ...previous,
                        userName: event.target.value,
                      }))
                    }
                    placeholder="e.g., Ayesha Khan"
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  City &amp; Role *
                  <input
                    required
                    type="text"
                    maxLength={100}
                    value={reviewForm.cityAndRole}
                    onChange={(event) =>
                      setReviewForm((previous) => ({
                        ...previous,
                        cityAndRole: event.target.value,
                      }))
                    }
                    placeholder="Wah Cantt • Student"
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#CBD5E1]">
                    Star Rating *
                  </span>
                  <div
                    className="mt-1.5 flex h-11 items-center gap-1 rounded-xl border border-white/[0.12] bg-[#06070B] px-3"
                    onMouseLeave={() => setHoverRating(null)}
                  >
                    {([1, 2, 3, 4, 5] as const).map((star) => (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverRating(star)}
                        onFocus={() => setHoverRating(star)}
                        onBlur={() => setHoverRating(null)}
                        onClick={() =>
                          setReviewForm((previous) => ({
                            ...previous,
                            rating: star,
                          }))
                        }
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-pressed={reviewForm.rating === star}
                        className="p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= (hoverRating ?? reviewForm.rating)
                              ? 'fill-[#F59E0B] text-[#FDE047]'
                              : 'text-white/20'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-auto font-mono text-xs font-bold text-[#FDE047]">
                      {reviewForm.rating}.0
                    </span>
                  </div>
                </div>
                <label className="block text-xs font-semibold text-[#CBD5E1]">
                  Program / Deal Tag *
                  <select
                    required
                    value={reviewForm.programTag}
                    onChange={(event) =>
                      setReviewForm((previous) => ({
                        ...previous,
                        programTag: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                  >
                    {REVIEW_PROGRAM_TAGS.map((tag) => (
                      <option key={tag} value={tag} className="bg-[#0B0E17]">
                        {tag}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Bold Outcome Headline * <span className="font-normal text-[#94A3B8]">(max 90)</span>
                <input
                  required
                  type="text"
                  maxLength={90}
                  value={reviewForm.headline}
                  onChange={(event) =>
                    setReviewForm((previous) => ({
                      ...previous,
                      headline: event.target.value,
                    }))
                  }
                  placeholder="What changed for you?"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#06070B] px-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Review Feedback * <span className="font-normal text-[#94A3B8]">(max 450)</span>
                <textarea
                  required
                  rows={4}
                  maxLength={450}
                  value={reviewForm.reviewText}
                  onChange={(event) =>
                    setReviewForm((previous) => ({
                      ...previous,
                      reviewText: event.target.value,
                    }))
                  }
                  placeholder="Share your experience..."
                  className="mt-1.5 w-full resize-y rounded-xl border border-white/[0.12] bg-[#06070B] p-3.5 text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none"
                />
                <span className="mt-1 block text-right text-[11px] text-[#64748B]">
                  {reviewForm.reviewText.length}/450
                </span>
              </label>

              {reviewError && (
                <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {reviewError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmittingReview || isCompressingPhoto}
                className="amber-cta no-border-anim flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-[#050508] shadow-[0_0_22px_rgba(245,158,11,0.2)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmittingReview ? 'Submitting…' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
