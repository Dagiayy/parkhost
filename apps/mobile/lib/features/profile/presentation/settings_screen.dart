import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/providers/locale_provider.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/notifications/presentation/notification_preferences_screen.dart';
import 'package:park_spot/features/profile/presentation/change_password_screen.dart';
import 'package:park_spot/features/profile/presentation/edit_profile_screen.dart';
import 'package:park_spot/features/profile/presentation/terms_privacy_screen.dart';
import 'package:park_spot/features/security/presentation/active_sessions_screen.dart';
import 'package:park_spot/features/support/presentation/support_screen.dart';
import 'package:park_spot/l10n/app_localizations.dart';

/// Groups the settings that used to live as direct tiles on ProfileScreen (Change
/// Password, Active Sessions, Language) into one dedicated screen, plus the new
/// Notification Preferences and Terms & Privacy destinations. Payment Methods, Privacy
/// Settings, and Delete Account are deliberately absent - none has a real backend
/// concept in this codebase (no saved payment method storage, no self-service account
/// deletion endpoint), and this app doesn't put fake controls in front of users.
class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final isDarkMode = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(title: Text(l10n.settings)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          _buildSection(context, l10n.accountAndProfile, [
            _buildTile(context, LucideIcons.userCircle, l10n.accountAndProfile,
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EditProfileScreen()))),
          ]),
          const SizedBox(height: 20),
          _buildSection(context, l10n.passwordAndSecurity, [
            _buildTile(context, LucideIcons.lock, l10n.changePassword,
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ChangePasswordScreen()))),
            _buildTile(context, LucideIcons.shieldCheck, l10n.activeSessions,
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ActiveSessionsScreen()))),
          ]),
          const SizedBox(height: 20),
          _buildSection(context, l10n.preferences, [
            _buildTile(context, LucideIcons.bell, l10n.notificationPreferences,
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationPreferencesScreen()))),
            _buildTile(context, LucideIcons.languages, l10n.language,
                trailing: DropdownButton<String>(
                  value: ref.watch(localeProvider).languageCode,
                  underline: const SizedBox(),
                  items: [
                    const DropdownMenuItem(value: 'en', child: Text('English', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
                    DropdownMenuItem(value: 'am', child: Text('አማርኛ', style: GoogleFonts.notoSansEthiopic(fontSize: 14, fontWeight: FontWeight.w600))),
                  ],
                  onChanged: (val) {
                    if (val != null) ref.read(localeProvider.notifier).setLocale(Locale(val));
                  },
                )),
          ]),
          const SizedBox(height: 20),
          _buildSection(context, l10n.helpAndSupport, [
            _buildTile(context, LucideIcons.lifeBuoy, l10n.helpAndSupport,
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SupportScreen()))),
            _buildTile(context, LucideIcons.fileText, l10n.termsAndPrivacy,
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const TermsPrivacyScreen()))),
          ]),
          const SizedBox(height: 28),
          Container(
            decoration: BoxDecoration(
              color: isDarkMode ? AppTheme.cardDark : AppTheme.cardLight,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: isDarkMode ? AppTheme.borderDark : AppTheme.borderLight, width: 0.8),
            ),
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              leading: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: Colors.red.withOpacity(0.12), borderRadius: BorderRadius.circular(12)),
                child: const Icon(LucideIcons.logOut, size: 18, color: Colors.redAccent),
              ),
              title: Text(l10n.logOut, style: const TextStyle(color: Colors.redAccent, fontWeight: FontWeight.w700, fontSize: 15)),
              onTap: () => ref.read(authControllerProvider.notifier).logout(),
            ),
          ),
          const SizedBox(height: 32),
        ],
      ),
    );
  }

  Widget _buildSection(BuildContext context, String title, List<Widget> children) {
    final isDarkMode = Theme.of(context).brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 8, bottom: 8),
          child: Text(
            title.toUpperCase(),
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF8A8A93), letterSpacing: 0.5),
          ),
        ),
        Container(
          decoration: BoxDecoration(
            color: isDarkMode ? AppTheme.cardDark : AppTheme.cardLight,
            borderRadius: BorderRadius.circular(20),
            boxShadow: AppTheme.softShadow(dark: isDarkMode),
            border: Border.all(color: isDarkMode ? AppTheme.borderDark : AppTheme.borderLight, width: 0.8),
          ),
          child: Column(
            children: [
              for (int i = 0; i < children.length; i++) ...[
                if (i > 0) Divider(height: 1, thickness: 0.8, color: isDarkMode ? AppTheme.borderDark : AppTheme.borderLight),
                children[i],
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildTile(BuildContext context, IconData icon, String title, {String? subtitle, Widget? trailing, VoidCallback? onTap}) {
    final isDarkMode = Theme.of(context).brightness == Brightness.dark;
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(color: isDarkMode ? const Color(0xFF26262B) : const Color(0xFFF4F4F6), borderRadius: BorderRadius.circular(12)),
        child: Icon(icon, size: 18, color: Theme.of(context).textTheme.bodyLarge?.color),
      ),
      title: Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
      subtitle: subtitle != null ? Text(subtitle, style: const TextStyle(fontSize: 12, color: Color(0xFF8A8A93))) : null,
      trailing: trailing ?? (onTap != null ? const Icon(LucideIcons.chevronRight, size: 18, color: Color(0xFF8A8A93)) : null),
      onTap: onTap,
    );
  }
}
