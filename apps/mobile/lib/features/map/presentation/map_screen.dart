import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/location/location_service.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/facilities/data/facilities_api.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/shared/widgets/price_marker.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/features/map/presentation/widgets/search_overlay.dart';
import 'package:park_spot/features/map/presentation/widgets/spot_peek_sheet.dart';
import 'package:park_spot/features/map/presentation/widgets/filter_bottom_sheet.dart';
import 'package:park_spot/shared/widgets/shimmer_skeleton.dart';
import 'package:park_spot/features/support/presentation/ai_parking_assistant_screen.dart';

/// Real GET /facilities/search - was 100% MockData.spots before (San Francisco
/// coordinates, fake ratings). No geolocation plugin exists, so search runs around
/// kDefaultMapCenter (Addis Ababa) rather than a device GPS fix.
class MapScreen extends ConsumerStatefulWidget {
  const MapScreen({super.key});

  @override
  ConsumerState<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends ConsumerState<MapScreen> {
  final MapController _mapController = MapController();
  bool _isListView = false;
  List<FacilitySearchResult> _results = [];
  bool _loading = true;
  String? _error;
  bool _locating = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _centerOnRealLocation(thenSearch: true));
  }

  /// Falls back to kDefaultMapCenter (already the provider's default) on denial,
  /// disabled service, or timeout - never blocks the search flow on a location fix.
  Future<void> _centerOnRealLocation({bool thenSearch = false}) async {
    setState(() => _locating = true);
    final location = await LocationService.getCurrentLocation();
    if (!mounted) return;
    setState(() => _locating = false);

    if (location != null) {
      ref.read(mapCenterProvider.notifier).state = location;
      _mapController.move(location, 15.0);
    } else if (mounted && thenSearch == false) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not get your location - check location permissions.')),
      );
    }

    if (thenSearch) await _search();
  }

  Future<void> _search() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final center = ref.read(mapCenterProvider);
    final query = ref.read(searchQueryProvider);
    final amenities = ref.read(activeAmenityFiltersProvider);
    try {
      final results = await ref.read(facilitiesApiProvider).search(SearchFacilitiesParams(
            lat: center.latitude,
            lng: center.longitude,
            radiusKm: 20,
            q: query.isNotEmpty ? query : null,
            maxPrice: ref.read(maxPriceFilterProvider),
            sort: ref.read(sortFilterProvider),
            isCovered: amenities.contains('isCovered') ? true : null,
            hasSecurityGuard: amenities.contains('hasSecurityGuard') ? true : null,
            hasCctv: amenities.contains('hasCctv') ? true : null,
            allowsOvernight: amenities.contains('allowsOvernight') ? true : null,
            isAccessible: amenities.contains('isAccessible') ? true : null,
          ));
      if (!mounted) return;
      setState(() {
        _results = results;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err is ApiException ? err.message : 'Failed to load parking spots';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    // Re-run search whenever filters/query change - ref.listen instead of ref.watch so
    // this doesn't refetch on every rebuild, only on an actual value change.
    ref.listen(searchQueryProvider, (_, __) => _search());
    ref.listen(maxPriceFilterProvider, (_, __) => _search());
    ref.listen(sortFilterProvider, (_, __) => _search());
    ref.listen(activeAmenityFiltersProvider, (_, __) => _search());

    final selectedSpot = ref.watch(selectedSpotProvider);
    final center = ref.watch(mapCenterProvider);

    return Scaffold(
      body: Stack(
        children: [
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: center,
              initialZoom: 13.0,
              onTap: (_, __) => ref.read(selectedSpotProvider.notifier).state = null,
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
                subdomains: const ['a', 'b', 'c', 'd'],
                userAgentPackageName: 'com.example.park_spot',
              ),
              MarkerLayer(
                markers: [
                  Marker(
                    point: center,
                    width: 40,
                    height: 40,
                    child: Container(
                      decoration: BoxDecoration(
                        color: Colors.blueAccent.withOpacity(0.2),
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.blueAccent, width: 2),
                      ),
                      child: const Center(child: Icon(LucideIcons.navigation, color: Colors.blueAccent, size: 24)),
                    ),
                  ),
                  ..._results.map((spot) {
                    final isSelected = selectedSpot?.id == spot.id;
                    final point = LatLng(spot.latitude, spot.longitude);
                    return Marker(
                      point: point,
                      width: isSelected ? 110 : 96,
                      height: isSelected ? 40 : 35,
                      alignment: Alignment.topCenter,
                      child: GestureDetector(
                        onTap: () {
                          ref.read(selectedSpotProvider.notifier).state = spot;
                          _mapController.move(point, 15.0);
                        },
                        child: PriceMarker(price: spot.estimatedPricePerHour, isSelected: isSelected, isAvailable: spot.availableReservableSpaces > 0),
                      ),
                    );
                  }),
                ],
              ),
            ],
          ),

          SafeArea(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Top Header Greeting (Phone 1 Inspo)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Hello, Driver',
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.5,
                              color: Color(0xFF111111),
                              shadows: [Shadow(color: Colors.white, blurRadius: 10)],
                            ),
                          ),
                          const SizedBox(height: 2),
                          const Text(
                            'Welcome to ParkSpot',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF111111),
                              shadows: [Shadow(color: Colors.white, blurRadius: 8)],
                            ),
                          ),
                        ],
                      ),
                      Row(
                        children: [
                          GestureDetector(
                            onTap: () => setState(() => _isListView = !_isListView),
                            child: Container(
                              width: 42,
                              height: 42,
                              decoration: BoxDecoration(
                                color: Theme.of(context).cardColor,
                                shape: BoxShape.circle,
                                boxShadow: AppTheme.softShadow(dark: Theme.of(context).brightness == Brightness.dark),
                                border: Border.all(
                                  color: Theme.of(context).brightness == Brightness.dark
                                      ? AppTheme.borderDark
                                      : AppTheme.borderLight,
                                  width: 0.8,
                                ),
                              ),
                              child: Icon(
                                _isListView ? LucideIcons.map : LucideIcons.list,
                                size: 20,
                                color: Theme.of(context).textTheme.bodyLarge?.color,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 6),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16),
                  child: SearchOverlay(),
                ),
                if (_loading)
                  const Padding(
                    padding: EdgeInsets.only(top: 8),
                    child: LinearProgressIndicator(minHeight: 2),
                  ),
                if (_error != null)
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.error.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                  ),
              ],
            ),
          ),

          Positioned(
            right: 20,
            bottom: (selectedSpot != null ? 300 : 92) + 60,
            child: FloatingActionButton(
              heroTag: 'ai_assistant_fab',
              backgroundColor: Theme.of(context).colorScheme.secondary,
              elevation: 0,
              shape: const CircleBorder(),
              onPressed: () => showModalBottomSheet(
                context: context,
                isScrollControlled: true,
                backgroundColor: Colors.transparent,
                builder: (_) => const AiParkingAssistantScreen(),
              ),
              child: const Icon(LucideIcons.sparkles, color: Colors.white, size: 20),
            ),
          ),

          Positioned(
            right: 20,
            bottom: selectedSpot != null ? 300 : 92,
            child: FloatingActionButton(
              heroTag: 'location_fab',
              backgroundColor: Theme.of(context).cardColor,
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
                side: BorderSide(
                  color: Theme.of(context).brightness == Brightness.dark ? AppTheme.borderDark : AppTheme.borderLight,
                  width: 0.8,
                ),
              ),
              onPressed: _locating
                  ? null
                  : () async {
                      await _centerOnRealLocation();
                      _search();
                    },
              child: _locating
                  ? SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Theme.of(context).textTheme.bodyLarge?.color),
                    )
                  : Icon(LucideIcons.crosshair, color: Theme.of(context).textTheme.bodyLarge?.color, size: 20),
            ),
          ),

          if (selectedSpot != null && !_isListView)
            Positioned(
              left: 0,
              right: 0,
              bottom: 80,
              child: SpotPeekSheet(spot: selectedSpot, onClose: () => ref.read(selectedSpotProvider.notifier).state = null),
            ),

          if (_isListView)
            Positioned.fill(
              top: 190,
              child: Container(
                color: Theme.of(context).scaffoldBackgroundColor,
                child: (_loading && _results.isEmpty)
                    ? const ShimmerListSkeleton(itemCount: 4)
                    : _results.isEmpty
                        ? Center(child: Text('No parking spots found nearby.', style: Theme.of(context).textTheme.bodyMedium))
                        : ListView.builder(
                        padding: const EdgeInsets.all(AppTheme.spaceMd),
                        itemCount: _results.length,
                        itemBuilder: (context, index) {
                          final spot = _results[index];
                          return Padding(
                            padding: const EdgeInsets.only(bottom: AppTheme.spaceMd),
                            child: PremiumCard(
                              innerPadding: EdgeInsets.zero,
                              child: Material(
                                color: Colors.transparent,
                                borderRadius: BorderRadius.circular(AppTheme.radiusXl - 6),
                                clipBehavior: Clip.antiAlias,
                                child: InkWell(
                                  onTap: () {
                                    ref.read(selectedSpotProvider.notifier).state = spot;
                                    setState(() => _isListView = false);
                                    _mapController.move(LatLng(spot.latitude, spot.longitude), 15.0);
                                  },
                                  child: Padding(
                                    padding: const EdgeInsets.all(AppTheme.spaceMd),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                          children: [
                                            Expanded(child: Text(spot.name, style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold))),
                                            Text('${spot.estimatedPricePerHour.toStringAsFixed(0)} ETB/hr', style: TextStyle(color: Theme.of(context).primaryColor, fontWeight: FontWeight.bold, fontSize: 16)),
                                          ],
                                        ),
                                        const SizedBox(height: AppTheme.spaceSm),
                                        Text(spot.landmarks ?? spot.address, style: TextStyle(color: Colors.grey)),
                                        const SizedBox(height: AppTheme.spaceSm),
                                        Text(
                                          spot.availableReservableSpaces > 0 ? '${spot.availableReservableSpaces} spots available' : 'Fully booked',
                                          style: TextStyle(color: spot.availableReservableSpaces > 0 ? Colors.green : Colors.orange, fontWeight: FontWeight.w600, fontSize: 13),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
              ),
            ),
        ],
      ),
    );
  }
}
