import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/bookings/data/booking_models.dart';
import 'package:park_spot/features/reviews/data/reviews_api.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real POST /driver/bookings/:id/review (rating 1-5 + optional comment, one review
/// per completed booking) - was a snackbar-only form that never called the backend.
class ReviewScreen extends ConsumerStatefulWidget {
  final Booking booking;

  const ReviewScreen({super.key, required this.booking});

  @override
  ConsumerState<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends ConsumerState<ReviewScreen> {
  int _rating = 0;
  final _reviewController = TextEditingController();
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _reviewController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_rating == 0) return;
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      await ref.read(reviewsApiProvider).createReview(
            widget.booking.id,
            rating: _rating,
            comment: _reviewController.text.trim().isEmpty ? null : _reviewController.text.trim(),
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Review submitted! Thank you.')));
      Navigator.pop(context);
    } catch (err) {
      setState(() {
        _submitting = false;
        _error = err is ApiException ? err.message : 'Failed to submit review';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Rate Your Experience')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppTheme.spaceLg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            const Icon(LucideIcons.mapPin, size: 48, color: Colors.grey),
            const SizedBox(height: AppTheme.spaceMd),
            Text(widget.booking.facility?.name ?? '', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold), textAlign: TextAlign.center),
            const SizedBox(height: AppTheme.spaceSm),
            const Text('How was your parking experience?', style: TextStyle(fontSize: 16, color: Colors.grey)),
            const SizedBox(height: AppTheme.spaceXl),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(5, (index) {
                final filled = index < _rating;
                return AnimatedScale(
                  scale: filled ? 1.1 : 1.0,
                  duration: AppTheme.motionDuration,
                  curve: AppTheme.motionCurve,
                  child: IconButton(
                    iconSize: 48,
                    icon: Icon(
                      LucideIcons.star,
                      color: filled ? Colors.amber : Colors.grey.withOpacity(0.3),
                    ),
                    onPressed: () => setState(() => _rating = index + 1),
                  ),
                );
              }),
            ),
            const SizedBox(height: AppTheme.spaceXl),
            PremiumCard(
              child: TextField(
                controller: _reviewController,
                maxLines: 4,
                decoration: const InputDecoration(
                  hintText: 'Leave a written review (optional)...',
                  border: InputBorder.none,
                ),
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: AppTheme.spaceMd),
              Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
            ],
            const SizedBox(height: AppTheme.spaceXxl),
            PrimaryButton(
              text: 'Submit Review',
              isLoading: _submitting,
              trailingIcon: LucideIcons.check,
              onPressed: (_rating == 0 || _submitting) ? null : _submit,
            ),
          ],
        ),
      ),
    );
  }
}
