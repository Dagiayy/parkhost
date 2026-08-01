import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';

class RouteStep {
  final String instruction;
  final double distanceMeters;
  final double durationSeconds;
  final String? type;
  final String? modifier;
  final String? name;

  RouteStep({
    required this.instruction,
    required this.distanceMeters,
    required this.durationSeconds,
    this.type,
    this.modifier,
    this.name,
  });

  factory RouteStep.fromJson(Map<String, dynamic> json) {
    final maneuver = json['maneuver'] ?? {};
    final type = maneuver['type'] as String?;
    const modifier = maneuver['modifier'] as String?;
    final name = json['name'] as String? ?? '';

    String instruction = 'Continue on route';
    if (type == 'depart') {
      instruction = name.isNotEmpty ? 'Head out on $name' : 'Start your journey';
    } else if (type == 'arrive') {
      instruction = 'Arrive at parking spot';
    } else if (type == 'turn') {
      final dir = modifier ?? 'ahead';
      instruction = name.isNotEmpty ? 'Turn $dir onto $name' : 'Turn $dir';
    } else if (type == 'new name' || type == 'continue') {
      instruction = name.isNotEmpty ? 'Continue onto $name' : 'Continue straight';
    } else if (type == 'roundabout' || type == 'rotary') {
      instruction = 'Take roundabout exit onto $name';
    } else if (name.isNotEmpty) {
      instruction = 'Proceed onto $name';
    }

    return RouteStep(
      instruction: instruction,
      distanceMeters: (json['distance'] as num?)?.toDouble() ?? 0.0,
      durationSeconds: (json['duration'] as num?)?.toDouble() ?? 0.0,
      type: type,
      modifier: modifier,
      name: name,
    );
  }
}

class NavigationRoute {
  final List<LatLng> polylinePoints;
  final double totalDistanceMeters;
  final double totalDurationSeconds;
  final List<RouteStep> steps;

  NavigationRoute({
    required this.polylinePoints,
    required this.totalDistanceMeters,
    required this.totalDurationSeconds,
    required this.steps,
  });
}

class NavigationService {
  static Future<NavigationRoute?> fetchRoute({
    required LatLng origin,
    required LatLng destination,
  }) async {
    try {
      final url = Uri.parse(
        'https://router.project-osrm.org/route/v1/driving/'
        '${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}'
        '?overview=full&geometries=geojson&steps=true',
      );

      final response = await http.get(url).timeout(const Duration(seconds: 8));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final routes = data['routes'] as List?;
        if (routes != null && routes.isNotEmpty) {
          final firstRoute = routes[0];
          final distance = (firstRoute['distance'] as num).toDouble();
          final duration = (firstRoute['duration'] as num).toDouble();

          final geometry = firstRoute['geometry'] as Map<String, dynamic>;
          final coords = geometry['coordinates'] as List;

          final polylinePoints = coords.map<LatLng>((c) {
            final lng = (c[0] as num).toDouble();
            final lat = (c[1] as num).toDouble();
            return LatLng(lat, lng);
          }).toList();

          final legs = firstRoute['legs'] as List?;
          final stepsList = <RouteStep>[];

          if (legs != null && legs.isNotEmpty) {
            final rawSteps = legs[0]['steps'] as List?;
            if (rawSteps != null) {
              for (final s in rawSteps) {
                stepsList.add(RouteStep.fromJson(s as Map<String, dynamic>));
              }
            }
          }

          return NavigationRoute(
            polylinePoints: polylinePoints,
            totalDistanceMeters: distance,
            totalDurationSeconds: duration,
            steps: stepsList,
          );
        }
      }
    } catch (_) {
      // Fallback straight-line polyline if offline / timeout
    }

    // Fallback straight line
    return NavigationRoute(
      polylinePoints: [origin, destination],
      totalDistanceMeters: 1000.0,
      totalDurationSeconds: 180.0,
      steps: [
        RouteStep(instruction: 'Head towards destination', distanceMeters: 500, durationSeconds: 90),
        RouteStep(instruction: 'Arrive at parking spot', distanceMeters: 0, durationSeconds: 0),
      ],
    );
  }
}
