import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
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

class ParkSpotAttendantApp extends StatelessWidget {
  const ParkSpotAttendantApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'ParkSpot Attendant',
      debugShowCheckedModeBanner: false,
      theme: AttendantTheme.darkTheme,
      darkTheme: AttendantTheme.darkTheme,
      themeMode: ThemeMode.dark,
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

  final List<Widget> _screens = const [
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
          color: AttendantTheme.bgDark,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.4),
              blurRadius: 10,
              offset: const Offset(0, -4),
            ),
          ],
          border: const Border(top: BorderSide(color: AttendantTheme.borderDark, width: 1)),
        ),
        child: NavigationBar(
          selectedIndex: _currentIndex,
          onDestinationSelected: (index) => setState(() => _currentIndex = index),
          backgroundColor: AttendantTheme.bgDark,
          indicatorColor: AttendantTheme.primary.withOpacity(0.25),
          elevation: 0,
          destinations: const [
            NavigationDestination(
              icon: Icon(LucideIcons.qrCode, color: AttendantTheme.textMuted),
              selectedIcon: Icon(LucideIcons.qrCode, color: AttendantTheme.primary),
              label: 'Verify QR',
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.arrowDownCircle, color: AttendantTheme.textMuted),
              selectedIcon: Icon(LucideIcons.arrowDownCircle, color: AttendantTheme.success),
              label: 'Entry',
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.arrowUpCircle, color: AttendantTheme.textMuted),
              selectedIcon: Icon(LucideIcons.arrowUpCircle, color: AttendantTheme.danger),
              label: 'Exit',
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.footprints, color: AttendantTheme.textMuted),
              selectedIcon: Icon(LucideIcons.footprints, color: AttendantTheme.info),
              label: 'Walk-In',
            ),
            NavigationDestination(
              icon: Icon(LucideIcons.menu, color: AttendantTheme.textMuted),
              selectedIcon: Icon(LucideIcons.menu, color: AttendantTheme.primary),
              label: 'Shift Tools',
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
        title: const Text('Attendant Tools Hub'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          _buildToolTile(
            context,
            title: 'Shift Portal & Clock In/Out',
            subtitle: 'Module A • View active shift details, cash float, and closeout',
            icon: LucideIcons.userCheck,
            color: AttendantTheme.success,
            destination: const LoginShiftScreen(),
          ),
          _buildToolTile(
            context,
            title: 'Payment Logger & Cash Tally',
            subtitle: 'Module F • Cash drawer tally, mobile money & POS logs',
            icon: LucideIcons.banknote,
            color: AttendantTheme.primary,
            destination: const PaymentsScreen(),
          ),
          _buildToolTile(
            context,
            title: 'Real-Time Facility Status',
            subtitle: 'Module H • Reserved vs Walk-in capacity & arrival feed',
            icon: LucideIcons.gauge,
            color: AttendantTheme.info,
            destination: const FacilityStatusScreen(),
          ),
          _buildToolTile(
            context,
            title: 'Incident & Exception Reporting',
            subtitle: 'Module G • Space unavailable, damage notes & manager escalation',
            icon: LucideIcons.alertTriangle,
            color: AttendantTheme.danger,
            destination: const IncidentsScreen(),
          ),
          _buildToolTile(
            context,
            title: 'Gate Alerts & Notifications',
            subtitle: 'Module I • Approaching drivers, manager broadcasts & reminders',
            icon: LucideIcons.bell,
            color: AttendantTheme.warning,
            destination: const AlertsScreen(),
          ),
          _buildToolTile(
            context,
            title: 'Personal Shift Reports',
            subtitle: 'Module K • Vehicles processed, cash tally & printable summary',
            icon: LucideIcons.fileText,
            color: AttendantTheme.primary,
            destination: const ReportsScreen(),
          ),
          _buildToolTile(
            context,
            title: 'Attendant Profile & Settings',
            subtitle: 'Profile info, Bluetooth printer setup, and gate preferences',
            icon: LucideIcons.userCheck,
            color: AttendantTheme.success,
            destination: const ProfileScreen(),
          ),
        ],
      ),
    );
  }

  Widget _buildToolTile(
    BuildContext context, {
    required String title,
    required String subtitle,
    required IconData icon,
    required Color color,
    required Widget destination,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: AttendantTheme.surfaceDark,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AttendantTheme.borderDark),
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: CircleAvatar(
          backgroundColor: color.withOpacity(0.2),
          child: Icon(icon, color: color, size: 22),
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
        subtitle: Text(subtitle, style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
        trailing: const Icon(LucideIcons.chevronRight, size: 18, color: AttendantTheme.textMuted),
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => destination),
          );
        },
      ),
    );
  }
}
