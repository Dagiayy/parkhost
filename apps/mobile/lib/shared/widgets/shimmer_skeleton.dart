import 'package:flutter/material.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Ultra-fast, performance-optimized shimmer box with RepaintBoundary
class ShimmerBox extends StatefulWidget {
  final double? width;
  final double? height;
  final double borderRadius;

  const ShimmerBox({
    super.key,
    this.width,
    this.height,
    this.borderRadius = 12,
  });

  @override
  State<ShimmerBox> createState() => _ShimmerBoxState();
}

class _ShimmerBoxState extends State<ShimmerBox> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..repeat();
    _animation = Tween<double>(begin: -1.5, end: 1.5).animate(
      CurvedAnimation(parent: _controller, curve: Curves.fastOutSlowIn),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final baseColor = isDark ? const Color(0xFF26262B) : const Color(0xFFEBEBEF);
    final highlightColor = isDark ? const Color(0xFF34343A) : const Color(0xFFF5F5F7);

    return RepaintBoundary(
      child: AnimatedBuilder(
        animation: _animation,
        builder: (context, child) {
          return Container(
            width: widget.width,
            height: widget.height,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(widget.borderRadius),
              gradient: LinearGradient(
                begin: Alignment(_animation.value - 0.8, 0),
                end: Alignment(_animation.value + 0.8, 0),
                colors: [
                  baseColor,
                  highlightColor,
                  baseColor,
                ],
                stops: const [0.0, 0.5, 1.0],
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Dynamic Skeleton 1: Saved Spots Card Skeleton (Matches SavedSpotsScreen layout)
class SavedSpotSkeleton extends StatelessWidget {
  const SavedSpotSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: isDark ? AppTheme.borderDark : AppTheme.borderLight,
          width: 0.8,
        ),
      ),
      child: const Row(
        children: [
          ShimmerBox(width: 76, height: 76, borderRadius: 18),
          SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    ShimmerBox(height: 18, width: 130, borderRadius: 8),
                    ShimmerBox(height: 20, width: 20, borderRadius: 10),
                  ],
                ),
                SizedBox(height: 6),
                ShimmerBox(height: 14, width: 170, borderRadius: 6),
                SizedBox(height: 12),
                Row(
                  children: [
                    ShimmerBox(height: 22, width: 70, borderRadius: 10),
                    SizedBox(width: 8),
                    ShimmerBox(height: 14, width: 80, borderRadius: 6),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Dynamic Skeleton 2: Booking Card Skeleton (Matches BookingHistoryScreen layout)
class BookingCardSkeleton extends StatelessWidget {
  const BookingCardSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: isDark ? AppTheme.borderDark : AppTheme.borderLight,
          width: 0.8,
        ),
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              ShimmerBox(height: 24, width: 100, borderRadius: 12),
              ShimmerBox(height: 18, width: 80, borderRadius: 8),
            ],
          ),
          SizedBox(height: 16),
          ShimmerBox(height: 20, width: 180, borderRadius: 8),
          SizedBox(height: 10),
          Row(
            children: [
              ShimmerBox(height: 16, width: 16, borderRadius: 8),
              SizedBox(width: 8),
              ShimmerBox(height: 14, width: 150, borderRadius: 6),
            ],
          ),
          SizedBox(height: 16),
          ShimmerBox(height: 1, width: double.infinity),
          SizedBox(height: 12),
          ShimmerBox(height: 38, width: double.infinity, borderRadius: 20),
        ],
      ),
    );
  }
}

/// Dynamic Skeleton 3: Spot Details Skeleton (Matches SpotDetailsSheet layout)
class SpotDetailsSkeleton extends StatelessWidget {
  const SpotDetailsSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Hero Banner Placeholder
          const ShimmerBox(height: 200, width: double.infinity, borderRadius: 24),
          const SizedBox(height: 20),
          // Title & Price Row
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ShimmerBox(height: 24, width: 180, borderRadius: 8),
                  SizedBox(height: 8),
                  ShimmerBox(height: 16, width: 120, borderRadius: 6),
                  SizedBox(height: 6),
                  ShimmerBox(height: 14, width: 220, borderRadius: 6),
                ],
              ),
              ShimmerBox(height: 50, width: 70, borderRadius: 16),
            ],
          ),
          const SizedBox(height: 24),
          // Stat Columns
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: List.generate(
              3,
              (index) => const ShimmerBox(height: 70, width: 90, borderRadius: 18),
            ),
          ),
          const SizedBox(height: 24),
          // Review Cards Section
          const ShimmerBox(height: 22, width: 100, borderRadius: 6),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: isDark ? AppTheme.borderDark : AppTheme.borderLight, width: 0.8),
            ),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ShimmerBox(height: 16, width: 90, borderRadius: 6),
                SizedBox(height: 8),
                ShimmerBox(height: 14, width: double.infinity, borderRadius: 6),
                SizedBox(height: 6),
                ShimmerBox(height: 14, width: 160, borderRadius: 6),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Dynamic List Skeleton Container
class ShimmerListSkeleton extends StatelessWidget {
  final int itemCount;

  const ShimmerListSkeleton({super.key, this.itemCount = 3});

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      physics: const NeverScrollableScrollPhysics(),
      shrinkWrap: true,
      padding: const EdgeInsets.all(20),
      itemCount: itemCount,
      separatorBuilder: (_, __) => const SizedBox(height: 14),
      itemBuilder: (_, __) => const SavedSpotSkeleton(),
    );
  }
}
