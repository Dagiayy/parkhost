import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/constants/mock_data.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/shared/widgets/price_marker.dart';
import 'package:park_spot/shared/widgets/filter_pill.dart';
import 'package:park_spot/features/map/presentation/widgets/search_overlay.dart';
import 'package:park_spot/features/map/presentation/widgets/spot_peek_sheet.dart';

class MapScreen extends ConsumerStatefulWidget {
  const MapScreen({super.key});

  @override
  ConsumerState<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends ConsumerState<MapScreen> {
  final MapController _mapController = MapController();
  final List<String> _filters = ['EV Charging', 'Covered', '< \$5/hr', 'Driveways'];

  @override
  Widget build(BuildContext context) {
    final selectedSpot = ref.watch(selectedSpotProvider);
    final activeFilters = ref.watch(activeFiltersProvider);
    final center = ref.watch(mapCenterProvider);

    return Scaffold(
      body: Stack(
        children: [
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: center,
              initialZoom: 15.0,
              onTap: (_, __) {
                ref.read(selectedSpotProvider.notifier).state = null;
              },
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
                subdomains: const ['a', 'b', 'c', 'd'],
                userAgentPackageName: 'com.example.park_spot',
              ),
              MarkerLayer(
                markers: [
                  // User Location Marker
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
                      child: const Center(
                        child: Icon(LucideIcons.navigation, color: Colors.blueAccent, size: 24),
                      ),
                    ),
                  ),
                  // Parking Spot Markers
                  ...MockData.spots.map((spot) {
                    final isSelected = selectedSpot?.id == spot.id;
                    return Marker(
                      point: spot.location,
                      width: isSelected ? 80 : 70,
                      height: isSelected ? 40 : 35,
                      alignment: Alignment.topCenter,
                      child: GestureDetector(
                        onTap: () {
                          ref.read(selectedSpotProvider.notifier).state = spot;
                          _mapController.move(spot.location, 16.0);
                        },
                        child: PriceMarker(price: spot.pricePerHour, isSelected: isSelected),
                      ),
                    );
                  }),
                ],
              ),
            ],
          ),
          
          // Top Overlays
          SafeArea(
            child: Column(
              children: [
                const SearchOverlay(),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(
                    children: _filters.map((filter) {
                      final isSelected = activeFilters.contains(filter);
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: FilterPill(
                          label: filter,
                          isSelected: isSelected,
                          onTap: () {
                            final filters = [...activeFilters];
                            if (isSelected) {
                              filters.remove(filter);
                            } else {
                              filters.add(filter);
                            }
                            ref.read(activeFiltersProvider.notifier).state = filters;
                          },
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
          ),

          // Current Location FAB
          Positioned(
            right: 16,
            bottom: selectedSpot != null ? 220 : 32, // Adjust based on bottom sheet
            child: FloatingActionButton(
              heroTag: 'location_fab',
              backgroundColor: Theme.of(context).cardColor,
              elevation: 4,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              onPressed: () {
                _mapController.move(MockData.userLocation, 15.0);
              },
              child: Icon(LucideIcons.crosshair, color: Theme.of(context).textTheme.bodyLarge?.color),
            ),
          ),

          // Bottom Sheet Peek
          if (selectedSpot != null)
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: SpotPeekSheet(
                spot: selectedSpot,
                onClose: () => ref.read(selectedSpotProvider.notifier).state = null,
              ),
            ),
        ],
      ),
    );
  }
}
