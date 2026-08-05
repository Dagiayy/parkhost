import 'package:flutter/material.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Double-bezel card: a tinted outer shell with a hairline ring wraps an
/// inner core with its own background and soft ambient shadow — reads as
/// machined hardware (glass plate in an aluminum tray) instead of a flat
/// card sitting directly on the background.
class PremiumCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry? innerPadding;
  final Color? innerColor;
  final double outerRadius;

  const PremiumCard({
    super.key,
    required this.child,
    this.innerPadding,
    this.innerColor,
    this.outerRadius = AppTheme.radiusXl,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final innerRadius = outerRadius - 6;

    return Container(
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: isDark ? Colors.white.withOpacity(0.03) : Colors.black.withOpacity(0.02),
        borderRadius: BorderRadius.circular(outerRadius),
        border: Border.all(
          color: isDark ? Colors.white.withOpacity(0.06) : Colors.black.withOpacity(0.04),
        ),
      ),
      child: Container(
        padding: innerPadding ?? const EdgeInsets.all(AppTheme.spaceMd),
        decoration: BoxDecoration(
          color: innerColor ?? theme.cardColor,
          borderRadius: BorderRadius.circular(innerRadius),
          boxShadow: AppTheme.softShadow(dark: isDark),
          border: Border.all(
            color: isDark ? AppTheme.borderDark : AppTheme.borderLight,
            width: 0.8,
          ),
        ),
        child: child,
      ),
    );
  }
}
