import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/theme/theme_provider.dart';
import 'package:park_spot_attendant/core/providers/locale_provider.dart';
import 'package:park_spot_attendant/core/widgets/offline_banner.dart';
import 'package:park_spot_attendant/core/widgets/ios_pill_nav_bar.dart';
import 'package:park_spot_attendant/features/alerts/presentation/alerts_screen.dart';
import 'package:park_spot_attendant/features/auth/application/auth_controller.dart';
import 'package:park_spot_attendant/features/auth/application/auth_state.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/auth/presentation/login_screen.dart';
import 'package:park_spot_attendant/features/auth/presentation/login_shift_screen.dart';
import 'package:park_spot_attendant/features/entry/presentation/entry_screen.dart';
import 'package:park_spot_attendant/features/exit/presentation/exit_screen.dart';
import 'package:park_spot_attendant/features/facility_status/presentation/facility_status_screen.dart';
import 'package:park_spot_attendant/features/incidents/presentation/incidents_screen.dart';
import 'package:park_spot_attendant/features/offline/presentation/offline_sync_screen.dart';
import 'package:park_spot_attendant/features/payments/presentation/payments_screen.dart';
import 'package:park_spot_attendant/features/profile/presentation/profile_screen.dart';
import 'package:park_spot_attendant/features/reports/presentation/reports_screen.dart';
import 'package:park_spot_attendant/features/walk_in/presentation/walk_in_screen.dart';

void main() {
  runApp(
    const ProviderScope(
      child: ParkSpotAttendantApp(),
    ),
  );
}

class IosScrollBehavior extends ScrollBehavior {
  @override
  ScrollPhysics getScrollPhysics(BuildContext context) {
    return const BouncingScrollPhysics();
  }
}

class ParkSpotAttendantApp extends ConsumerWidget {
  const ParkSpotAttendantApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(attendantThemeProvider);
    final locale = ref.watch(localeProvider);

    return MaterialApp(
      title: 'ParkSpot Attendant',
      debugShowCheckedModeBanner: false,
      scrollBehavior: IosScrollBehavior(),
      theme: AttendantTheme.lightTheme(locale.languageCode),
      darkTheme: AttendantTheme.darkTheme(locale.languageCode),
      themeMode: themeMode,
      locale: locale,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      home: const AttendantAuthGate(),
    );
  }
}

class AttendantAuthGate extends ConsumerWidget {
  const AttendantAuthGate({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authControllerProvider);

    switch (authState.status) {
      case AuthStatus.loading:
        return const Scaffold(body: Center(child: CircularProgressIndicator()));
      case AuthStatus.unauthenticated:
        return const LoginScreen();
      case AuthStatus.authenticated:
        return const ShiftGate();
    }
  }
}

/// Sits behind real authentication: the shift PIN here is a shift-start
/// confirmation (which physical gate/terminal this is), not a second login.
class ShiftGate extends ConsumerWidget {
  const ShiftGate({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final shiftState = ref.watch(shiftControllerProvider);

    // A facility must be selected before landing on the Verify/Entry/Exit/Walk-in tabs -
    // every session endpoint requires a facilityId (see ShiftState's doc comment), and
    // those screens silently no-op without one. LoginShiftScreen already renders the
    // facility picker once the PIN is verified (its own selectedFacilityId == null
    // branch) - this previously never ran because ShiftGate swapped to the main nav the
    // instant isPinVerified flipped true, regardless of whether a facility had been
    // chosen yet. A company with more than one facility (the seed data has three) hit
    // this every time: "Verify" and "Confirm Entry" appeared to do nothing because
    // facilityId was null the whole time.
    if (!shiftState.isPinVerified || shiftState.selectedFacilityId == null) {
      return const LoginShiftScreen();
    }

    return const AttendantMainNavigationScreen();
  }
}

class AttendantMainNavigationScreen extends StatefulWidget {
  const AttendantMainNavigationScreen({super.key});

  @override
  State<AttendantMainNavigationScreen> createState() => _AttendantMainNavigationScreenState();
}

class _AttendantMainNavigationScreenState extends State<AttendantMainNavigationScreen> {
  int _currentIndex = 0;

  // Verification (Module B) and Entry (Module C) merged into one screen - both were
  // "open a session for an arriving vehicle," just via different identifiers (code/QR/phone
  // vs. plate), split across two tabs for no functional reason.
  final List<Widget> _screens = [
    EntryScreen(),         // Modules B & C
    ExitScreen(),          // Module D
    WalkInScreen(),        // Module E & H
    AttendantToolsMenu(),  // Modules A, F, G, I, K
  ];

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final labels = [
      l10n.entry,
      l10n.exit,
      l10n.walkIn,
      l10n.tools,
    ];

    return Scaffold(
      extendBody: true,
      body: Column(
        children: [
          const SafeArea(bottom: false, child: OfflineBanner()),
          Expanded(child: _screens[_currentIndex]),
        ],
      ),
      bottomNavigationBar: AttendantIosPillNavBar(
        currentIndex: _currentIndex,
        onTap: (index) => setState(() => _currentIndex = index),
        labels: labels,
      ),
    );
  }
}

/// Tools Menu Hub for Attendants to access Shift Portal, Payments, Incidents, Capacity & Reports
class AttendantToolsMenu extends ConsumerWidget {
  const AttendantToolsMenu({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.attendantTools),
      ),
      body: ListView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        children: [
          Text(AppLocalizations.of(context)!.shiftAndOperations, style: Theme.of(context).textTheme.labelLarge),
          SizedBox(height: 16),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.shiftPortal,
            subtitle: AppLocalizations.of(context)!.shiftPortalSubtitle,
            icon: LucideIcons.userCheck,
            destination: const LoginShiftScreen(),
          ),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.realTimeCapacity,
            subtitle: AppLocalizations.of(context)!.realTimeCapacitySubtitle,
            icon: LucideIcons.gauge,
            destination: const FacilityStatusScreen(),
          ),
          SizedBox(height: 32),
          Text(AppLocalizations.of(context)!.reportsAndLogs, style: Theme.of(context).textTheme.labelLarge),
          SizedBox(height: 16),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.paymentLogger,
            subtitle: AppLocalizations.of(context)!.paymentLoggerSubtitle,
            icon: LucideIcons.banknote,
            destination: const PaymentsScreen(),
          ),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.incidentReporting,
            subtitle: AppLocalizations.of(context)!.incidentReportingSubtitle,
            icon: LucideIcons.alertTriangle,
            destination: const IncidentsScreen(),
          ),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.gateAlerts,
            subtitle: AppLocalizations.of(context)!.gateAlertsSubtitle,
            icon: LucideIcons.bell,
            destination: const AlertsScreen(),
          ),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.offlineSyncTitle,
            subtitle: AppLocalizations.of(context)!.offlineSyncSubtitle,
            icon: LucideIcons.refreshCw,
            destination: const OfflineSyncScreen(),
          ),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.shiftReports,
            subtitle: AppLocalizations.of(context)!.shiftReportsSubtitle,
            icon: LucideIcons.fileText,
            destination: const ReportsScreen(),
          ),
          SizedBox(height: 32),
          Text(AppLocalizations.of(context)!.settings, style: Theme.of(context).textTheme.labelLarge),
          SizedBox(height: 16),
          _buildToolCard(
            context,
            title: AppLocalizations.of(context)!.profileAndSettings,
            subtitle: AppLocalizations.of(context)!.profileAndSettingsSubtitle,
            icon: LucideIcons.settings,
            destination: const ProfileScreen(),
          ),
          SizedBox(height: 40),
        ],
      ),
    );
  }

  Widget _buildToolCard(
    BuildContext context, {
    required String title,
    required String subtitle,
    required IconData icon,
    required Widget destination,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Card(
        margin: EdgeInsets.zero,
        child: InkWell(
          borderRadius: Theme.of(context).cardTheme.shape != null
              ? (Theme.of(context).cardTheme.shape as RoundedRectangleBorder).borderRadius as BorderRadius
              : BorderRadius.circular(20),
          onTap: () {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => destination),
            );
          },
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Row(
              children: [
                CircleAvatar(
                  backgroundColor: Theme.of(context).primaryColor.withOpacity(0.1),
                  child: Icon(icon, color: Theme.of(context).primaryColor, size: 22),
                ),
                SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: Theme.of(context).textTheme.titleMedium),
                      SizedBox(height: 4),
                      Text(subtitle, style: Theme.of(context).textTheme.bodyMedium),
                    ],
                  ),
                ),
                Icon(LucideIcons.chevronRight, size: 20, color: Theme.of(context).textTheme.bodyMedium!.color!),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
