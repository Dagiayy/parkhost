import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/vehicles/presentation/vehicles_screen.dart';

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
                  Text('+1 (555) 012-3456', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                ],
              ),
              const Spacer(),
              IconButton(
                icon: const Icon(LucideIcons.edit2, size: 20),
                onPressed: () {},
                tooltip: 'Edit Profile',
              )
            ],
          ),
          const SizedBox(height: 32),
          _buildSettingsSection('Account Settings', [
            _buildSettingsTile(context, LucideIcons.creditCard, 'Payment Methods'),
            _buildSettingsTile(context, LucideIcons.car, 'My Vehicles', onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const VehiclesScreen()));
            }),
            _buildSettingsTile(context, LucideIcons.phoneCall, 'Emergency Contact', subtitle: 'Not set'),
          ]),
          const SizedBox(height: 24),
          _buildSettingsSection('Preferences', [
            _buildSettingsTile(context, LucideIcons.languages, 'Language', trailing: const Text('English')),
            _buildSettingsTile(context, LucideIcons.bell, 'Notifications'),
            _buildSettingsTile(context, LucideIcons.moon, 'Dark Mode', trailing: Switch(value: true, onChanged: (_) {})),
          ]),
          const SizedBox(height: 24),
          _buildSettingsSection('Legal', [
            _buildSettingsTile(context, LucideIcons.fileText, 'Terms of Service'),
            _buildSettingsTile(context, LucideIcons.shield, 'Privacy Policy'),
          ]),
          const SizedBox(height: 24),
          TextButton(
            onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            style: TextButton.styleFrom(alignment: Alignment.centerLeft, padding: const EdgeInsets.symmetric(vertical: 16)),
            child: const Row(
              children: [
                Icon(LucideIcons.logOut, color: Colors.grey, size: 20),
                SizedBox(width: 16),
                Text('Log Out', style: TextStyle(color: Colors.grey, fontSize: 16)),
              ],
            ),
          ),
          TextButton(
            onPressed: () {},
            style: TextButton.styleFrom(alignment: Alignment.centerLeft, padding: const EdgeInsets.symmetric(vertical: 16)),
            child: const Row(
              children: [
                Icon(LucideIcons.trash2, color: Colors.red, size: 20),
                SizedBox(width: 16),
                Text('Delete Account', style: TextStyle(color: Colors.red, fontSize: 16)),
              ],
            ),
          )
        ],
      ),
    );
  }

  Widget _buildSettingsSection(String title, List<Widget> children) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.grey)),
        const SizedBox(height: 8),
        ...children,
      ],
    );
  }

  Widget _buildSettingsTile(BuildContext context, IconData icon, String title, {String? subtitle, Widget? trailing, VoidCallback? onTap}) {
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
      subtitle: subtitle != null ? Text(subtitle, style: const TextStyle(fontSize: 12)) : null,
      trailing: trailing ?? const Icon(LucideIcons.chevronRight, size: 20),
      onTap: onTap ?? (trailing == null ? () {} : null),
    );
  }
}
