import 'package:flutter/services.dart';

/// Thin, named wrapper around Flutter's built-in HapticFeedback so call sites read as
/// intent ("confirm a booking") rather than raw platform feedback types - no plugin
/// dependency needed, iOS/Android both implement these through the framework.
class AppHaptics {
  AppHaptics._();

  /// Press-down feedback for buttons, cards, and nav items - the everyday "this reacted
  /// to your touch" tap.
  static void light() => HapticFeedback.lightImpact();

  /// A more deliberate action - toggling a switch, selecting from a list.
  static void selection() => HapticFeedback.selectionClick();

  /// Confirms something consequential completed - a booking reserved, a payment sent.
  static void success() => HapticFeedback.mediumImpact();

  /// A destructive or blocking action - removing a vehicle, signing out everywhere.
  static void warning() => HapticFeedback.heavyImpact();
}
