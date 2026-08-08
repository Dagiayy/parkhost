import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/location/location_service.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/booking/presentation/booking_screen.dart';
import 'package:park_spot/features/facilities/data/facilities_api.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/features/facilities/presentation/facility_photo_banner.dart';
import 'package:park_spot/features/navigation/presentation/in_app_navigation_screen.dart';
import 'package:park_spot/features/reviews/data/review_models.dart';
import 'package:park_spot/features/reviews/data/reviews_api.dart';
import 'package:park_spot/features/support/presentation/support_screen.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/shared/widgets/shimmer_skeleton.dart';
import 'package:park_spot/providers/saved_spots_provider.dart';

const _vehicleTypeLabels = {
  'MOTORCYCLE': 'Motorcycle',
  'SMALL_CAR': 'Small Car',
  'SEDAN': 'Sedan',
  'SUV': 'SUV',
  'MINIBUS': 'Minibus',
  'DELIVERY': 'Delivery Vehicle',
};

/// Real GET /facilities/:id + GET /facilities/:id/reviews - was rendering a hardcoded
/// "John Doe" 5.0 review, fake entrance instructions, and a fake USD cancellation-fee
/// figure over a mock ParkingSpot before.
class SpotDetailsSheet extends ConsumerStatefulWidget {
  final String facilityId;

  const SpotDetailsSheet({super.key, required this.facilityId});

  @override
  ConsumerState<SpotDetailsSheet> createState() => _SpotDetailsSheetState();
}

class _SpotDetailsSheetState extends ConsumerState<SpotDetailsSheet> {
  FacilityDetail? _facility;
  FacilityReviewsResult? _reviews;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        ref.read(facilitiesApiProvider).getById(widget.facilityId),
        ref.read(reviewsApiProvider).listForFacility(widget.facilityId),
      ]);
      if (!mounted) return;
      setState(() {
        _facility = results[0] as FacilityDetail;
        _reviews = results[1] as FacilityReviewsResult;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err is ApiException ? err.message : 'Failed to load facility details';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final size = MediaQuery.of(context).size;
    final isSaved = ref.watch(savedSpotsProvider).contains(widget.facilityId);

    return Container(
      height: size.height * 0.85,
      decoration: BoxDecoration(color: theme.scaffoldBackgroundColor, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
      child: _loading
          ? const SpotDetailsSkeleton()
          : _error != null
              ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(_error!, textAlign: TextAlign.center)))
              : _buildContent(context, theme, isSaved),
    );
  }

  Widget _buildContent(BuildContext context, ThemeData theme, bool isSaved) {
    final facility = _facility!;
    final reviews = _reviews!;

    return Stack(
      children: [
        SingleChildScrollView(
          padding: const EdgeInsets.only(bottom: 120),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                height: 220,
                child: Stack(
                  children: [
                    Positioned.fill(
                      child: Hero(
                        tag: 'facility-photo-${facility.id}',
                        child: FacilityPhotoBanner(facility: facility),
                      ),
                    ),
                    Positioned(
                      top: 16,
                      left: 16,
                      right: 16,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          _buildGlassButton(icon: LucideIcons.x, onTap: () => Navigator.pop(context)),
                          _buildGlassButton(
                            icon: LucideIcons.heart,
                            color: isSaved ? Colors.redAccent : Colors.white,
                            onTap: () => ref.read(savedSpotsProvider.notifier).toggleSpot(widget.facilityId),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                facility.name,
                                style: TextStyle(
                                  fontSize: 24,
                                  fontWeight: FontWeight.w800,
                                  height: 1.2,
                                  letterSpacing: -0.4,
                                  color: theme.brightness == Brightness.dark ? Colors.white : const Color(0xFF111111),
                                ),
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  const Icon(LucideIcons.star, size: 16, color: Colors.amber),
                                  const SizedBox(width: 4),
                                  Text(
                                    reviews.averageRating != null ? '${reviews.averageRating!.toStringAsFixed(1)} (${reviews.total})' : 'No reviews yet',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 14,
                                      color: theme.brightness == Brightness.dark ? Colors.white : const Color(0xFF111111),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Row(
                                children: [
                                  Icon(LucideIcons.mapPin, size: 16, color: theme.brightness == Brightness.dark ? AppTheme.accentDark : const Color(0xFF111111)),
                                  const SizedBox(width: 4),
                                  Expanded(
                                    child: Text(
                                      facility.landmarks ?? facility.address,
                                      style: TextStyle(
                                        color: theme.brightness == Brightness.dark ? const Color(0xFFD8D8D8) : const Color(0xFF111111),
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600,
                                      ),
                                      maxLines: 2,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 16),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          decoration: BoxDecoration(
                            color: theme.brightness == Brightness.dark ? const Color(0xFF26262B) : const Color(0xFF111111),
                            borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                          ),
                          child: Column(
                            children: [
                              Text(
                                '${facility.pricePerHour.toStringAsFixed(0)}',
                                style: TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                  color: theme.brightness == Brightness.dark ? AppTheme.accentDark : Colors.white,
                                ),
                              ),
                              Text(
                                'ETB/hour',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: theme.brightness == Brightness.dark ? AppTheme.accentDark : Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    Divider(color: theme.brightness == Brightness.dark ? AppTheme.borderDark : AppTheme.borderLight),
                    const SizedBox(height: 24),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: [
                        _buildStatColumn(context, 'Available', '${facility.reservableAvailable}', LucideIcons.checkCircle),
                        _buildStatColumn(context, 'Grace Period', '${facility.gracePeriodMinutes} min', LucideIcons.clock),
                        _buildStatColumn(context, 'Status', facility.operationalStatus, LucideIcons.building),
                      ],
                    ),
                    const SizedBox(height: 24),
                    Text(
                      'Reviews',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: theme.brightness == Brightness.dark ? Colors.white : const Color(0xFF111111),
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (reviews.reviews.isEmpty)
                      Text(
                        'No reviews yet.',
                        style: TextStyle(
                          color: theme.brightness == Brightness.dark ? const Color(0xFFD8D8D8) : const Color(0xFF111111),
                          fontWeight: FontWeight.w600,
                        ),
                      )
                    else
                      ...reviews.reviews.take(3).map((review) => Padding(
                            padding: const EdgeInsets.only(bottom: AppTheme.spaceMd),
                            child: PremiumCard(
                              outerRadius: AppTheme.radiusLg,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      ...List.generate(5, (i) => Icon(LucideIcons.star, size: 14, color: i < review.rating ? Colors.amber : Colors.grey.withOpacity(0.3))),
                                    ],
                                  ),
                                  if (review.comment != null) ...[
                                    const SizedBox(height: 8),
                                    Text(
                                      review.comment!,
                                      style: TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600,
                                        color: theme.brightness == Brightness.dark ? Colors.white : const Color(0xFF111111),
                                      ),
                                    ),
                                  ],
                                  if (review.reply != null) ...[
                                    const SizedBox(height: 8),
                                    Text(
                                      'Reply: ${review.reply}',
                                      style: TextStyle(
                                        fontSize: 13,
                                        fontStyle: FontStyle.italic,
                                        color: theme.brightness == Brightness.dark ? const Color(0xFFD8D8D8) : const Color(0xFF111111),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          )),
                    const SizedBox(height: 16),
                    Divider(color: theme.brightness == Brightness.dark ? AppTheme.borderDark : AppTheme.borderLight),
                    const SizedBox(height: 24),
                    Text(
                      'Amenities',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: theme.brightness == Brightness.dark ? Colors.white : const Color(0xFF111111),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Wrap(
                      spacing: 12,
                      runSpacing: 12,
                      children: [
                        if (facility.isCovered) _amenityChip(context, 'Covered', LucideIcons.home),
                        if (facility.hasSecurityGuard) _amenityChip(context, 'Security Guard', LucideIcons.shieldCheck),
                        if (facility.hasCctv) _amenityChip(context, 'CCTV', LucideIcons.camera),
                        if (facility.allowsOvernight) _amenityChip(context, 'Overnight Parking', LucideIcons.moon),
                        if (facility.isAccessible) _amenityChip(context, 'Accessible', LucideIcons.accessibility),
                      ],
                    ),
                    const SizedBox(height: 32),
                    Text(
                      'Entrance / Landmarks',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: theme.brightness == Brightness.dark ? Colors.white : const Color(0xFF111111),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      facility.landmarks ?? 'No landmark directions provided for this facility yet.',
                      style: TextStyle(
                        fontSize: 14,
                        color: theme.brightness == Brightness.dark ? const Color(0xFFD8D8D8) : const Color(0xFF111111),
                        fontWeight: FontWeight.w600,
                        height: 1.5,
                      ),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      'Accepted Vehicles',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: theme.brightness == Brightness.dark ? Colors.white : const Color(0xFF111111),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 16,
                      runSpacing: 8,
                      children: facility.acceptedVehicleTypes
                          .map((v) => Text(
                                '• ${_vehicleTypeLabels[v] ?? v}',
                                style: TextStyle(
                                  color: theme.brightness == Brightness.dark ? const Color(0xFFD8D8D8) : const Color(0xFF111111),
                                  fontWeight: FontWeight.w600,
                                ),
                              ))
                          .toList(),
                    ),
                    if (facility.cancellationPolicy != null) ...[
                      const SizedBox(height: 24),
                      Text('Cancellation Policy', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(color: Colors.orange.withOpacity(0.1), borderRadius: BorderRadius.circular(8), border: Border.all(color: Colors.orange.withOpacity(0.3))),
                        child: Row(
                          children: [
                            Icon(LucideIcons.alertTriangle, color: Colors.orange, size: 20),
                            const SizedBox(width: 12),
                            Expanded(child: Text(facility.cancellationPolicy!, style: TextStyle(color: Colors.orange, fontSize: 13))),
                          ],
                        ),
                      ),
                    ],
                    if (facility.rules != null) ...[
                      const SizedBox(height: 24),
                      Text('Parking Rules', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Text(facility.rules!, style: TextStyle(fontSize: 14, color: Colors.grey, height: 1.5)),
                    ],
                    const SizedBox(height: 32),
                    OutlinedButton.icon(
                      onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => SupportScreen(initialFacilityId: facility.id))),
                      icon: Icon(LucideIcons.helpCircle, size: 18),
                      label: Text('Contact Support'),
                      style: OutlinedButton.styleFrom(minimumSize: const Size(double.infinity, 50), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Positioned(
          bottom: 0,
          left: 0,
          right: 0,
          child: ClipRRect(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: theme.scaffoldBackgroundColor.withOpacity(0.8),
                  border: Border(top: BorderSide(color: theme.dividerColor.withOpacity(0.1))),
                ),
                child: SafeArea(
                  top: false,
                  child: Row(
                    children: [
                      Container(
                        decoration: BoxDecoration(
                          color: const Color(0xFF10B981).withOpacity(0.15),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: IconButton(
                          icon: const Icon(LucideIcons.navigation, color: Color(0xFF10B981)),
                          tooltip: 'Direct Me In-App',
                          onPressed: () async {
                            final origin = await LocationService.getCurrentLocation() ?? kDefaultMapCenter;
                            if (!context.mounted) return;
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => InAppNavigationScreen(
                                  spotName: facility.name,
                                  spotLocation: LatLng(facility.latitude, facility.longitude),
                                  originLocation: origin,
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: PrimaryButton(
                          text: facility.reservableAvailable > 0 ? 'Reserve Now' : 'Fully Booked',
                          trailingIcon: facility.reservableAvailable > 0 ? LucideIcons.arrowRight : null,
                          onPressed: facility.reservableAvailable > 0
                              ? () => Navigator.push(context, MaterialPageRoute(builder: (context) => BookingScreen(facility: facility)))
                              : null,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _amenityChip(BuildContext context, String label, IconData icon) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
        borderRadius: BorderRadius.circular(AppTheme.radiusMd),
        border: Border.all(color: isDark ? AppTheme.borderDark : AppTheme.borderLight, width: 0.8),
        boxShadow: AppTheme.softShadow(dark: isDark),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 18, color: isDark ? AppTheme.accentDark : AppTheme.accentLight),
          const SizedBox(width: 8),
          Text(
            label,
            style: TextStyle(
              fontWeight: FontWeight.w700,
              fontSize: 13,
              color: isDark ? Colors.white : const Color(0xFF111111),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGlassButton({required IconData icon, required VoidCallback onTap, Color color = Colors.white}) {
    return GestureDetector(
      onTap: onTap,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(20),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: Colors.black.withOpacity(0.2), shape: BoxShape.circle, border: Border.all(color: Colors.white.withOpacity(0.2))),
            child: Icon(icon, color: color, size: 20),
          ),
        ),
      ),
    );
  }

  Widget _buildStatColumn(BuildContext context, String label, String value, IconData icon) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF26262B) : const Color(0xFFF4F4F6),
            shape: BoxShape.circle,
          ),
          child: Icon(icon, size: 24, color: isDark ? AppTheme.accentDark : const Color(0xFF111111)),
        ),
        const SizedBox(height: 10),
        Text(
          value,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w800,
            color: isDark ? Colors.white : const Color(0xFF111111),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: isDark ? const Color(0xFFD8D8D8) : const Color(0xFF111111),
          ),
        ),
      ],
    );
  }
}
