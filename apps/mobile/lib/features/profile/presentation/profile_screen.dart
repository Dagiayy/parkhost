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
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';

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
      appBar: AppBar(
        title: Text(
          AppLocalizations.of(context)!.profile,
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: -0.5),
        ),
        centerTitle: false,
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          // iOS Header Profile Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: isDarkMode ? AppTheme.cardDark : AppTheme.cardLight,
              borderRadius: BorderRadius.circular(24),
              boxShadow: AppTheme.softShadow(dark: isDarkMode),
              border: Border.all(
                color: isDarkMode ? AppTheme.borderDark : AppTheme.borderLight,
                width: 0.8,
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 60,
                  height: 60,
                  decoration: BoxDecoration(
                    color: isDarkMode ? const Color(0xFF26262B) : const Color(0xFF111111),
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Icon(
                      LucideIcons.user,
                      size: 28,
                      color: isDarkMode ? AppTheme.accentDark : Colors.white,
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user?.name ?? AppLocalizations.of(context)!.driver,
                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.4),
                      ),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              user?.phone ?? 'No phone on file',
                              style: const TextStyle(color: Color(0xFF8A8A93), fontSize: 13),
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
                GestureDetector(
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EditProfileScreen())),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: isDarkMode ? const Color(0xFF26262B) : const Color(0xFFF4F4F6),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(LucideIcons.pencil, size: 16, color: Color(0xFF8A8A93)),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // Account Settings Section
          _buildSettingsSection(context, AppLocalizations.of(context)!.accountSettings, [
            _buildSettingsTile(context, LucideIcons.car, AppLocalizations.of(context)!.myVehicles, onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const VehiclesScreen()));
            }),
            _buildSettingsTile(context, LucideIcons.shieldCheck, AppLocalizations.of(context)!.activeSessions, onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const ActiveSessionsScreen()));
            }),
          ]),
          const SizedBox(height: 20),

          // Preferences Section
          _buildSettingsSection(context, AppLocalizations.of(context)!.preferences, [
            _buildSettingsTile(context, LucideIcons.languages, AppLocalizations.of(context)!.language,
              trailing: DropdownButton<String>(
                value: ref.watch(localeProvider).languageCode,
                underline: const SizedBox(),
                items: [
                  const DropdownMenuItem(value: 'en', child: Text('English', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
                  DropdownMenuItem(value: 'am', child: Text('አማርኛ', style: GoogleFonts.notoSansEthiopic(fontSize: 14, fontWeight: FontWeight.w600))),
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
              trailing: Switch.adaptive(
                value: isDarkMode,
                activeColor: AppTheme.accentDark,
                onChanged: (val) => ref.read(themeProvider.notifier).toggleTheme(val),
              ),
            ),
          ]),
          const SizedBox(height: 28),

          // Logout Button
          Container(
            decoration: BoxDecoration(
              color: isDarkMode ? AppTheme.cardDark : AppTheme.cardLight,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: isDarkMode ? AppTheme.borderDark : AppTheme.borderLight,
                width: 0.8,
              ),
            ),
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              leading: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.red.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(LucideIcons.logOut, size: 18, color: Colors.redAccent),
              ),
              title: Text(
                AppLocalizations.of(context)!.logOut,
                style: const TextStyle(color: Colors.redAccent, fontWeight: FontWeight.w700, fontSize: 15),
              ),
              onTap: () => ref.read(authControllerProvider.notifier).logout(),
            ),
          ),
          const SizedBox(height: 32),
        ],
      ),
    );
  }

  Widget _buildSettingsSection(BuildContext context, String title, List<Widget> children) {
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
            border: Border.all(
              color: isDarkMode ? AppTheme.borderDark : AppTheme.borderLight,
              width: 0.8,
            ),
          ),
          child: Column(
            children: [
              for (int i = 0; i < children.length; i++) ...[
                if (i > 0)
                  Divider(
                    height: 1,
                    thickness: 0.8,
                    color: isDarkMode ? AppTheme.borderDark : AppTheme.borderLight,
                  ),
                children[i],
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSettingsTile(BuildContext context, IconData icon, String title, {String? subtitle, Widget? trailing, VoidCallback? onTap}) {
    final isDarkMode = Theme.of(context).brightness == Brightness.dark;
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: isDarkMode ? const Color(0xFF26262B) : const Color(0xFFF4F4F6),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Icon(icon, size: 18, color: Theme.of(context).textTheme.bodyLarge?.color),
      ),
      title: Text(
        title,
        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
      subtitle: subtitle != null ? Text(subtitle, style: const TextStyle(fontSize: 12, color: Color(0xFF8A8A93))) : null,
      trailing: trailing ?? (onTap != null ? const Icon(LucideIcons.chevronRight, size: 18, color: Color(0xFF8A8A93)) : null),
      onTap: onTap,
    );
  }
}
