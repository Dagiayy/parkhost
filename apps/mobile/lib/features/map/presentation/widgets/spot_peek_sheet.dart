import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/location/location_service.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/features/navigation/presentation/in_app_navigation_screen.dart';
import 'package:park_spot/features/spot_details/presentation/spot_details_sheet.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/core/theme/app_theme.dart';

class SpotPeekSheet extends StatelessWidget {
  final FacilitySearchResult spot;
  final VoidCallback onClose;

  const SpotPeekSheet({super.key, required this.spot, required this.onClose});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return GestureDetector(
      onVerticalDragEnd: (details) {
        if (details.primaryVelocity! > 0) onClose();
      },
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
          borderRadius: BorderRadius.circular(28),
          boxShadow: AppTheme.softShadow(dark: isDark),
          border: Border.all(
            color: isDark ? AppTheme.borderDark : AppTheme.borderLight,
            width: 0.8,
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header Row: Title & Close Button
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 50,
                  height: 50,
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF26262B) : const Color(0xFFF4F4F6),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Center(
                    child: Icon(
                      LucideIcons.parkingCircle,
                      color: isDark ? AppTheme.accentDark : AppTheme.accentLight,
                      size: 26,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        spot.name,
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                          color: isDark ? Colors.white : const Color(0xFF111111),
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        spot.landmarks ?? spot.address,
                        style: TextStyle(
                          fontSize: 13,
                          color: isDark ? const Color(0xFFD8D8D8) : const Color(0xFF111111),
                          fontWeight: FontWeight.w600,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                GestureDetector(
                  onTap: onClose,
                  child: Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF26262B) : const Color(0xFFF4F4F6),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(LucideIcons.x, size: 16, color: Color(0xFF8A8A93)),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Metadata Chips Row (Price, Spots left, Distance)
            Row(
              children: [
                // Price Tag
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF26262B) : const Color(0xFF111111),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    '${spot.estimatedPricePerHour.toStringAsFixed(0)} ETB/hr',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                // Availability Pill
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: (spot.availableReservableSpaces > 0 ? Colors.green : Colors.orange).withOpacity(0.12),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    spot.availableReservableSpaces > 0 ? '${spot.availableReservableSpaces} spots left' : 'Fully booked',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: spot.availableReservableSpaces > 0 ? Colors.green : Colors.orange,
                    ),
                  ),
                ),
                if (spot.distanceKm != null) ...[
                  const Spacer(),
                  const Icon(LucideIcons.mapPin, size: 13, color: Color(0xFF8A8A93)),
                  const SizedBox(width: 3),
                  Text(
                    '${spot.distanceKm!.toStringAsFixed(1)} km',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF8A8A93)),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 16),

            // Bottom Action Pill Buttons (Book Spot & Direct Me)
            Row(
              children: [
                Expanded(
                  flex: 3,
                  child: SizedBox(
                    height: 46,
                    child: ElevatedButton(
                      onPressed: () {
                        showModalBottomSheet(
                          context: context,
                          isScrollControlled: true,
                          backgroundColor: Colors.transparent,
                          builder: (context) => SpotDetailsSheet(facilityId: spot.id),
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: isDark ? AppTheme.accentDark : const Color(0xFF111111),
                        foregroundColor: isDark ? Colors.black : Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                        elevation: 0,
                      ),
                      child: const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text('View & Book', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                          SizedBox(width: 6),
                          Icon(LucideIcons.arrowRight, size: 16),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  flex: 2,
                  child: SizedBox(
                    height: 46,
                    child: OutlinedButton.icon(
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
                      label: const Text('Direct', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                      style: OutlinedButton.styleFrom(
                        side: BorderSide(
                          color: isDark ? AppTheme.borderDark : AppTheme.borderLight,
                          width: 1,
                        ),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                        foregroundColor: Theme.of(context).textTheme.bodyLarge?.color,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
