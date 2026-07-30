import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/reviews/data/review_models.dart';

class ReviewsApi {
  ReviewsApi(this._client);
  final ApiClient _client;

  /// POST /driver/bookings/:id/review - booking must be COMPLETED and belong to the
  /// caller, one review per booking (reviews.service.ts::createReview).
  Future<Review> createReview(String bookingId, {required int rating, String? comment}) async {
    final res = await _client.post<Map<String, dynamic>>('/driver/bookings/$bookingId/review', body: {
      'rating': rating,
      if (comment != null && comment.isNotEmpty) 'comment': comment,
    });
    return Review.fromJson(res);
  }

  Future<FacilityReviewsResult> listForFacility(String facilityId) async {
    final res = await _client.get<Map<String, dynamic>>('/facilities/$facilityId/reviews?pageSize=50');
    return FacilityReviewsResult(
      reviews: (res['reviews'] as List<dynamic>).map((r) => Review.fromJson(r as Map<String, dynamic>)).toList(),
      averageRating: (res['averageRating'] as num?)?.toDouble(),
      total: res['total'] as int? ?? 0,
    );
  }
}

final reviewsApiProvider = Provider<ReviewsApi>((ref) => ReviewsApi(ref.read(apiClientProvider)));
