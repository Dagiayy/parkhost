import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:park_spot/core/providers/locale_provider.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/notifications/presentation/notifications_screen.dart';
import 'package:park_spot/features/profile/presentation/edit_profile_screen.dart';
import 'package:park_spot/features/vehicles/presentation/vehicles_screen.dart';
import 'package:park_spot/features/security/presentation/active_sessions_screen.dart';
import 'package:park_spot/core/theme/theme_provider.dart';

/// Real user.phone/phoneVerified from AuthUser (AuthController's live state) - was a
/// hardcoded '+1 (555) 012-3456' with a dead pencil icon. Payment Methods and Emergency
/// Contact tiles removed: neither has a real backend concept in this codebase (no saved
/// card/mobile-money storage, no emergency-contact field on User) - showing them would
/// be a fake control, not a real one gated on backend readiness. "Delete Account"
/// removed for the same reason - there is no self-service account-deletion endpoint.
class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final user = ref.watch(authControllerProvider).user;
    final isDarkMode = ref.watch(themeProvider) == ThemeMode.dark;

    return Scaffold(
      appBar: AppBar(title: Text(AppLocalizations.of(context)!.profile)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 40,
                backgroundColor: theme.primaryColor.withOpacity(0.2),
                child: Icon(LucideIcons.user, size: 40),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(user?.name ?? AppLocalizations.of(context)!.driver, style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            user?.phone ?? 'No phone on file',
                            style: TextStyle(color: theme.textTheme.bodyMedium?.color),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (user?.phone != null) ...[
                          const SizedBox(width: 6),
                          Icon(
                            user!.phoneVerified ? LucideIcons.shieldCheck : LucideIcons.shieldAlert,
                            size: 14,
                            color: user.phoneVerified ? Colors.green : Colors.orange,
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
              IconButton(
                icon: Icon(LucideIcons.edit2, size: 20),
                onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EditProfileScreen())),
                tooltip: AppLocalizations.of(context)!.editProfile,
              )
            ],
          ),
          const SizedBox(height: 32),
          _buildSettingsSection(AppLocalizations.of(context)!.accountSettings, [
            _buildSettingsTile(context, LucideIcons.car, AppLocalizations.of(context)!.myVehicles, onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const VehiclesScreen()));
            }),
            _buildSettingsTile(context, LucideIcons.shieldCheck, AppLocalizations.of(context)!.activeSessions, onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const ActiveSessionsScreen()));
            }),
          ]),
          const SizedBox(height: 24),
          _buildSettingsSection(AppLocalizations.of(context)!.preferences, [
            _buildSettingsTile(context, LucideIcons.languages, AppLocalizations.of(context)!.language,
              trailing: DropdownButton<String>(
                value: ref.watch(localeProvider).languageCode,
                underline: const SizedBox(),
                items: [
                  const DropdownMenuItem(value: 'en', child: Text('English')),
                  DropdownMenuItem(value: 'am', child: Text('አማርኛ', style: GoogleFonts.notoSansEthiopic())),
                ],
                onChanged: (val) {
                  if (val != null) {
                    ref.read(localeProvider.notifier).setLocale(Locale(val));
                  }
                },
              )),
            _buildSettingsTile(context, LucideIcons.bell, AppLocalizations.of(context)!.notifications, onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const NotificationsScreen()));
            }),
            _buildSettingsTile(
              context,
              LucideIcons.moon,
              AppLocalizations.of(context)!.darkMode,
              trailing: Switch(
                value: isDarkMode,
                onChanged: (val) => ref.read(themeProvider.notifier).toggleTheme(val),
              ),
            ),
          ]),
          const SizedBox(height: 24),
          TextButton(
            onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            style: TextButton.styleFrom(alignment: Alignment.centerLeft, padding: const EdgeInsets.symmetric(vertical: 16)),
            child: Row(
              children: [
                const Icon(LucideIcons.logOut, color: Colors.grey, size: 20),
                const SizedBox(width: 16),
                Text(AppLocalizations.of(context)!.logOut, style: const TextStyle(color: Colors.grey, fontSize: 16)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSettingsSection(String title, List<Widget> children) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.grey)),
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
      subtitle: subtitle != null ? Text(subtitle, style: TextStyle(fontSize: 12)) : null,
      trailing: trailing ?? (onTap != null ? Icon(LucideIcons.chevronRight, size: 20) : null),
      onTap: onTap,
    );
  }
}
