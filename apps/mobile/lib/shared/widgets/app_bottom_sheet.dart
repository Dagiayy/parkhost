import 'package:flutter/material.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Rounded, drag-handled bottom sheet - the "physical surface" the design direction
/// asks for in place of a centered AlertDialog. `showModalBottomSheet`'s own
/// [BottomSheetThemeData] (see AppTheme) already gives the rounded top + card color;
/// this just adds the drag handle, safe-area padding, and a consistent max width so
/// callers don't each re-implement that chrome.
Future<T?> showAppBottomSheet<T>(
  BuildContext context, {
  required WidgetBuilder builder,
  bool isScrollControlled = true,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: isScrollControlled,
    backgroundColor: Colors.transparent,
    builder: (context) {
      final theme = Theme.of(context);
      final isDark = theme.brightness == Brightness.dark;
      return SafeArea(
        top: false,
        child: Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
          child: Container(
            decoration: BoxDecoration(
              color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
              borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radiusXl)),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const SizedBox(height: 10),
                Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: (isDark ? Colors.white : Colors.black).withOpacity(0.15),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                const SizedBox(height: AppTheme.spaceSm),
                Padding(
                  padding: const EdgeInsets.all(AppTheme.spaceLg),
                  child: builder(context),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );
}

/// Common "confirm a consequential action" sheet - title, body copy, and a
/// destructive/cancel button pair. Used in place of AlertDialog for confirmations that
/// deserve more presence than a system dialog (removing a vehicle, signing out
/// everywhere).
Future<bool> showConfirmBottomSheet(
  BuildContext context, {
  required String title,
  required String body,
  required String confirmLabel,
  String? cancelLabel,
}) async {
  final theme = Theme.of(context);
  final result = await showAppBottomSheet<bool>(
    context,
    isScrollControlled: false,
    builder: (context) => Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: theme.textTheme.displayMedium?.copyWith(fontSize: 20)),
        const SizedBox(height: AppTheme.spaceSm),
        Text(body, style: TextStyle(color: theme.textTheme.bodyMedium?.color, height: 1.4)),
        const SizedBox(height: AppTheme.spaceLg),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: () => Navigator.pop(context, false),
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusPill)),
                ),
                child: Text(cancelLabel ?? 'Cancel'),
              ),
            ),
            const SizedBox(width: AppTheme.spaceSm),
            Expanded(
              child: ElevatedButton(
                onPressed: () => Navigator.pop(context, true),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.red,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusPill)),
                ),
                child: Text(confirmLabel),
              ),
            ),
          ],
        ),
      ],
    ),
  );
  return result ?? false;
}
