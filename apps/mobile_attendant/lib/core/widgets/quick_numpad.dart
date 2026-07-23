import 'package:flutter/material.dart';
import 'package:lucide_icons/lucide_icons.dart';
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

  Widget _buildKey(String text, {VoidCallback? onTap, IconData? icon, Color? color}) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.all(6.0),
        child: InkWell(
          onTap: onTap ?? () => onKeyPress(text),
          borderRadius: BorderRadius.circular(14),
          child: Container(
            height: 60,
            decoration: BoxDecoration(
              color: color ?? AttendantTheme.surfaceDark,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AttendantTheme.borderDark.withOpacity(0.5)),
            ),
            child: Center(
              child: icon != null
                  ? Icon(icon, color: AttendantTheme.textBright, size: 24)
                  : Text(
                      text,
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        color: AttendantTheme.textBright,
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
            _buildKey('1'),
            _buildKey('2'),
            _buildKey('3'),
          ],
        ),
        Row(
          children: [
            _buildKey('4'),
            _buildKey('5'),
            _buildKey('6'),
          ],
        ),
        Row(
          children: [
            _buildKey('7'),
            _buildKey('8'),
            _buildKey('9'),
          ],
        ),
        Row(
          children: [
            _buildKey('', icon: LucideIcons.delete, onTap: onDelete, color: AttendantTheme.surfaceCard),
            _buildKey('0'),
            if (onSubmit != null)
              _buildKey('', icon: LucideIcons.check, onTap: onSubmit, color: AttendantTheme.primary)
            else
              _buildKey('00'),
          ],
        ),
      ],
    );
  }
}
