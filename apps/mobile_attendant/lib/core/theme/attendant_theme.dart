import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AttendantTheme {
  // Common Operational Status Accents
  static const Color primary = Color(0xFFF59E2E); // Aviation Orange Accent
  static const Color success = Color(0xFF10B981); // Emerald Green
  static const Color warning = Color(0xFFF59E0B); // Amber
  static const Color danger = Color(0xFFEF4444); // Crimson
  static const Color info = Color(0xFF06B6D4); // Cyan

  static const Color accentLight = Color(0xFFF5C84C); // Warm Golden Yellow
  static const Color accentDark = Color(0xFFF59E2E); // Aviation Orange

  // Light Mode Surfaces
  static const Color backgroundLight = Color(0xFFFAFAFA);
  static const Color surfaceCardLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFECECEC);
  static const Color textPrimaryLight = Color(0xFF111111);
  static const Color textSecondaryLight = Color(0xFF8A8A8A);

  // Dark Mode Surfaces
  static const Color bgDark = Color(0xFF111111);
  static const Color surfaceDark = Color(0xFF1F1F1F);
  static const Color surfaceCard = Color(0xFF2B2B2B);
  static const Color borderDark = Color(0xFF343434);
  static const Color textBright = Color(0xFFFFFFFF);
  static const Color textMuted = Color(0xFFD8D8D8);
  static const Color textDim = Color(0xFF8A8A8A);

  static ThemeData lightTheme(String languageCode) {
    final baseTextTheme = languageCode == 'am' ? GoogleFonts.notoSansEthiopicTextTheme() : GoogleFonts.plusJakartaSansTextTheme();
    final baseFont = languageCode == 'am' ? GoogleFonts.notoSansEthiopic : GoogleFonts.plusJakartaSans;

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      primaryColor: textPrimaryLight,
      scaffoldBackgroundColor: backgroundLight,
      splashFactory: NoSplash.splashFactory,
      highlightColor: textPrimaryLight.withOpacity(0.05),
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: CupertinoPageTransitionsBuilder(),
          TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
          TargetPlatform.windows: CupertinoPageTransitionsBuilder(),
          TargetPlatform.macOS: CupertinoPageTransitionsBuilder(),
        },
      ),
      colorScheme: const ColorScheme.light(
        primary: textPrimaryLight,
        secondary: accentLight,
        surface: surfaceCardLight,
        background: backgroundLight,
        error: danger,
      ),
      cardTheme: const CardTheme(
        color: surfaceCardLight,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(22)),
          side: BorderSide(color: borderLight, width: 0.8),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: textPrimaryLight,
          foregroundColor: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        ),
      ),
      // Photo 2: Plus Jakarta Sans for Light Mode Logistics UI
      textTheme: baseTextTheme.copyWith(
        displayLarge: baseFont(color: textPrimaryLight, fontWeight: FontWeight.w800, fontSize: 32, letterSpacing: -0.8),
        displayMedium: baseFont(color: textPrimaryLight, fontWeight: FontWeight.bold, fontSize: 24, letterSpacing: -0.6),
        titleLarge: baseFont(color: textPrimaryLight, fontWeight: FontWeight.w700, fontSize: 20, letterSpacing: -0.4),
        titleMedium: baseFont(color: textPrimaryLight, fontWeight: FontWeight.w600, fontSize: 16, letterSpacing: -0.2),
        bodyLarge: baseFont(color: textPrimaryLight, fontSize: 16, letterSpacing: -0.3),
        bodyMedium: baseFont(color: textSecondaryLight, fontSize: 14),
        labelLarge: baseFont(color: textPrimaryLight, fontWeight: FontWeight.w700, fontSize: 14),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: backgroundLight,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: textPrimaryLight),
        titleTextStyle: baseFont(color: textPrimaryLight, fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.4),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: surfaceCardLight,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: surfaceCardLight,
        contentTextStyle: baseFont(color: textPrimaryLight, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    );
  }

  static ThemeData darkTheme(String languageCode) {
    final baseTextTheme = languageCode == 'am' ? GoogleFonts.notoSansEthiopicTextTheme(ThemeData.dark().textTheme) : GoogleFonts.spaceGroteskTextTheme(ThemeData.dark().textTheme);
    final baseFont = languageCode == 'am' ? GoogleFonts.notoSansEthiopic : GoogleFonts.spaceGrotesk;

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      primaryColor: textBright,
      scaffoldBackgroundColor: const Color(0xFF0C0C0E), // Photo 1: Deep Aviation Black
      splashFactory: NoSplash.splashFactory,
      highlightColor: Colors.white.withOpacity(0.05),
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: CupertinoPageTransitionsBuilder(),
          TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
          TargetPlatform.windows: CupertinoPageTransitionsBuilder(),
          TargetPlatform.macOS: CupertinoPageTransitionsBuilder(),
        },
      ),
      colorScheme: const ColorScheme.dark(
        primary: textBright,
        secondary: accentDark,
        surface: const Color(0xFF18181B),
        background: const Color(0xFF0C0C0E),
        error: danger,
      ),
      cardTheme: const CardTheme(
        color: Color(0xFF18181B),
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(20)),
          side: BorderSide(color: Color(0xFF2C2C30), width: 0.8),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: accentDark, // Photo 1: Aviation Orange Action Button
          foregroundColor: Colors.black,
          elevation: 0,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        ),
      ),
      // Photo 1: Space Grotesk Technical Cockpit Display Aesthetic
      textTheme: baseTextTheme.copyWith(
        displayLarge: baseFont(color: textBright, fontWeight: FontWeight.w800, fontSize: 32, letterSpacing: -0.6),
        displayMedium: baseFont(color: textBright, fontWeight: FontWeight.bold, fontSize: 24, letterSpacing: -0.4),
        titleLarge: baseFont(color: textBright, fontWeight: FontWeight.w700, fontSize: 20, letterSpacing: -0.2),
        titleMedium: baseFont(color: textBright, fontWeight: FontWeight.w600, fontSize: 16),
        bodyLarge: baseFont(color: textBright, fontSize: 16),
        bodyMedium: baseFont(color: textMuted, fontSize: 14),
        labelLarge: baseFont(color: accentDark, fontWeight: FontWeight.w700, fontSize: 14),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: const Color(0xFF0C0C0E),
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: textBright),
        titleTextStyle: baseFont(color: textBright, fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.2),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: Color(0xFF18181B),
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: const Color(0xFF18181B),
        contentTextStyle: baseFont(color: textBright, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    );
  }
}

