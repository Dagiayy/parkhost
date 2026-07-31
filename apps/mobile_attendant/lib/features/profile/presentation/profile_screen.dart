import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:park_spot_attendant/core/providers/locale_provider.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/theme/theme_provider.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/auth_controller.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/security/presentation/active_sessions_screen.dart';

/// Real identity (authState.user) instead of the old mock's fake ShiftState fields -
/// the account name/email/facility come from the actual logged-in session. Performance
/// badges (99.4% scan accuracy, 142 shifts, etc.) were pure fiction with no backend
/// counterpart - removed rather than faked. Device prefs (printer/haptics/beep/contrast)
/// are legitimate local-only settings with no backend equivalent expected - left as-is.
class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _hapticFeedback = true;
  bool _scanBeepSound = true;
  bool _highContrastOutdoor = true;

  void _logout() {
    ref.read(shiftControllerProvider.notifier).resetForLogout();
    ref.read(authControllerProvider.notifier).logout();
    Navigator.popUntil(context, (route) => route.isFirst);
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider).user;
    final facility = ref.watch(shiftControllerProvider).selectedFacility;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.profileTitle),
        actions: [IconButton(icon: Icon(LucideIcons.logOut, color: Theme.of(context).colorScheme.error), onPressed: _logout)],
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  children: [
                    Row(
                      children: [
                        CircleAvatar(radius: 36, backgroundColor: Theme.of(context).primaryColor.withOpacity(0.15), child: Icon(LucideIcons.userCheck, color: Theme.of(context).primaryColor, size: 36)),
                        SizedBox(width: 20),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(user?.name ?? '', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
                              SizedBox(height: 4),
                              Text(user?.email ?? '', style: Theme.of(context).textTheme.bodySmall),
                              SizedBox(height: 12),
                              StatusBadge(label: AppLocalizations.of(context)!.activeOnShift, color: AttendantTheme.success),
                            ],
                          ),
                        ),
                      ],
                    ),
                    if (facility != null) ...[
                      Divider(height: 32, color: Theme.of(context).dividerColor),
                      Row(
                        children: [
                          Icon(LucideIcons.building, size: 20, color: AttendantTheme.info),
                          SizedBox(width: 12),
                          Expanded(child: Text(facility.name, style: Theme.of(context).textTheme.titleMedium)),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.gateOperationalSettings, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 16),
            Card(
              margin: EdgeInsets.zero,
              clipBehavior: Clip.antiAlias,
              child: Column(
                children: [
                  SwitchListTile(
                    secondary: Icon(LucideIcons.languages, color: Theme.of(context).primaryColor),
                    title: Text(AppLocalizations.of(context)!.appLanguage, style: Theme.of(context).textTheme.titleSmall),
                    subtitle: Text(AppLocalizations.of(context)!.appLanguageSubtitle, style: Theme.of(context).textTheme.bodySmall),
                    value: ref.watch(localeProvider).languageCode == 'am',
                    activeColor: Theme.of(context).primaryColor,
                    onChanged: (_) => ref.read(localeProvider.notifier).toggleLocale(),
                  ),
                  Divider(height: 1, color: Theme.of(context).dividerColor),
                  SwitchListTile(
                    secondary: Icon(LucideIcons.moon, color: AttendantTheme.warning),
                    title: Text(AppLocalizations.of(context)!.darkThemeMode, style: Theme.of(context).textTheme.titleSmall),
                    subtitle: Text(AppLocalizations.of(context)!.darkThemeModeSubtitle, style: Theme.of(context).textTheme.bodySmall),
                    value: ref.watch(attendantThemeProvider) == ThemeMode.dark,
                    activeColor: AttendantTheme.warning,
                    onChanged: (val) => ref.read(attendantThemeProvider.notifier).toggleTheme(val),
                  ),
                  Divider(height: 1, color: Theme.of(context).dividerColor),
                  SwitchListTile(
                    secondary: Icon(LucideIcons.sun, color: AttendantTheme.warning),
                    title: Text(AppLocalizations.of(context)!.highContrastMode, style: Theme.of(context).textTheme.titleSmall),
                    subtitle: Text(AppLocalizations.of(context)!.highContrastModeSubtitle, style: Theme.of(context).textTheme.bodySmall),
                    value: _highContrastOutdoor,
                    activeColor: AttendantTheme.warning,
                    onChanged: (val) => setState(() => _highContrastOutdoor = val),
                  ),
                  Divider(height: 1, color: Theme.of(context).dividerColor),
                  SwitchListTile(
                    secondary: Icon(LucideIcons.vibrate, color: Theme.of(context).primaryColor),
                    title: Text(AppLocalizations.of(context)!.hapticFeedback, style: Theme.of(context).textTheme.titleSmall),
                    subtitle: Text(AppLocalizations.of(context)!.hapticFeedbackSubtitle, style: Theme.of(context).textTheme.bodySmall),
                    value: _hapticFeedback,
                    activeColor: Theme.of(context).primaryColor,
                    onChanged: (val) => setState(() => _hapticFeedback = val),
                  ),
                  Divider(height: 1, color: Theme.of(context).dividerColor),
                  SwitchListTile(
                    secondary: Icon(LucideIcons.volume2, color: AttendantTheme.success),
                    title: Text(AppLocalizations.of(context)!.audioScanBeep, style: Theme.of(context).textTheme.titleSmall),
                    subtitle: Text(AppLocalizations.of(context)!.audioScanBeepSubtitle, style: Theme.of(context).textTheme.bodySmall),
                    value: _scanBeepSound,
                    activeColor: AttendantTheme.success,
                    onChanged: (val) => setState(() => _scanBeepSound = val),
                  ),
                ],
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.accountSecurity, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 16),
            Card(
              margin: EdgeInsets.zero,
              clipBehavior: Clip.antiAlias,
              child: ListTile(
                leading: Icon(LucideIcons.shieldCheck, color: Theme.of(context).primaryColor),
                title: Text(AppLocalizations.of(context)!.activeSessions, style: Theme.of(context).textTheme.titleSmall),
                trailing: Icon(LucideIcons.chevronRight, size: 20),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const ActiveSessionsScreen())),
              ),
            ),
            SizedBox(height: 32),

            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(label: AppLocalizations.of(context)!.logout, backgroundColor: Theme.of(context).colorScheme.error, icon: LucideIcons.logOut, onPressed: _logout),
            ),
            SizedBox(height: 32),
            Center(child: Text(AppLocalizations.of(context)!.appVersion, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: AttendantTheme.textDim))),
            SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}
