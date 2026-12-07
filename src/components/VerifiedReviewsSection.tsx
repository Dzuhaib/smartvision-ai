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
      className="relative border-b border-slate-200 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {language === 'roman'
                  ? 'Students ke Reviews'
                  : 'Student Reviews'}
              </span>
            </div>

            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              <span className="text-indigo-600">Career &amp; Idea</span> Checkup Reviews
            </h2>

            <p className="mt-3 text-slate-500 sm:text-lg">
              {language === 'roman'
                ? 'PKR 99 Career Verification aur Idea Viability Checkup ke baad students aur founders ne kya real clarity aur outcomes hasil kiye — unhi ke alfaz mein.'
                : 'Real clarity and outcomes shared by students, freelancers, and founders after taking our PKR 99 Career & Idea Verification.'}
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-indigo-500 text-indigo-500" />
                <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                  {stats.avg}
                </span>
              </div>
              <span className="text-xs font-medium text-slate-500">Average Rating</span>
              <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-indigo-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {stats.verifiedPct}% Verified
              </span>
              <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
              <span className="font-mono text-xs font-bold tabular-nums text-slate-600">
                {reviews.length} Reviews
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Filter verified reviews"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1"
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
                    className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-500 hover:bg-white hover:text-slate-900'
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
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <Star className="h-4 w-4 fill-current" />
              <span>Write a Review</span>
            </button>
          </div>
        </div>

        {submitNotice && (
          <p className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-700">
            {submitNotice}
          </p>
        )}
        {loadError && (
          <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
            {loadError}
          </p>
        )}

        {/* Grid or empty state */}
        {filteredReviews.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm font-medium text-slate-500">
              {language === 'roman'
                ? 'Is category mein abhi koi review maujood nahi hai.'
                : 'No verified reviews found in this category yet.'}
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="mt-3 inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <span>{language === 'roman' ? 'Sab Reviews Dekhen' : 'Show All Reviews'}</span>
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredReviews.map((review) => {
              const hasAvatar =
                Boolean(review.avatarDataUrl) && !brokenAvatarIds[review.id];
              const initials = getInitialsFromName(review.userName);
              const displayTag = getNeutralPublicTag(review.programTag);

              return (
                <article
                  key={review.id}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md sm:p-6"
                >
                  <div>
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
                                  ? 'fill-indigo-500 text-indigo-500'
                                  : 'text-slate-200'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {review.isPinned && (
                          <span
                            title="Featured Review"
                            className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600"
                          >
                            <Pin className="h-2.5 w-2.5" />
                            <span>{language === 'roman' ? 'Top' : 'Pinned'}</span>
                          </span>
                        )}

                        {review.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-4 font-display text-base font-bold leading-snug text-slate-900 sm:text-lg">
                      “{review.headline}”
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                      {review.reviewText}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="mb-3.5">
                      <span className="inline-flex max-w-full items-center truncate rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-slate-600">
                        {displayTag}
                      </span>
                    </div>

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
                          className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                          {initials}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {review.userName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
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
      </div>

      {isReviewModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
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
            className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3
                  id="public-review-title"
                  className="font-display text-xl font-bold text-slate-900"
                >
                  Write a Review
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Share your experience without phone, email, or social-link details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                aria-label="Close review form"
                className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-lg font-semibold text-white">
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
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <ImagePlus className="h-4 w-4" />
                    {isCompressingPhoto ? 'Preparing photo…' : 'Avatar Photo (Optional)'}
                  </button>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Square-cropped and compressed to 160×160 JPEG.
                  </p>
                  {photoError && (
                    <p role="alert" className="mt-1 text-xs text-rose-600">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-700">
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
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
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
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-slate-700">
                    Star Rating *
                  </span>
                  <div
                    className="mt-1.5 flex h-11 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3"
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
                              ? 'fill-indigo-500 text-indigo-500'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-auto font-mono text-xs font-bold text-indigo-600">
                      {reviewForm.rating}.0
                    </span>
                  </div>
                </div>
                <label className="block text-xs font-semibold text-slate-700">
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
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {REVIEW_PROGRAM_TAGS.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Bold Outcome Headline * <span className="font-normal text-slate-400">(max 90)</span>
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
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Review Feedback * <span className="font-normal text-slate-400">(max 450)</span>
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
                  className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                />
                <span className="mt-1 block text-right text-[11px] text-slate-400">
                  {reviewForm.reviewText.length}/450
                </span>
              </label>

              {reviewError && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-600">
                  {reviewError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmittingReview || isCompressingPhoto}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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
