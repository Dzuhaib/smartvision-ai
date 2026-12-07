import { getDynamicSupabaseClient } from './adminActionsClient';

export const REVIEW_SUBMISSION_LOCK_KEY = 'sv_public_review_submitted_v1';
export const REVIEWS_UPDATED_EVENT = 'smart-vision-reviews-updated';

export const REVIEW_PROGRAM_TAGS = [
  'Career Checkup (PKR 99)',
  'Idea Checkup',
  'Smart Learning Course',
] as const;

export type ReviewProgramTag = (typeof REVIEW_PROGRAM_TAGS)[number] | string;

export interface ReviewItem {
  id: string;
  userName: string;
  cityAndRole: string;
  rating: 1 | 2 | 3 | 4 | 5;
  headline: string;
  reviewText: string;
  programTag: ReviewProgramTag;
  avatarDataUrl?: string;
  isVerified: boolean;
  isPinned: boolean;
  isVisible: boolean;
  createdAt: string;
}

export interface PublicReviewInput {
  userName: string;
  cityAndRole: string;
  rating: 1 | 2 | 3 | 4 | 5;
  headline: string;
  reviewText: string;
  programTag: ReviewProgramTag;
  avatarDataUrl?: string;
}

interface ReviewRow {
  id: string;
  user_name: string;
  city_and_role: string;
  rating: number;
  headline: string;
  review_text: string;
  program_tag: string;
  avatar_data_url: string | null;
  is_verified: boolean;
  is_pinned: boolean;
  is_visible: boolean;
  created_at: string;
}

const REVIEW_SELECT_COLUMNS =
  'id,user_name,city_and_role,rating,headline,review_text,program_tag,avatar_data_url,is_verified,is_pinned,is_visible,created_at';

export class ReviewAlreadySubmittedError extends Error {
  constructor() {
    super('You have already submitted your review. Thank you!');
    this.name = 'ReviewAlreadySubmittedError';
  }
}

function getSupabaseClient() {
  const supabase = getDynamicSupabaseClient();
  if (!supabase) {
    throw new Error('Reviews are temporarily unavailable because Supabase is not configured.');
  }
  return supabase;
}

function emitReviewsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REVIEWS_UPDATED_EVENT));
  }
}

function sortReviews(list: ReviewItem[]): ReviewItem[] {
  return [...list].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function mapReviewRow(row: ReviewRow): ReviewItem {
  const rating =
    row.rating === 1
      ? 1
      : row.rating === 2
      ? 2
      : row.rating === 3
      ? 3
      : row.rating === 4
      ? 4
      : row.rating === 5
      ? 5
      : null;
  if (rating === null) {
    throw new Error(`Review ${row.id} has an invalid star rating.`);
  }
  return {
    id: row.id,
    userName: row.user_name,
    cityAndRole: row.city_and_role,
    rating,
    headline: row.headline,
    reviewText: row.review_text,
    programTag: row.program_tag,
    avatarDataUrl: row.avatar_data_url || undefined,
    isVerified: Boolean(row.is_verified),
    isPinned: Boolean(row.is_pinned),
    isVisible: Boolean(row.is_visible),
    createdAt: row.created_at,
  };
}

async function fetchReviews(visibleOnly: boolean): Promise<ReviewItem[]> {
  let query = getSupabaseClient()
    .from('reviews')
    .select(REVIEW_SELECT_COLUMNS)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false });
  if (visibleOnly) query = query.eq('is_visible', true);

  const { data, error } = await query;
  if (error) throw new Error(`Could not load reviews: ${error.message}`);
  return sortReviews((data || []).map((row) => mapReviewRow(row as ReviewRow)));
}

function buildDeviceFingerprint(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 40;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot create a private device check.');
  context.textBaseline = 'top';
  context.font = '14px Arial';
  context.fillStyle = '#263238';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#818CF8';
  context.fillText('Smart Vision review check', 4, 4);

  return [
    navigator.userAgent,
    navigator.language,
    navigator.platform,
    `${screen.width}x${screen.height}x${screen.colorDepth}`,
    String(window.devicePixelRatio || 1),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    canvas.toDataURL('image/png'),
  ].join('|');
}

async function getDeviceHash(): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure review submission is unavailable in this browser.');
  }
  const bytes = new TextEncoder().encode(buildDeviceFingerprint());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

const CONTACT_OR_SPAM_PATTERNS = [
  /\b(?:https?:\/\/|www\.)/i,
  /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i,
  /\b[\w.-]+\.(?:com|net|org|pk|io)\b/i,
  /(?:\+?92[\s().-]?|0)3\d{2}[\s().-]?\d{3}[\s().-]?\d{4}\b/i,
  /\b(?:fuck|fucking|shit|bitch|bastard|asshole|motherfucker|cunt|chutiya|madarchod|bhenchod|harami|beghairat)\b/i,
];

function validatePublicReview(input: PublicReviewInput): PublicReviewInput {
  const cleaned = {
    ...input,
    userName: input.userName.trim(),
    cityAndRole: input.cityAndRole.trim(),
    headline: input.headline.trim(),
    reviewText: input.reviewText.trim(),
  };
  if (cleaned.userName.length < 2 || cleaned.userName.length > 80) {
    throw new Error('Enter your full name (maximum 80 characters).');
  }
  if (cleaned.cityAndRole.length < 2 || cleaned.cityAndRole.length > 100) {
    throw new Error('Enter your city and role (maximum 100 characters).');
  }
  if (!Number.isInteger(cleaned.rating) || cleaned.rating < 1 || cleaned.rating > 5) {
    throw new Error('Choose a star rating from 1 to 5.');
  }
  if (!(REVIEW_PROGRAM_TAGS as readonly string[]).includes(cleaned.programTag)) {
    throw new Error('Choose a valid program.');
  }
  if (!cleaned.headline || cleaned.headline.length > 90) {
    throw new Error('Add an outcome headline (maximum 90 characters).');
  }
  if (!cleaned.reviewText || cleaned.reviewText.length > 450) {
    throw new Error('Add review feedback (maximum 450 characters).');
  }
  if (
    [cleaned.userName, cleaned.cityAndRole, cleaned.headline, cleaned.reviewText]
      .some((value) => CONTACT_OR_SPAM_PATTERNS.some((pattern) => pattern.test(value)))
  ) {
    throw new Error('Please remove links, contact details, or inappropriate language before submitting.');
  }
  return cleaned;
}

function hasLocalSubmissionLock(): boolean {
  try {
    return window.localStorage.getItem(REVIEW_SUBMISSION_LOCK_KEY) === 'submitted';
  } catch {
    return false;
  }
}

function setLocalSubmissionLock(): void {
  try {
    window.localStorage.setItem(REVIEW_SUBMISSION_LOCK_KEY, 'submitted');
  } catch {
    // The database uniqueness constraints remain authoritative.
  }
}

function isDuplicateReviewError(error: { code?: string; message?: string }): boolean {
  return error.code === '23505' || /duplicate key|unique constraint/i.test(error.message || '');
}

export async function compressAvatarImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  return new Promise<string>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const TARGET_SIZE = 160;
        const canvas = document.createElement('canvas');
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable in this browser.'));
          return;
        }

        const srcSize = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - srcSize) / 2));
        const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - srcSize) / 2));

        ctx.fillStyle = '#0B0E17';
        ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
        ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, TARGET_SIZE, TARGET_SIZE);

        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        URL.revokeObjectURL(objectUrl);
        resolve(compressed);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err instanceof Error ? err : new Error('Failed to process image.'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };

    img.src = objectUrl;
  });
}

export function getInitialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const reviewsStore = {
  getAllReviews: () => fetchReviews(false),

  getVisibleReviews: () => fetchReviews(true),

  subscribeToChanges(onChange: () => void) {
    const supabase = getDynamicSupabaseClient();
    if (!supabase) return null;
    return supabase
      .channel(`reviews-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reviews' },
        onChange
      )
      .subscribe();
  },

  async submitPublicReview(input: PublicReviewInput): Promise<ReviewItem> {
    const review = validatePublicReview(input);
    if (hasLocalSubmissionLock()) throw new ReviewAlreadySubmittedError();

    const supabase = getSupabaseClient();
    const deviceHash = await getDeviceHash();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      throw new Error(`Could not verify the current session: ${sessionError.message}`);
    }

    const userId = sessionData.session?.user.id || null;
    const sessionId = userId ? `user_${userId}` : `device_${deviceHash}`;
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        user_name: review.userName,
        city_and_role: review.cityAndRole,
        rating: review.rating,
        headline: review.headline,
        review_text: review.reviewText,
        program_tag: review.programTag,
        avatar_data_url: review.avatarDataUrl || null,
        user_id: userId,
        session_id: sessionId,
        device_hash: deviceHash,
        is_visible: review.rating >= 4,
        is_verified: false,
        is_pinned: false,
      })
      .select(REVIEW_SELECT_COLUMNS)
      .single();

    if (error) {
      if (isDuplicateReviewError(error)) throw new ReviewAlreadySubmittedError();
      throw new Error(`Could not submit your review: ${error.message}`);
    }

    setLocalSubmissionLock();
    emitReviewsUpdated();
    return mapReviewRow(data as ReviewRow);
  },

  async saveReview(
    input: Omit<ReviewItem, 'id' | 'createdAt'> & {
      id?: string;
      createdAt?: string;
    }
  ): Promise<ReviewItem[]> {
    const supabase = getSupabaseClient();
    const values = {
      user_name: input.userName.trim(),
      city_and_role: input.cityAndRole.trim(),
      rating: input.rating,
      headline: input.headline.trim(),
      review_text: input.reviewText.trim(),
      program_tag: input.programTag,
      avatar_data_url: input.avatarDataUrl || null,
      is_verified: input.isVerified,
      is_pinned: input.isPinned,
      is_visible: input.isVisible,
    };

    const result = input.id
      ? await supabase
          .from('reviews')
          .update(values)
          .eq('id', input.id)
          .select(REVIEW_SELECT_COLUMNS)
          .maybeSingle()
      : await supabase
          .from('reviews')
          .insert(values)
          .select(REVIEW_SELECT_COLUMNS)
          .single();

    if (result.error) {
      throw new Error(`Could not save review: ${result.error.message}`);
    }
    if (!result.data) throw new Error('The review was not found or could not be updated.');
    emitReviewsUpdated();
    return fetchReviews(false);
  },

  async deleteReview(id: string): Promise<ReviewItem[]> {
    const { error } = await getSupabaseClient().from('reviews').delete().eq('id', id);
    if (error) throw new Error(`Could not delete review: ${error.message}`);
    emitReviewsUpdated();
    return fetchReviews(false);
  },

  async togglePinReview(id: string, currentlyPinned: boolean): Promise<ReviewItem[]> {
    const { error } = await getSupabaseClient()
      .from('reviews')
      .update({ is_pinned: !currentlyPinned })
      .eq('id', id);
    if (error) throw new Error(`Could not update pinned status: ${error.message}`);
    emitReviewsUpdated();
    return fetchReviews(false);
  },

  async toggleVisibilityReview(
    id: string,
    currentlyVisible: boolean
  ): Promise<ReviewItem[]> {
    const { error } = await getSupabaseClient()
      .from('reviews')
      .update({ is_visible: !currentlyVisible })
      .eq('id', id);
    if (error) throw new Error(`Could not update visibility: ${error.message}`);
    emitReviewsUpdated();
    return fetchReviews(false);
  },
};
