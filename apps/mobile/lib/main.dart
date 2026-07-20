import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/auth/application/auth_state.dart';
import 'package:park_spot/features/auth/presentation/login_screen.dart';
import 'package:park_spot/features/map/presentation/map_screen.dart';
import 'package:park_spot/features/saved/presentation/saved_spots_screen.dart';
import 'package:park_spot/features/booking/presentation/booking_history_screen.dart';
import 'package:park_spot/features/profile/presentation/profile_screen.dart';

void main() {
  runApp(
    const ProviderScope(
      child: ParkSpotApp(),
    ),
  );
}

class ParkSpotApp extends StatelessWidget {
  const ParkSpotApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'ParkSpot',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: ThemeMode.dark, // Defaulting to dark theme as requested by design imagery
      home: const AuthGate(),
    );
  }
}

/// Everything below here (map, bookings, saved spots, profile) still runs on
/// mock data - only the sign-in gate itself talks to the real backend.
class AuthGate extends ConsumerWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authControllerProvider);

    switch (authState.status) {
      case AuthStatus.loading:
        return const Scaffold(body: Center(child: CircularProgressIndicator()));
      case AuthStatus.unauthenticated:
        return const LoginScreen();
      case AuthStatus.authenticated:
        return const MainNavigationScreen();
    }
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
    return Scaffold(
      body: _screens[_currentIndex],
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.1),
              blurRadius: 10,
              offset: const Offset(0, -5),
            ),
          ],
        ),
        child: NavigationBar(
          selectedIndex: _currentIndex,
          onDestinationSelected: (index) => setState(() => _currentIndex = index),
          backgroundColor: Theme.of(context).scaffoldBackgroundColor,
          elevation: 0,
          destinations: const [
            NavigationDestination(icon: Icon(LucideIcons.search), label: 'Explore'),
            NavigationDestination(icon: Icon(LucideIcons.heart), label: 'Saved'),
            NavigationDestination(icon: Icon(LucideIcons.calendar), label: 'Bookings'),
            NavigationDestination(icon: Icon(LucideIcons.user), label: 'Profile'),
          ],
        ),
      ),
    );
  }
}
