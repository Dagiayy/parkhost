import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/location/location_service.dart';
import 'package:park_spot/features/navigation/data/navigation_service.dart';

class InAppNavigationScreen extends StatefulWidget {
  final String spotName;
  final LatLng spotLocation;
  final LatLng originLocation;

  const InAppNavigationScreen({
    super.key,
    required this.spotName,
    required this.spotLocation,
    required this.originLocation,
  });

  @override
  State<InAppNavigationScreen> createState() => _InAppNavigationScreenState();
}

class _InAppNavigationScreenState extends State<InAppNavigationScreen> {
  final MapController _mapController = MapController();
  final Distance _distanceCalc = const Distance();
  NavigationRoute? _route;
  bool _loading = true;
  int _currentStepIndex = 0;
  late LatLng _currentPosition = widget.originLocation;
  StreamSubscription<LatLng>? _positionSub;

  @override
  void initState() {
    super.initState();
    _fetchRoute();
    _startLiveTracking();
  }

  @override
  void dispose() {
    _positionSub?.cancel();
    super.dispose();
  }

  /// Follows the driver's real device position for the duration of the trip - the
  /// route itself (polyline + steps) is computed once from the starting fix, but the
  /// blue position marker and map camera track live GPS updates, not a static point.
  void _startLiveTracking() {
    _positionSub = LocationService.watchLocation().listen((position) {
      if (!mounted) return;
      setState(() => _currentPosition = position);
      _mapController.move(position, _mapController.camera.zoom);
    });
  }

  Future<void> _fetchRoute() async {
    setState(() => _loading = true);
    final route = await NavigationService.fetchRoute(
      origin: widget.originLocation,
      destination: widget.spotLocation,
    );
    if (!mounted) return;
    setState(() {
      _route = route;
      _loading = false;
    });

    if (route != null && route.polylinePoints.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _mapController.move(widget.originLocation, 15.0);
      });
    }
  }

  double get _remainingDistanceMeters => _distanceCalc.as(LengthUnit.Meter, _currentPosition, widget.spotLocation);

  String _formatDistance(double meters) {
    if (meters >= 1000) {
      return '${(meters / 1000).toStringAsFixed(1)} km';
    }
    return '${meters.toStringAsFixed(0)} m';
  }

  String _formatDuration(double seconds) {
    final mins = (seconds / 60).ceil();
    if (mins >= 60) {
      final hrs = mins ~/ 60;
      final remMins = mins % 60;
      return '$hrs hr $remMins min';
    }
    return '$mins min';
  }

  @override
  Widget build(BuildContext context) {
    final currentStep = (_route != null && _route!.steps.isNotEmpty && _currentStepIndex < _route!.steps.length)
        ? _route!.steps[_currentStepIndex]
        : null;

    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          // FlutterMap Navigation Canvas
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: widget.originLocation,
              initialZoom: 15.0,
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
                subdomains: const ['a', 'b', 'c', 'd'],
                userAgentPackageName: 'com.example.park_spot',
              ),
              if (_route != null && _route!.polylinePoints.isNotEmpty)
                PolylineLayer(
                  polylines: [
                    Polyline(
                      points: _route!.polylinePoints,
                      strokeWidth: 6.0,
                      color: const Color(0xFF10B981),
                    ),
                  ],
                ),
              MarkerLayer(
                markers: [
                  // Live Driver Position Marker - follows real GPS updates, not a
                  // static snapshot of where the trip started.
                  Marker(
                    point: _currentPosition,
                    width: 48,
                    height: 48,
                    child: Container(
                      decoration: BoxDecoration(
                        color: Colors.blueAccent.withOpacity(0.25),
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.blueAccent, width: 3),
                      ),
                      child: const Center(
                        child: Icon(LucideIcons.navigation, color: Colors.blueAccent, size: 26),
                      ),
                    ),
                  ),
                  // Destination Spot Marker
                  Marker(
                    point: widget.spotLocation,
                    width: 54,
                    height: 54,
                    child: Container(
                      decoration: BoxDecoration(
                        color: const Color(0xFF10B981),
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 3),
                        boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 8)],
                      ),
                      child: const Center(
                        child: Icon(LucideIcons.parkingCircle, color: Colors.white, size: 30),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),

          // Top Header & Turn-By-Turn Direction Card
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                children: [
                  // Header Back Button & Spot Title
                  Row(
                    children: [
                      Container(
                        decoration: BoxDecoration(
                          color: const Color(0xFF0F172A).withOpacity(0.85),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: IconButton(
                          icon: const Icon(LucideIcons.arrowLeft, color: Colors.white),
                          onPressed: () => Navigator.pop(context),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0F172A).withOpacity(0.85),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Text(
                            widget.spotName,
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 15),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Turn-By-Turn Instruction Banner
                  if (_loading)
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0F172A),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: const Row(
                        children: [
                          SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF10B981))),
                          SizedBox(width: 12),
                          Text('Calculating best route via OpenStreetMap...', style: TextStyle(color: Colors.white, fontSize: 14)),
                        ],
                      ),
                    )
                  else if (currentStep != null)
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0F172A),
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.3), blurRadius: 20, offset: const Offset(0, 10))],
                        border: Border.all(color: const Color(0xFF10B981).withOpacity(0.3)),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 52,
                            height: 52,
                            decoration: BoxDecoration(
                              color: const Color(0xFF10B981).withOpacity(0.15),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Center(
                              child: Icon(LucideIcons.compass, color: Color(0xFF10B981), size: 28),
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  currentStep.instruction,
                                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16),
                                ),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    Text(
                                      _formatDistance(currentStep.distanceMeters),
                                      style: const TextStyle(color: Color(0xFF10B981), fontWeight: FontWeight.w700, fontSize: 13),
                                    ),
                                    const SizedBox(width: 12),
                                    Text(
                                      'Estimated: ${_formatDuration(_route?.totalDurationSeconds ?? 0)}',
                                      style: TextStyle(color: Colors.grey[400], fontSize: 13),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),

          // Bottom Action Bar & Navigation Control
          Positioned(
            left: 16,
            right: 16,
            bottom: 24,
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF0F172A),
                borderRadius: BorderRadius.circular(24),
                boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.4), blurRadius: 24, offset: const Offset(0, 12))],
                border: Border.all(color: Colors.white.withOpacity(0.1)),
              ),
              child: Row(
                children: [
                  IconButton(
                    icon: const Icon(LucideIcons.crosshair, color: Colors.white),
                    onPressed: () {
                      _mapController.move(_currentPosition, 16.0);
                    },
                    tooltip: 'Recenter',
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          _route != null ? _formatDistance(_remainingDistanceMeters) : 'Connecting...',
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 18),
                        ),
                        Text(
                          'Direct In-App Navigation',
                          style: TextStyle(color: Colors.grey[400], fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                  ElevatedButton.icon(
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('You have arrived at your reserved parking spot!'),
                          backgroundColor: Color(0xFF10B981),
                        ),
                      );
                      Navigator.pop(context);
                    },
                    icon: const Icon(LucideIcons.checkCircle2, size: 18),
                    label: const Text('Arrived'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF10B981),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
