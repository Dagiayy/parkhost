class Review {
  final String id;
  final String bookingId;
  final String facilityId;
  final int rating;
  final String? comment;
  final String? reply;
  final DateTime createdAt;

  Review({required this.id, required this.bookingId, required this.facilityId, required this.rating, this.comment, this.reply, required this.createdAt});

  factory Review.fromJson(Map<String, dynamic> json) => Review(
        id: json['id'] as String,
        bookingId: json['bookingId'] as String,
        facilityId: json['facilityId'] as String,
        rating: json['rating'] as int,
        comment: json['comment'] as String?,
        reply: json['reply'] as String?,
        createdAt: DateTime.parse(json['createdAt'] as String),
      );
}

class FacilityReviewsResult {
  final List<Review> reviews;
  final double? averageRating;
  final int total;

  FacilityReviewsResult({required this.reviews, this.averageRating, required this.total});
}
