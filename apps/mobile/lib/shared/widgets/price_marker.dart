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
    final theme = Theme.of(context);
    
    Color backgroundColor;
    if (isSelected) {
      backgroundColor = Theme.of(context).primaryColor;
    } else if (isAvailable) {
      backgroundColor = theme.cardColor;
    } else {
      backgroundColor = theme.disabledColor.withOpacity(0.5);
    }

    final textColor = isSelected 
        ? Colors.white 
        : (theme.brightness == Brightness.dark ? Colors.white : Colors.black87);

    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      curve: Curves.easeInOut,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.15),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
        border: isSelected 
            ? null 
            : Border.all(color: theme.dividerColor.withOpacity(0.1)),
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
              fontSize: isSelected ? 15 : 13,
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
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.secondary,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Theme.of(context).colorScheme.secondary.withOpacity(0.3),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Text(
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
