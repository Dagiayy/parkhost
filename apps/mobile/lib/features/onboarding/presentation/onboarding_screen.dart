import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/haptics/app_haptics.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/features/onboarding/data/onboarding_storage.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';

/// [onDone] flips a flag in the parent (_OnboardingOrLoginGate) rather than this screen
/// pushing LoginScreen itself - AuthGate further down the tree reactively swaps
/// LoginScreen/MainNavigationScreen based on auth state, so pushing a second LoginScreen
/// route on top of it via Navigator would leave a successful login updating a hidden
/// route underneath instead of the one actually on screen.
class OnboardingScreen extends StatefulWidget {
  final VoidCallback onDone;

  const OnboardingScreen({super.key, required this.onDone});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final _pageController = PageController();
  int _page = 0;

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _finish() async {
    await OnboardingStorage().markOnboardingSeen();
    if (!mounted) return;
    widget.onDone();
  }

  void _next() {
    AppHaptics.light();
    if (_page == 2) {
      _finish();
      return;
    }
    _pageController.nextPage(duration: AppTheme.motionDuration, curve: AppTheme.motionCurve);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final pages = [
      _OnboardingPage(title: l10n.onboardingTitle1, body: l10n.onboardingBody1, illustration: const _FindParkingIllustration()),
      _OnboardingPage(title: l10n.onboardingTitle2, body: l10n.onboardingBody2, illustration: const _ReserveSpotIllustration()),
      _OnboardingPage(title: l10n.onboardingTitle3, body: l10n.onboardingBody3, illustration: const _ArriveParkIllustration()),
    ];

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Align(
              alignment: Alignment.topRight,
              child: Padding(
                padding: const EdgeInsets.all(AppTheme.spaceMd),
                child: TextButton(
                  onPressed: _page == 2 ? null : _finish,
                  child: Text(l10n.skip, style: TextStyle(color: Theme.of(context).textTheme.bodyMedium?.color, fontWeight: FontWeight.w600)),
                ),
              ),
            ),
            Expanded(
              child: PageView(
                controller: _pageController,
                onPageChanged: (i) => setState(() => _page = i),
                children: pages,
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: AppTheme.spaceLg, vertical: AppTheme.spaceMd),
              child: Row(
                children: [
                  ...List.generate(
                    pages.length,
                    (i) => AnimatedContainer(
                      duration: AppTheme.motionDuration,
                      curve: AppTheme.motionCurve,
                      margin: const EdgeInsets.only(right: 6),
                      width: i == _page ? 22 : 8,
                      height: 8,
                      decoration: BoxDecoration(
                        color: i == _page ? Theme.of(context).primaryColor : Theme.of(context).dividerColor,
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                  ),
                  const Spacer(),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(AppTheme.spaceLg, 0, AppTheme.spaceLg, AppTheme.spaceLg),
              child: PrimaryButton(
                text: _page == 2 ? l10n.getStarted : l10n.next,
                trailingIcon: LucideIcons.arrowRight,
                onPressed: _next,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _OnboardingPage extends StatelessWidget {
  final String title;
  final String body;
  final Widget illustration;

  const _OnboardingPage({required this.title, required this.body, required this.illustration});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppTheme.spaceLg),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Expanded(child: Center(child: illustration)),
          const SizedBox(height: AppTheme.spaceLg),
          Text(title, textAlign: TextAlign.center, style: theme.textTheme.displayLarge?.copyWith(fontSize: 28)),
          const SizedBox(height: AppTheme.spaceSm),
          Text(
            body,
            textAlign: TextAlign.center,
            style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 15, height: 1.4),
          ),
          const SizedBox(height: AppTheme.spaceXl),
        ],
      ),
    );
  }
}

/// Page 1: a pin pulses at the center with expanding ripple rings, while smaller pins
/// fade in around it - "search radius finding spots" without needing a real map asset.
class _FindParkingIllustration extends StatefulWidget {
  const _FindParkingIllustration();

  @override
  State<_FindParkingIllustration> createState() => _FindParkingIllustrationState();
}

class _FindParkingIllustrationState extends State<_FindParkingIllustration> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 2200))..repeat();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final accent = Theme.of(context).colorScheme.secondary;
    return SizedBox(
      width: 220,
      height: 220,
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          final t = _controller.value;
          return Stack(
            alignment: Alignment.center,
            children: [
              for (final delay in [0.0, 0.33, 0.66])
                Builder(builder: (context) {
                  final local = (t + delay) % 1.0;
                  return Opacity(
                    opacity: (1 - local).clamp(0.0, 1.0) * 0.35,
                    child: Container(
                      width: 60 + local * 160,
                      height: 60 + local * 160,
                      decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: accent, width: 2)),
                    ),
                  );
                }),
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(color: accent, shape: BoxShape.circle, boxShadow: AppTheme.softShadow()),
                child: const Icon(LucideIcons.mapPin, color: Colors.white, size: 30),
              ),
              for (final pos in [const Offset(-70, -50), const Offset(75, -20), const Offset(-40, 65)])
                Transform.translate(
                  offset: pos,
                  child: Opacity(
                    opacity: 0.5 + 0.5 * (0.5 - (t - 0.5).abs()) * 2,
                    child: Icon(LucideIcons.squareParking, color: accent.withOpacity(0.7), size: 22),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

/// Page 2: three parking-slot chips cycle unavailable -> available -> selected in a
/// staggered loop, mirroring the actual spot-picking flow.
class _ReserveSpotIllustration extends StatefulWidget {
  const _ReserveSpotIllustration();

  @override
  State<_ReserveSpotIllustration> createState() => _ReserveSpotIllustrationState();
}

class _ReserveSpotIllustrationState extends State<_ReserveSpotIllustration> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 2400))..repeat();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  int _stateFor(double t, int slotIndex) {
    final local = (t + slotIndex * 0.22) % 1.0;
    if (local < 0.45) return 0; // unavailable
    if (local < 0.8) return 1; // available
    return 2; // selected
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final accent = theme.colorScheme.secondary;
    final isDark = theme.brightness == Brightness.dark;

    return SizedBox(
      width: 240,
      height: 180,
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          return Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: List.generate(3, (i) {
              final state = _stateFor(_controller.value, i);
              final color = switch (state) {
                0 => isDark ? const Color(0xFF34343A) : const Color(0xFFE5E5EA),
                1 => accent.withOpacity(0.15),
                _ => accent,
              };
              final borderColor = switch (state) {
                1 => accent,
                _ => Colors.transparent,
              };
              return AnimatedContainer(
                duration: const Duration(milliseconds: 400),
                curve: Curves.easeOut,
                width: 56,
                height: state == 2 ? 130 : 100,
                decoration: BoxDecoration(
                  color: color,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: borderColor, width: 2),
                ),
                alignment: Alignment.center,
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 250),
                  child: state == 2
                      ? const Icon(Icons.check_rounded, color: Colors.white, key: ValueKey('check'))
                      : Icon(LucideIcons.squareParking, size: 20, color: state == 1 ? accent : theme.textTheme.bodyMedium?.color?.withOpacity(0.4), key: const ValueKey('p')),
                ),
              );
            }),
          );
        },
      ),
    );
  }
}

/// Page 3: a car glides along a dashed road toward a destination flag with a small
/// arrival bounce, looping - "drive to your reserved spot."
class _ArriveParkIllustration extends StatefulWidget {
  const _ArriveParkIllustration();

  @override
  State<_ArriveParkIllustration> createState() => _ArriveParkIllustrationState();
}

class _ArriveParkIllustrationState extends State<_ArriveParkIllustration> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 2400))..repeat();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final accent = Theme.of(context).colorScheme.secondary;
    final theme = Theme.of(context);

    return SizedBox(
      width: 260,
      height: 160,
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          final t = _controller.value;
          // Ease toward the destination for the first 80% of the loop, then hold with a
          // small settle bounce before the loop restarts.
          final progress = t < 0.8 ? Curves.easeOut.transform(t / 0.8) : 1.0;
          final bounce = t >= 0.8 ? (1 - ((t - 0.8) / 0.2)) * 6 * (1 - ((t - 0.8) / 0.2)) : 0.0;
          return Stack(
            alignment: Alignment.centerLeft,
            children: [
              Positioned(
                bottom: 30,
                left: 10,
                right: 10,
                child: Container(height: 3, decoration: BoxDecoration(color: theme.dividerColor, borderRadius: BorderRadius.circular(2))),
              ),
              Positioned(
                bottom: 20,
                right: 6,
                child: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(color: accent, shape: BoxShape.circle, boxShadow: AppTheme.softShadow()),
                  child: const Icon(LucideIcons.flag, size: 18, color: Colors.white),
                ),
              ),
              Positioned(
                bottom: 36 - bounce,
                left: 10 + progress * 190,
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(color: theme.cardColor, shape: BoxShape.circle, boxShadow: AppTheme.softShadow(dark: theme.brightness == Brightness.dark)),
                  child: Icon(LucideIcons.car, size: 26, color: theme.textTheme.bodyLarge?.color),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
