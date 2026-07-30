import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';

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
