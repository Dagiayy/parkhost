
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/constants/mock_data.dart';

final selectedSpotProvider = StateProvider<ParkingSpot?>((ref) => null);
final mapCenterProvider = StateProvider((ref) => MockData.userLocation);
final activeFiltersProvider = StateProvider<List<String>>((ref) => []);
final selectedDateProvider = StateProvider<DateTime>((ref) => DateTime.now());
final selectedDurationHoursProvider = StateProvider<int>((ref) => 2);

enum BookingType { onRoute, early, veryEarly }
final selectedBookingTypeProvider = StateProvider<BookingType>((ref) => BookingType.onRoute);
