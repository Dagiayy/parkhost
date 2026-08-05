import 'package:flutter/material.dart';
import 'package:park_spot/core/theme/app_theme.dart';

class PriceMarker extends StatelessWidget {
  final double price;
  final bool isSelected;
  final bool isAvailable;

  const PriceMarker({
    super.key,
    required this.price,
    this.isSelected = false,
    this.isAvailable = true,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    Color backgroundColor;
    Color textColor;

    if (isSelected) {
      backgroundColor = isDark ? AppTheme.accentDark : const Color(0xFF111111);
      textColor = isDark ? Colors.black : Colors.white;
    } else if (isAvailable) {
      backgroundColor = isDark ? const Color(0xFF1F1F24) : Colors.white;
      textColor = isDark ? Colors.white : const Color(0xFF111111);
    } else {
      backgroundColor = isDark ? const Color(0xFF2C2C32) : const Color(0xFFE5E7EB);
      textColor = const Color(0xFF8A8A93);
    }

    return AnimatedContainer(
      duration: AppTheme.motionDuration,
      curve: AppTheme.motionCurve,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(16),
        boxShadow: AppTheme.softShadow(dark: isDark),
        border: Border.all(
          color: isSelected
              ? Colors.transparent
              : (isDark ? const Color(0xFF34343A) : const Color(0xFFD1D5DB)),
          width: isSelected ? 0 : 1,
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '${price.toStringAsFixed(0)} ETB/hr',
            maxLines: 1,
            softWrap: false,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: textColor,
              fontWeight: FontWeight.w700,
              fontSize: isSelected ? 14 : 12,
            ),
          ),
          if (!isAvailable && !isSelected)
            Container(
              margin: const EdgeInsets.only(top: 2),
              width: 12,
              height: 2,
              color: Colors.redAccent,
            )
        ],
      ),
    );
  }
}

class AvailableMarker extends StatelessWidget {
  const AvailableMarker({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.secondary,
        borderRadius: BorderRadius.circular(AppTheme.radiusSm),
        boxShadow: AppTheme.softShadow(dark: isDark),
      ),
      child: const Text(
        'Available',
        style: TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w600,
          fontSize: 13,
        ),
      ),
    );
  }
}
