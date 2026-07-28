import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/constants/mock_data.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/features/booking/presentation/booking_screen.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/providers/saved_spots_provider.dart';

class SpotDetailsSheet extends ConsumerStatefulWidget {
  final ParkingSpot spot;

  const SpotDetailsSheet({super.key, required this.spot});

  @override
  ConsumerState<SpotDetailsSheet> createState() => _SpotDetailsSheetState();
}

class _SpotDetailsSheetState extends ConsumerState<SpotDetailsSheet> {
  int _currentImageIndex = 0;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final size = MediaQuery.of(context).size;
    final isSaved = ref.watch(savedSpotsProvider).contains(widget.spot.id);

    return Container(
      height: size.height * 0.85,
      decoration: BoxDecoration(
        color: theme.scaffoldBackgroundColor,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Stack(
        children: [
          SingleChildScrollView(
            padding: const EdgeInsets.only(bottom: 120), // Space for sticky footer
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Image Carousel with Hero
                SizedBox(
                  height: 280,
                  child: Stack(
                    children: [
                      Hero(
                        tag: 'spot_image_${widget.spot.id}',
                        child: PageView.builder(
                          itemCount: widget.spot.imageUrls.length,
                          onPageChanged: (index) {
                            setState(() {
                              _currentImageIndex = index;
                            });
                          },
                          itemBuilder: (context, index) {
                            return Image.network(
                              widget.spot.imageUrls[index],
                              fit: BoxFit.cover,
                              width: double.infinity,
                            );
                          },
                        ),
                      ),
                      // Carousel Indicator
                      Positioned(
                        bottom: 24,
                        left: 0,
                        right: 0,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: List.generate(
                            widget.spot.imageUrls.length,
                            (index) => AnimatedContainer(
                              duration: const Duration(milliseconds: 300),
                              margin: const EdgeInsets.symmetric(horizontal: 4),
                              width: _currentImageIndex == index ? 24 : 8,
                              height: 8,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(4),
                                color: _currentImageIndex == index
                                    ? Colors.white
                                    : Colors.white.withOpacity(0.5),
                              ),
                            ),
                          ),
                        ),
                      ),
                      // Close & Save Buttons (Glassmorphism)
                      Positioned(
                        top: 16,
                        left: 16,
                        right: 16,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            _buildGlassButton(
                              icon: LucideIcons.x,
                              onTap: () => Navigator.pop(context),
                            ),
                            _buildGlassButton(
                              icon: isSaved ? LucideIcons.heart : LucideIcons.heart,
                              color: isSaved ? Colors.redAccent : Colors.white,
                              onTap: () => ref.read(savedSpotsProvider.notifier).toggleSpot(widget.spot.id),
                            ),
                          ],
                        ),
                      )
                    ],
                  ),
                ),

                Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Title & Price
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  widget.spot.title,
                                  style: theme.textTheme.displayLarge?.copyWith(fontSize: 26, height: 1.2),
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    Icon(LucideIcons.star, size: 16, color: Colors.amber),
                                    const SizedBox(width: 4),
                                    Text(
                                      '${widget.spot.rating} (${widget.spot.reviewCount})',
                                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                                    ),
                                    const SizedBox(width: 12),
                                    Icon(LucideIcons.mapPin, size: 16, color: Theme.of(context).colorScheme.secondary),
                                    const SizedBox(width: 4),
                                    Expanded(
                                      child: Text(
                                        widget.spot.address,
                                        style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 14),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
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
                              color: Theme.of(context).primaryColor.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Column(
                              children: [
                                Text(
                                  '\$${widget.spot.pricePerHour.toStringAsFixed(0)}',
                                  style: TextStyle(
                                    fontSize: 24,
                                    fontWeight: FontWeight.bold,
                                    color: Theme.of(context).primaryColor,
                                  ),
                                ),
                                Text('per hour', style: TextStyle(fontSize: 12, color: Theme.of(context).primaryColor)),
                              ],
                            ),
                          ),
                        ],
                      ),
                      
                      const SizedBox(height: 24),
                      Divider(color: theme.dividerColor.withOpacity(0.1)),
                      const SizedBox(height: 24),

                      // Quick Stats
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                        children: [
                          _buildStatColumn('Distance', '${widget.spot.distance} mi', LucideIcons.navigation),
                          _buildStatColumn('Walking', '${widget.spot.walkingTimeMins} min', LucideIcons.footprints),
                          _buildStatColumn('Type', widget.spot.spotType, LucideIcons.car),
                        ],
                      ),

                      const SizedBox(height: 24),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Reviews', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                          TextButton(
                            onPressed: () {},
                            child: Text('See All'),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: theme.cardColor,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: theme.dividerColor.withOpacity(0.05)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                CircleAvatar(
                                  radius: 16,
                                  backgroundColor: Theme.of(context).primaryColor.withOpacity(0.1),
                                  child: Text('JD', style: TextStyle(color: Theme.of(context).primaryColor, fontSize: 12, fontWeight: FontWeight.bold)),
                                ),
                                const SizedBox(width: 12),
                                Text('John Doe', style: TextStyle(fontWeight: FontWeight.bold)),
                                const Spacer(),
                                Icon(LucideIcons.star, size: 14, color: Colors.amber),
                                Text(' 5.0', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Text('Great parking spot, very secure and easy to find! Will book again.', style: TextStyle(fontSize: 14)),
                          ],
                        ),
                      ),
                      
                      const SizedBox(height: 24),
                      Divider(color: theme.dividerColor.withOpacity(0.1)),
                      const SizedBox(height: 24),

                      // Amenities
                      Text(
                        'Amenities',
                        style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 16),
                      Wrap(
                        spacing: 12,
                        runSpacing: 12,
                        children: widget.spot.amenities.map((amenity) {
                          return Container(
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                            decoration: BoxDecoration(
                              color: theme.cardColor,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: theme.dividerColor.withOpacity(0.05)),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(_getIconForAmenity(amenity), size: 18, color: Theme.of(context).colorScheme.secondary),
                                const SizedBox(width: 8),
                                Text(amenity, style: TextStyle(fontWeight: FontWeight.w500)),
                              ],
                            ),
                          );
                        }).toList(),
                      ),
                      
                      const SizedBox(height: 32),
                      Text('Entrance Instructions', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Text('Drive through the main gate on 5th Avenue and take the ramp down to level B2. The spot is marked with a blue sign.', style: TextStyle(fontSize: 14, color: Colors.grey, height: 1.5)),
                      
                      const SizedBox(height: 24),
                      Text('Security Features', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Icon(LucideIcons.video, size: 16, color: Theme.of(context).primaryColor),
                          const SizedBox(width: 8),
                          const Text('24/7 CCTV Surveillance'),
                          const SizedBox(width: 16),
                          Icon(LucideIcons.shield, size: 16, color: Theme.of(context).primaryColor),
                          const SizedBox(width: 8),
                          const Text('Security Guard'),
                        ],
                      ),

                      const SizedBox(height: 24),
                      Text('Accepted Vehicles', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      const Row(
                        children: [
                          Icon(LucideIcons.car, size: 16, color: Colors.grey),
                          SizedBox(width: 8),
                          Text('Standard Car'),
                          SizedBox(width: 16),
                          Icon(LucideIcons.bike, size: 16, color: Colors.grey),
                          SizedBox(width: 8),
                          Text('Motorcycle'),
                        ],
                      ),
                      
                      const SizedBox(height: 24),
                      Text('Cancellation Policy', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.orange.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.orange.withOpacity(0.3)),
                        ),
                        child: const Row(
                          children: [
                            Icon(LucideIcons.alertTriangle, color: Colors.orange, size: 20),
                            SizedBox(width: 12),
                            Expanded(child: Text('Free cancellation up to 30 minutes before arrival. Late cancellations incur a \$2.50 fee.', style: TextStyle(color: Colors.orange, fontSize: 13))),
                          ],
                        ),
                      ),
                      
                      const SizedBox(height: 24),
                      Text('Parking Rules', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Text('• No tailgating\n• Do not block adjacent spaces\n• Maximum speed limit 5mph', style: TextStyle(fontSize: 14, color: Colors.grey, height: 1.5)),
                      
                      const SizedBox(height: 32),
                      OutlinedButton.icon(
                        onPressed: () {},
                        icon: Icon(LucideIcons.helpCircle, size: 18),
                        label: Text('Contact Support'),
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(double.infinity, 50),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Sticky Footer (Glassmorphism)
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
                    border: Border(
                      top: BorderSide(color: theme.dividerColor.withOpacity(0.1)),
                    ),
                  ),
                  child: SafeArea(
                    top: false,
                    child: PrimaryButton(
                      text: 'Reserve Now',
                      onPressed: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (context) => BookingScreen(spot: widget.spot),
                          ),
                        );
                      },
                    ),
                  ),
                ),
              ),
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
            decoration: BoxDecoration(
              color: Colors.black.withOpacity(0.2),
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white.withOpacity(0.2)),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
        ),
      ),
    );
  }

  Widget _buildStatColumn(String label, String value, IconData icon) {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: Theme.of(context).cardColor,
            shape: BoxShape.circle,
          ),
          child: Icon(icon, size: 24, color: Theme.of(context).primaryColor),
        ),
        const SizedBox(height: 12),
        Text(
          value,
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(fontSize: 12, color: Theme.of(context).textTheme.bodyMedium?.color),
        ),
      ],
    );
  }

  IconData _getIconForAmenity(String amenity) {
    switch (amenity.toLowerCase()) {
      case 'cctv': return LucideIcons.camera;
      case 'paved': return LucideIcons.map;
      case 'ev plug': return LucideIcons.zap;
      case 'covered': return LucideIcons.home;
      case 'security': return LucideIcons.shieldCheck;
      default: return LucideIcons.checkCircle;
    }
  }
}
