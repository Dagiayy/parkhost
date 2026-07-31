import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/theme/theme_provider.dart';
import 'package:park_spot_attendant/core/providers/locale_provider.dart';
import 'package:park_spot_attendant/core/widgets/offline_banner.dart';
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
import 'package:park_spot_attendant/features/verification/presentation/verification_screen.dart';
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

    if (!shiftState.isPinVerified) {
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

  final List<Widget> _screens = [
    VerificationScreen(), // Module B
    EntryScreen(),        // Module C
    ExitScreen(),         // Module D
    WalkInScreen(),       // Module E & H
    AttendantToolsMenu(), // Modules A, F, G, I, K
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          const SafeArea(bottom: false, child: OfflineBanner()),
          Expanded(child: _screens[_currentIndex]),
        ],
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: Theme.of(context).scaffoldBackgroundColor,
          boxShadow: [
            BoxShadow(
              color: Theme.of(context).brightness == Brightness.light
                  ? Colors.black.withOpacity(0.04)
                  : Colors.black.withOpacity(0.3),
              blurRadius: 24,
              offset: const Offset(0, -8),
            ),
          ],
          border: Border(top: BorderSide(color: Theme.of(context).dividerColor, width: 0.8)),
        ),
        child: NavigationBar(
          selectedIndex: _currentIndex,
          onDestinationSelected: (index) => setState(() => _currentIndex = index),
          backgroundColor: Theme.of(context).scaffoldBackgroundColor,
          indicatorColor: Theme.of(context).primaryColor.withOpacity(0.15),
          elevation: 0,
          destinations: [
            NavigationDestination(
              icon: Icon(LucideIcons.qrCode, color: Theme.of(context).textTheme.bodyMedium!.color!),
              selectedIcon: Icon(LucideIcons.qrCode, color: Theme.of(context).primaryColor),
              label: AppLocalizations.of(context)!.verifyQr,
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.arrowDownCircle, color: Theme.of(context).textTheme.bodyMedium!.color!),
              selectedIcon: Icon(LucideIcons.arrowDownCircle, color: Theme.of(context).primaryColor),
              label: AppLocalizations.of(context)!.entry,
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.arrowUpCircle, color: Theme.of(context).textTheme.bodyMedium!.color!),
              selectedIcon: Icon(LucideIcons.arrowUpCircle, color: Theme.of(context).primaryColor),
              label: AppLocalizations.of(context)!.exit,
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.footprints, color: Theme.of(context).textTheme.bodyMedium!.color!),
              selectedIcon: Icon(LucideIcons.footprints, color: Theme.of(context).primaryColor),
              label: AppLocalizations.of(context)!.walkIn,
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.menu, color: Theme.of(context).textTheme.bodyMedium!.color!),
              selectedIcon: Icon(LucideIcons.menu, color: Theme.of(context).primaryColor),
              label: AppLocalizations.of(context)!.tools,
            ),
          ],
        ),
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
