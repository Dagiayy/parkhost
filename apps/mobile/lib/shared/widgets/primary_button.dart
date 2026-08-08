import 'package:flutter/material.dart';
import 'package:park_spot/shared/widgets/pressable.dart';

/// Renders its own Container instead of an ElevatedButton so Pressable can own the
/// press-scale + haptic without double-handling the tap (an ElevatedButton would fire
/// its own ripple/state change on top of Pressable's gesture layer). Colors still come
/// from the theme's elevatedButtonTheme so this stays visually identical to before.
class PrimaryButton extends StatelessWidget {
  final String text;
  final VoidCallback? onPressed;
  final bool isLoading;
  final Color? color;
  final IconData? trailingIcon;

  const PrimaryButton({
    super.key,
    required this.text,
    this.onPressed,
    this.isLoading = false,
    this.color,
    this.trailingIcon,
  });

  @override
  Widget build(BuildContext context) {
    final buttonStyle = Theme.of(context).elevatedButtonTheme.style;
    final backgroundColor = color ?? buttonStyle?.backgroundColor?.resolve({}) ?? Theme.of(context).primaryColor;
    final foregroundColor = buttonStyle?.foregroundColor?.resolve({}) ?? Colors.white;
    final disabled = isLoading || onPressed == null;

    return Pressable(
      onTap: disabled ? null : onPressed,
      child: SizedBox(
        width: double.infinity,
        height: 56,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: disabled ? backgroundColor.withOpacity(0.5) : backgroundColor,
            borderRadius: const BorderRadius.all(Radius.circular(28)),
          ),
          child: Center(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              switchInCurve: Curves.easeOut,
              switchOutCurve: Curves.easeIn,
              transitionBuilder: (child, animation) => FadeTransition(
                opacity: animation,
                child: ScaleTransition(scale: animation, child: child),
              ),
              child: isLoading
                  ? SizedBox(
                      key: const ValueKey('loading'),
                      height: 24,
                      width: 24,
                      child: CircularProgressIndicator(
                        color: foregroundColor,
                        strokeWidth: 2.5,
                      ),
                    )
                  : Row(
                      key: const ValueKey('label'),
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          text,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: foregroundColor,
                          ),
                        ),
                        if (trailingIcon != null) ...[
                          const SizedBox(width: 10),
                          Container(
                            width: 28,
                            height: 28,
                            decoration: BoxDecoration(
                              color: foregroundColor.withOpacity(0.15),
                              shape: BoxShape.circle,
                            ),
                            child: Icon(trailingIcon, size: 15, color: foregroundColor),
                          ),
                        ],
                      ],
                    ),
            ),
          ),
        ),
      ),
    );
  }
}
