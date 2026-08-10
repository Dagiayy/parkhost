import 'package:flutter_test/flutter_test.dart';
import 'package:park_spot/features/bookings/data/booking_models.dart';

void main() {
  group('Booking Domain Model Unit Tests', () {
    test('should parse Booking from JSON correctly', () {
      final json = {
        'id': 'bk-901',
        'bookingNumber': 'BK-100901',
        'startTime': '2026-08-10T10:00:00.000Z',
        'endTime': '2026-08-10T12:00:00.000Z',
        'durationMinutes': 120,
        'subtotal': '90.00',
        'serviceFee': '5.00',
        'bookingFee': '5.00',
        'deposit': '0.00',
        'total': '100.00',
        'status': 'CONFIRMED',
        'gracePeriodMinutes': 30,
        'createdAt': '2026-08-10T09:30:00.000Z',
        'facility': {
          'id': 'fac-101',
          'name': 'Bole Airport Parking',
          'city': 'Addis Ababa',
        },
      };

      final booking = Booking.fromJson(json);

      expect(booking.id, equals('bk-901'));
      expect(booking.bookingNumber, equals('BK-100901'));
      expect(booking.status, equals(BookingStatus.confirmed));
      expect(booking.total, equals(100.0));
      expect(booking.durationMinutes, equals(120));
      expect(booking.facility?.name, equals('Bole Airport Parking'));
    });

    test('should parse wire booking statuses correctly', () {
      expect(bookingStatusFromWire('CONFIRMED'), equals(BookingStatus.confirmed));
      expect(bookingStatusFromWire('CHECKED_IN'), equals(BookingStatus.checkedIn));
      expect(bookingStatusFromWire('CANCELLED'), equals(BookingStatus.cancelled));
      expect(bookingStatusFromWire('UNKNOWN_WIRE'), equals(BookingStatus.pendingPayment));
    });
  });
}
