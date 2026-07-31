import { apiFetch } from './api';

export interface Review {
  id: string;
  bookingId: string;
  facilityId: string;
  driverId: string;
  rating: number;
  comment?: string | null;
  reply?: string | null;
  repliedAt?: string | null;
  repliedById?: string | null;
  createdAt: string;
  updatedAt: string;
  driver?: { id: string; name: string };
  booking?: { id: string; bookingNumber: string };
  repliedBy?: { id: string; name: string } | null;
}

export interface ListFacilityReviewsResult {
  reviews: Review[];
  total: number;
  page: number;
  pageSize: number;
  averageRating: number | null;
}

export function listFacilityReviews(facilityId: string, params: { page?: number; pageSize?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  const s = qs.toString();
  return apiFetch<ListFacilityReviewsResult>(`/facilities/${facilityId}/reviews${s ? `?${s}` : ''}`);
}

export function replyToReview(reviewId: string, reply: string) {
  return apiFetch<Review>(`/manager/reviews/${reviewId}/reply`, {
    method: 'POST',
    body: JSON.stringify({ reply }),
  });
}
