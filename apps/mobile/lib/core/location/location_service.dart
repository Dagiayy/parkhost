import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

/// Wraps geolocator's permission dance behind a single call that degrades
/// gracefully - every caller falls back to kDefaultMapCenter (see
/// app_providers.dart) on denial/disabled service/timeout rather than blocking
/// the driver flow, consistent with this app's offline-first requirements.
class LocationService {
  static Future<LatLng?> getCurrentLocation() async {
    try {
      if (!await Geolocator.isLocationServiceEnabled()) return null;

      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        return null;
      }

      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 8)),
      );
      return LatLng(position.latitude, position.longitude);
    } catch (_) {
      return null;
    }
  }

  /// Live position updates for in-app navigation - only ever called after
  /// getCurrentLocation() has already confirmed permission, so this never itself
  /// triggers a permission prompt mid-navigation.
  static Stream<LatLng> watchLocation() {
    const settings = LocationSettings(accuracy: LocationAccuracy.high, distanceFilter: 5);
    return Geolocator.getPositionStream(locationSettings: settings)
        .map((position) => LatLng(position.latitude, position.longitude));
  }
}
