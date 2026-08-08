import 'package:flutter/material.dart';
import 'package:park_spot/core/haptics/app_haptics.dart';
import 'package:park_spot/core/theme/app_theme.dart';

class IosNavItem {
  final IconData icon;
  final IconData? activeIcon;
  final String label;

  const IosNavItem({
    required this.icon,
    this.activeIcon,
    required this.label,
  });
}

class IosPillNavBar extends StatelessWidget {
  final int selectedIndex;
  final ValueChanged<int> onItemSelected;
  final List<IosNavItem> items;

  const IosPillNavBar({
    super.key,
    required this.selectedIndex,
    required this.onItemSelected,
    required this.items,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    // In Light mode, floating bar is dark matte black (as seen in photo inspiration) or soft white.
    // In Dark mode, floating bar is sleek graphite / charcoal container.
    final navBgColor = isDark 
        ? const Color(0xFF1E1E24) 
        : const Color(0xFF1B1B1E);
    
    final activeItemBg = isDark 
        ? const Color(0xFF2E2E36) 
        : const Color(0xFF2C2C32);

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.only(left: 28, right: 28, bottom: 12),
        child: Container(
          height: 64,
          decoration: BoxDecoration(
            color: navBgColor,
            borderRadius: BorderRadius.circular(36),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.25),
                blurRadius: 24,
                offset: const Offset(0, 10),
                spreadRadius: -4,
              ),
            ],
            border: Border.all(
              color: isDark ? const Color(0xFF32323A) : const Color(0xFF2C2C32),
              width: 1,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: List.generate(items.length, (index) {
              final item = items[index];
              final isSelected = selectedIndex == index;

              return GestureDetector(
                onTap: () {
                  if (!isSelected) AppHaptics.selection();
                  onItemSelected(index);
                },
                behavior: HitTestBehavior.opaque,
                child: AnimatedContainer(
                  duration: AppTheme.motionDuration,
                  curve: AppTheme.motionCurve,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  decoration: BoxDecoration(
                    color: isSelected ? activeItemBg : Colors.transparent,
                    borderRadius: BorderRadius.circular(24),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        isSelected ? (item.activeIcon ?? item.icon) : item.icon,
                        size: 20,
                        color: isSelected 
                            ? (isDark ? AppTheme.accentDark : Colors.white)
                            : Colors.white.withOpacity(0.5),
                      ),
                      if (isSelected) ...[
                        const SizedBox(width: 8),
                        Text(
                          item.label,
                          style: TextStyle(
                            color: isDark ? AppTheme.accentDark : Colors.white,
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.2,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            }),
          ),
        ),
      ),
    );
  }
}
