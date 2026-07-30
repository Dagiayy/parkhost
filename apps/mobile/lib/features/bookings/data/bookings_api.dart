import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/bookings/data/booking_models.dart';

class BookingsApi {
  BookingsApi(this._client);
  final ApiClient _client;

  Future<Booking> create({
    required String facilityId,
    required String vehicleId,
    required DateTime startTime,
    required DateTime endTime,
    String bookingType = 'INSTANT',
  }) async {
    final res = await _client.post<Map<String, dynamic>>('/driver/bookings', body: {
      'facilityId': facilityId,
      'vehicleId': vehicleId,
      'startTime': startTime.toUtc().toIso8601String(),
      'endTime': endTime.toUtc().toIso8601String(),
      'bookingType': bookingType,
    });
    return Booking.fromJson(res['booking'] as Map<String, dynamic>);
  }

  Future<List<Booking>> list({BookingStatus? status}) async {
    final qs = status != null ? '?status=${_statusWire(status)}' : '';
    final res = await _client.get<Map<String, dynamic>>('/driver/bookings$qs');
    return (res['bookings'] as List<dynamic>).map((b) => Booking.fromJson(b as Map<String, dynamic>)).toList();
  }

  String _statusWire(BookingStatus status) => switch (status) {
        BookingStatus.pendingPayment => 'PENDING_PAYMENT',
        BookingStatus.confirmed => 'CONFIRMED',
        BookingStatus.checkedIn => 'CHECKED_IN',
        BookingStatus.completed => 'COMPLETED',
        BookingStatus.cancelled => 'CANCELLED',
        BookingStatus.expired => 'EXPIRED',
        BookingStatus.noShow => 'NO_SHOW',
        BookingStatus.disputed => 'DISPUTED',
        BookingStatus.refunded => 'REFUNDED',
      };

  Future<Booking> getById(String id) async {
    final res = await _client.get<Map<String, dynamic>>('/driver/bookings/$id');
    return Booking.fromJson(res['booking'] as Map<String, dynamic>);
  }

  Future<Booking> cancel(String id, {String? reason}) async {
    final res = await _client.post<Map<String, dynamic>>('/driver/bookings/$id/cancel', body: {
      if (reason != null) 'cancellationReason': reason,
    });
    return Booking.fromJson(res['booking'] as Map<String, dynamic>);
  }

  /// POST /bookings/:id/confirm-mock - the real, only payment-completion path in this
  /// codebase today (no external mobile-money/bank gateway is integrated; this schema-
  /// validated endpoint does the actual PENDING_PAYMENT -> CONFIRMED transition, audit
  /// logs it, and generates the real qrCode/numericCode). CASH is rejected server-side
  /// for driver-initiated confirmation (no attendant present to have collected it).
  Future<Booking> confirmPayment(String id, String paymentMethod) async {
    final res = await _client.post<Map<String, dynamic>>('/bookings/$id/confirm-mock', body: {'paymentMethod': paymentMethod});
    return Booking.fromJson(res['booking'] as Map<String, dynamic>);
  }
}

final bookingsApiProvider = Provider<BookingsApi>((ref) => BookingsApi(ref.read(apiClientProvider)));
