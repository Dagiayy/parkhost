import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';

class QuickNumpad extends StatelessWidget {
  final Function(String) onKeyPress;
  final VoidCallback onDelete;
  final VoidCallback? onSubmit;

  const QuickNumpad({
    super.key,
    required this.onKeyPress,
    required this.onDelete,
    this.onSubmit,
  });

  Widget _buildKey(BuildContext context, String text, {VoidCallback? onTap, IconData? icon, Color? color}) {
    return Expanded(
      child: Padding(
        padding: EdgeInsets.all(6.0),
        child: InkWell(
          onTap: onTap ?? () => onKeyPress(text),
          borderRadius: BorderRadius.circular(14),
          child: Container(
            height: 60,
            decoration: BoxDecoration(
              color: color ?? Theme.of(context).cardColor,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: Theme.of(context).dividerColor.withOpacity(0.5)),
            ),
            child: Center(
              child: icon != null
                  ? Icon(icon, color: Theme.of(context).textTheme.bodyLarge!.color!, size: 24)
                  : Text(
                      text,
                      style: TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        color: Theme.of(context).textTheme.bodyLarge!.color!,
                      ),
                    ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          children: [
            _buildKey(context, '1'),
            _buildKey(context, '2'),
            _buildKey(context, '3'),
          ],
        ),
        Row(
          children: [
            _buildKey(context, '4'),
            _buildKey(context, '5'),
            _buildKey(context, '6'),
          ],
        ),
        Row(
          children: [
            _buildKey(context, '7'),
            _buildKey(context, '8'),
            _buildKey(context, '9'),
          ],
        ),
        Row(
          children: [
            _buildKey(context, '', icon: LucideIcons.delete, onTap: onDelete, color: Theme.of(context).cardColor),
            _buildKey(context, '0'),
            if (onSubmit != null)
              _buildKey(context, '', icon: LucideIcons.check, onTap: onSubmit, color: AttendantTheme.primary)
            else
              _buildKey(context, '00'),
          ],
        ),
      ],
    );
  }
}
