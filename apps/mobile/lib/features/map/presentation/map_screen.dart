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
import 'package:park_spot/features/map/presentation/widgets/filter_bottom_sheet.dart';

class MapScreen extends ConsumerStatefulWidget {
  const MapScreen({super.key});

  @override
  ConsumerState<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends ConsumerState<MapScreen> {
  final MapController _mapController = MapController();
  final List<String> _filters = ['EV Charging', 'Covered', '< \$5/hr', 'Driveways'];
  bool _isListView = false;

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
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
                  child: Row(
                    children: [
                      const Expanded(child: SearchOverlay()),
                      const SizedBox(width: 8),
                      Container(
                        decoration: BoxDecoration(
                          color: Theme.of(context).cardColor,
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 10, offset: const Offset(0, 4))
                          ]
                        ),
                        child: IconButton(
                          icon: Icon(_isListView ? LucideIcons.map : LucideIcons.list),
                          onPressed: () => setState(() => _isListView = !_isListView),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        decoration: BoxDecoration(
                          color: Theme.of(context).cardColor,
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 10, offset: const Offset(0, 4))
                          ]
                        ),
                        child: IconButton(
                          icon: const Icon(LucideIcons.slidersHorizontal),
                          onPressed: () {
                            showModalBottomSheet(
                              context: context,
                              isScrollControlled: true,
                              backgroundColor: Colors.transparent,
                              builder: (_) => const FilterBottomSheet(),
                            );
                          },
                        ),
                      )
                    ],
                  ),
                ),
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
          if (selectedSpot != null && !_isListView)
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: SpotPeekSheet(
                spot: selectedSpot,
                onClose: () => ref.read(selectedSpotProvider.notifier).state = null,
              ),
            ),
            
          // List View Overlay
          if (_isListView)
            Positioned.fill(
              top: 120, // below search bar
              child: Container(
                color: Theme.of(context).scaffoldBackgroundColor,
                child: ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: MockData.spots.length,
                  itemBuilder: (context, index) {
                    final spot = MockData.spots[index];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 16),
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        onTap: () {
                          ref.read(selectedSpotProvider.notifier).state = spot;
                          setState(() => _isListView = false);
                          _mapController.move(spot.location, 16.0);
                        },
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Container(
                              height: 120,
                              color: Colors.grey[300],
                              child: const Icon(LucideIcons.image, size: 40, color: Colors.grey),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Expanded(child: Text(spot.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold))),
                                      Text('\$${spot.pricePerHour.toStringAsFixed(2)}/hr', style: TextStyle(color: Theme.of(context).primaryColor, fontWeight: FontWeight.bold, fontSize: 16)),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  Text(spot.address, style: const TextStyle(color: Colors.grey)),
                                ],
                              ),
                            )
                          ],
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
