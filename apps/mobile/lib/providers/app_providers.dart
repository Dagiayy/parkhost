import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/features/bookings/data/bookings_api.dart';
import 'package:park_spot/features/bookings/data/booking_models.dart';

/// Addis Ababa city center (Meskel Square area) - the pilot city per CLAUDE.md §1, not
/// San Francisco. There's no geolocation plugin in this app yet, so this fixed center is
/// the real starting point rather than a device GPS fix.
const kDefaultMapCenter = LatLng(9.0192, 38.7525);

final selectedSpotProvider = StateProvider<FacilitySearchResult?>((ref) => null);
final mapCenterProvider = StateProvider<LatLng>((ref) => kDefaultMapCenter);
final searchQueryProvider = StateProvider<String>((ref) => '');

/// Real amenity keys matching SearchFacilitiesParams (isCovered/hasSecurityGuard/hasCctv/
/// allowsOvernight/isAccessible) - replaces the old fake 'EV Charging'/'Driveways' pills
/// that never mapped to any real filter.
final activeAmenityFiltersProvider = StateProvider<Set<String>>((ref) => {});
final maxPriceFilterProvider = StateProvider<double?>((ref) => null);
final sortFilterProvider = StateProvider<String?>((ref) => null);

final selectedDateProvider = StateProvider<DateTime>((ref) => DateTime.now());
final selectedDurationHoursProvider = StateProvider<int>((ref) => 2);

enum BookingType { onRoute, early, veryEarly }

final selectedBookingTypeProvider = StateProvider<BookingType>((ref) => BookingType.onRoute);

/// Reactive provider for user's bookings list.
final userBookingsProvider = FutureProvider<List<Booking>>((ref) async {
  final api = ref.watch(bookingsApiProvider);
  final list = await api.list();
  list.sort((a, b) => b.startTime.compareTo(a.startTime));
  return list;
});

/// Reactive provider deriving current active or upcoming reservation.
final activeBookingProvider = Provider<Booking?>((ref) {
  final bookingsAsync = ref.watch(userBookingsProvider);
  return bookingsAsync.maybeWhen(
    data: (bookings) {
      final activeList = bookings.where((b) =>
        b.status == BookingStatus.confirmed ||
        b.status == BookingStatus.checkedIn ||
        b.status == BookingStatus.pendingPayment
      ).toList();
      return activeList.isNotEmpty ? activeList.first : null;
    },
    orElse: () => null,
  );
});
