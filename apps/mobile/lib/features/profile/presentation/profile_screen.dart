import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final user = ref.watch(authControllerProvider).user;

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 40,
                backgroundColor: theme.primaryColor.withOpacity(0.2),
                child: const Icon(LucideIcons.user, size: 40),
              ),
              const SizedBox(width: 16),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(user?.name ?? 'Driver', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 4),
                  Text(user?.email ?? '', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                ],
              )
            ],
          ),
          const SizedBox(height: 32),
          _buildSettingsSection('Account Settings', [
            _buildSettingsTile(context, LucideIcons.creditCard, 'Payment Methods'),
            _buildSettingsTile(context, LucideIcons.car, 'My Vehicles'),
            _buildSettingsTile(context, LucideIcons.history, 'Booking History'),
          ]),
          const SizedBox(height: 24),
          _buildSettingsSection('Preferences', [
            _buildSettingsTile(context, LucideIcons.bell, 'Notifications'),
            _buildSettingsTile(context, LucideIcons.moon, 'Dark Mode', trailing: Switch(value: true, onChanged: (_) {})),
          ]),
          const SizedBox(height: 24),
          TextButton(
            onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            child: const Text('Log Out', style: TextStyle(color: Colors.red, fontSize: 16)),
          )
        ],
      ),
    );
  }

  Widget _buildSettingsSection(String title, List<Widget> children) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        ...children,
      ],
    );
  }

  Widget _buildSettingsTile(BuildContext context, IconData icon, String title, {Widget? trailing}) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: Theme.of(context).cardColor,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, size: 20),
      ),
      title: Text(title),
      trailing: trailing ?? const Icon(LucideIcons.chevronRight, size: 20),
      onTap: trailing == null ? () {} : null,
    );
  }
}
