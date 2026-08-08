import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Shown for exactly as long as AuthGate's real auto-login check takes
/// (AuthStatus.loading) - not a fixed-timer splash, so it never adds artificial delay.
/// The mark scales in with a slight overshoot then the wordmark fades up under it,
/// instead of the previous bare CircularProgressIndicator.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  )..forward();

  late final Animation<double> _markScale = TweenSequence<double>([
    TweenSequenceItem(tween: Tween(begin: 0.6, end: 1.08).chain(CurveTween(curve: Curves.easeOutCubic)), weight: 65),
    TweenSequenceItem(tween: Tween(begin: 1.08, end: 1.0).chain(CurveTween(curve: Curves.easeOut)), weight: 35),
  ]).animate(_controller);

  late final Animation<double> _markFade = CurvedAnimation(
    parent: _controller,
    curve: const Interval(0.0, 0.4, curve: Curves.easeOut),
  );

  late final Animation<double> _wordmarkFade = CurvedAnimation(
    parent: _controller,
    curve: const Interval(0.45, 0.85, curve: Curves.easeOut),
  );

  late final Animation<Offset> _wordmarkSlide = Tween<Offset>(
    begin: const Offset(0, 0.3),
    end: Offset.zero,
  ).animate(CurvedAnimation(parent: _controller, curve: const Interval(0.45, 0.85, curve: Curves.easeOut)));

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final accent = isDark ? AppTheme.accentDark : AppTheme.accentLight;

    return Scaffold(
      backgroundColor: isDark ? AppTheme.backgroundDark : AppTheme.backgroundLight,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            FadeTransition(
              opacity: _markFade,
              child: ScaleTransition(
                scale: _markScale,
                child: Container(
                  width: 84,
                  height: 84,
                  decoration: BoxDecoration(
                    color: accent,
                    borderRadius: BorderRadius.circular(24),
                    boxShadow: AppTheme.softShadow(dark: isDark),
                  ),
                  child: Icon(LucideIcons.parkingSquare, size: 44, color: isDark ? Colors.black : Colors.white),
                ),
              ),
            ),
            const SizedBox(height: AppTheme.spaceLg),
            FadeTransition(
              opacity: _wordmarkFade,
              child: SlideTransition(
                position: _wordmarkSlide,
                child: Text(
                  'ParkSpot',
                  style: Theme.of(context).textTheme.displayLarge?.copyWith(fontSize: 26),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
