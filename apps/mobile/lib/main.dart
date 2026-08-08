import 'package:flutter/material.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:park_spot/core/providers/locale_provider.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/auth/application/auth_state.dart';
import 'package:park_spot/features/auth/presentation/login_screen.dart';
import 'package:park_spot/features/onboarding/data/onboarding_storage.dart';
import 'package:park_spot/features/onboarding/presentation/onboarding_screen.dart';
import 'package:park_spot/features/map/presentation/map_screen.dart';
import 'package:park_spot/features/saved/presentation/saved_spots_screen.dart';
import 'package:park_spot/features/booking/presentation/booking_history_screen.dart';
import 'package:park_spot/features/profile/presentation/profile_screen.dart';
import 'package:park_spot/features/splash/presentation/splash_screen.dart';
import 'package:park_spot/core/theme/theme_provider.dart';
import 'package:park_spot/shared/widgets/ios_pill_nav_bar.dart';

void main() {
  runApp(
    const ProviderScope(
      child: ParkSpotApp(),
    ),
  );
}

class IosScrollBehavior extends ScrollBehavior {
  @override
  ScrollPhysics getScrollPhysics(BuildContext context) {
    return const BouncingScrollPhysics();
  }
}

class ParkSpotApp extends ConsumerWidget {
  const ParkSpotApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeProvider);
    final locale = ref.watch(localeProvider);

    return MaterialApp(
      title: 'ParkSpot',
      debugShowCheckedModeBanner: false,
      scrollBehavior: IosScrollBehavior(),
      theme: AppTheme.lightTheme(locale.languageCode),
      darkTheme: AppTheme.darkTheme(locale.languageCode),
      themeMode: themeMode,
      locale: locale,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      home: const AuthGate(),
    );
  }
}

class AuthGate extends ConsumerWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authControllerProvider);

    switch (authState.status) {
      case AuthStatus.loading:
        return const SplashScreen();
      case AuthStatus.unauthenticated:
        return const _OnboardingOrLoginGate();
      case AuthStatus.authenticated:
        return const MainNavigationScreen();
    }
  }
}

/// Onboarding is shown once, ever, on the very first cold start before the driver has
/// logged in at all - every subsequent "unauthenticated" state (e.g. after logging out)
/// goes straight to LoginScreen, same as before this existed.
class _OnboardingOrLoginGate extends StatefulWidget {
  const _OnboardingOrLoginGate();

  @override
  State<_OnboardingOrLoginGate> createState() => _OnboardingOrLoginGateState();
}

class _OnboardingOrLoginGateState extends State<_OnboardingOrLoginGate> {
  bool? _hasSeenOnboarding;

  @override
  void initState() {
    super.initState();
    OnboardingStorage().hasSeenOnboarding().then((seen) {
      if (mounted) setState(() => _hasSeenOnboarding = seen);
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_hasSeenOnboarding == null) return const SplashScreen();
    if (_hasSeenOnboarding!) return const LoginScreen();
    return OnboardingScreen(onDone: () => setState(() => _hasSeenOnboarding = true));
  }
}

class MainNavigationScreen extends StatefulWidget {
  const MainNavigationScreen({super.key});

  @override
  State<MainNavigationScreen> createState() => _MainNavigationScreenState();
}

class _MainNavigationScreenState extends State<MainNavigationScreen> {
  int _currentIndex = 0;

  final List<Widget> _screens = [
    const MapScreen(),
    const SavedSpotsScreen(),
    const BookingHistoryScreen(),
    const ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    return Scaffold(
      extendBody: true,
      body: IndexedStack(
        index: _currentIndex,
        children: _screens,
      ),
      bottomNavigationBar: IosPillNavBar(
        selectedIndex: _currentIndex,
        onItemSelected: (index) => setState(() => _currentIndex = index),
        items: [
          IosNavItem(icon: LucideIcons.search, activeIcon: LucideIcons.search, label: l10n.explore),
          IosNavItem(icon: LucideIcons.heart, activeIcon: LucideIcons.heart, label: l10n.saved),
          IosNavItem(icon: LucideIcons.calendar, activeIcon: LucideIcons.calendar, label: l10n.bookings),
          IosNavItem(icon: LucideIcons.user, activeIcon: LucideIcons.user, label: l10n.profile),
        ],
      ),
    );
  }
}
