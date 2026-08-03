import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/location/location_service.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/features/navigation/presentation/in_app_navigation_screen.dart';
import 'package:park_spot/features/spot_details/presentation/spot_details_sheet.dart';
import 'package:park_spot/providers/app_providers.dart';

/// Real FacilitySearchResult fields - no fake rating/reviewCount/imageUrls (search
/// results don't carry photos; those only exist on the full facility detail fetch).
class SpotPeekSheet extends StatelessWidget {
  final FacilitySearchResult spot;
  final VoidCallback onClose;

  const SpotPeekSheet({super.key, required this.spot, required this.onClose});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onVerticalDragEnd: (details) {
        if (details.primaryVelocity! > 0) onClose();
      },
      child: Container(
        margin: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Theme.of(context).cardColor,
          borderRadius: BorderRadius.circular(24),
          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.15), blurRadius: 30, offset: const Offset(0, 15))],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (context) => SpotDetailsSheet(facilityId: spot.id),
                );
              },
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Container(
                      width: 72,
                      height: 72,
                      decoration: BoxDecoration(
                        color: Theme.of(context).primaryColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Icon(LucideIcons.parkingCircle, color: Theme.of(context).primaryColor, size: 32),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(spot.name, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16), maxLines: 1, overflow: TextOverflow.ellipsis),
                              ),
                              GestureDetector(onTap: onClose, child: Icon(LucideIcons.x, size: 20, color: Colors.grey)),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            spot.landmarks ?? spot.address,
                            style: TextStyle(color: Theme.of(context).textTheme.bodyMedium?.color, fontSize: 13),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: (spot.availableReservableSpaces > 0 ? Colors.green : Colors.orange).withOpacity(0.15),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  spot.availableReservableSpaces > 0 ? '${spot.availableReservableSpaces} spots left' : 'Full',
                                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: spot.availableReservableSpaces > 0 ? Colors.green : Colors.orange),
                                ),
                              ),
                              if (spot.distanceKm != null) ...[
                                const SizedBox(width: 8),
                                Icon(LucideIcons.mapPin, size: 12, color: Theme.of(context).primaryColor),
                                const SizedBox(width: 2),
                                Text('${spot.distanceKm!.toStringAsFixed(1)} km', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500)),
                              ],
                              const Spacer(),
                              ElevatedButton.icon(
                                onPressed: () async {
                                  final origin = await LocationService.getCurrentLocation() ?? kDefaultMapCenter;
                                  if (!context.mounted) return;
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (context) => InAppNavigationScreen(
                                        spotName: spot.name,
                                        spotLocation: LatLng(spot.latitude, spot.longitude),
                                        originLocation: origin,
                                      ),
                                    ),
                                  );
                                },
                                icon: const Icon(LucideIcons.navigation, size: 14),
                                label: const Text('Direct Me', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: const Color(0xFF10B981),
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                  minimumSize: Size.zero,
                                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
