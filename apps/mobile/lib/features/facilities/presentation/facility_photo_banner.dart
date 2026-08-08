import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';

/// Shared between SpotDetailsSheet (full-width banner) and BookingScreen (small
/// thumbnail) so the same Hero tag ('facility-photo-<id>') animates a real photo -
/// FacilityDetail.entrancePhotos was fetched but never actually rendered anywhere
/// before this. Falls back to the tinted parking-icon placeholder when a facility has
/// no entrance photo uploaded yet, same as before this widget existed.
class FacilityPhotoBanner extends StatelessWidget {
  final FacilityDetail facility;
  final BorderRadius? borderRadius;

  const FacilityPhotoBanner({super.key, required this.facility, this.borderRadius});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final placeholder = Container(
      color: theme.primaryColor.withOpacity(0.1),
      alignment: Alignment.center,
      child: Icon(LucideIcons.parkingCircle, size: 40, color: theme.primaryColor),
    );

    final photoUrl = facility.entrancePhotos.isNotEmpty ? facility.entrancePhotos.first : null;

    final content = photoUrl == null
        ? placeholder
        : Image.network(
            photoUrl,
            fit: BoxFit.cover,
            loadingBuilder: (context, child, progress) => progress == null ? child : placeholder,
            errorBuilder: (context, error, stackTrace) => placeholder,
          );

    if (borderRadius == null) return content;
    return ClipRRect(borderRadius: borderRadius!, child: content);
  }
}
