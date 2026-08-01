import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  // Common Accents
  static const Color accentLight = Color(0xFFF5C84C); // Warm Golden Yellow
  static const Color accentDark = Color(0xFFF59E2E); // Aviation Orange
  
  // Light Mode Colors
  static const Color backgroundLight = Color(0xFFFAFAFA); // Soft Off-White
  static const Color backgroundSecondaryLight = Color(0xFFF5F5F5); // Light Warm Gray
  static const Color cardLight = Color(0xFFFFFFFF); // Pure White
  static const Color textPrimaryLight = Color(0xFF111111); // Matte Black
  static const Color textSecondaryLight = Color(0xFF8A8A8A); // Medium Gray
  static const Color borderLight = Color(0xFFECECEC); // Light Gray

  // Dark Mode Colors
  static const Color backgroundDark = Color(0xFF111111); // Matte Black
  static const Color backgroundSecondaryDark = Color(0xFF1A1A1A); // Graphite
  static const Color cardDark = Color(0xFF1F1F1F); // Charcoal
  static const Color cardSecondaryDark = Color(0xFF2B2B2B); // Dark Gray
  static const Color textPrimaryDark = Color(0xFFFFFFFF); // White
  static const Color textSecondaryDark = Color(0xFFD8D8D8); // Light Gray
  static const Color borderDark = Color(0xFF343434); // Dark Gray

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
        surface: cardLight,
        background: backgroundLight,
      ),
      // Photo 2: Plus Jakarta Sans for Light Mode Logistics Aesthetic
      textTheme: baseTextTheme.copyWith(
        displayLarge: baseFont(color: textPrimaryLight, fontSize: 34, fontWeight: FontWeight.bold, letterSpacing: -0.8),
        displayMedium: baseFont(color: textPrimaryLight, fontSize: 28, fontWeight: FontWeight.bold, letterSpacing: -0.6),
        titleLarge: baseFont(color: textPrimaryLight, fontSize: 20, fontWeight: FontWeight.w700, letterSpacing: -0.4),
        titleMedium: baseFont(color: textPrimaryLight, fontSize: 16, fontWeight: FontWeight.w600, letterSpacing: -0.2),
        bodyLarge: baseFont(color: textPrimaryLight, fontSize: 16, fontWeight: FontWeight.w400),
        bodyMedium: baseFont(color: textSecondaryLight, fontSize: 14, fontWeight: FontWeight.w400),
        labelLarge: baseFont(color: textPrimaryLight, fontSize: 13, fontWeight: FontWeight.w700, letterSpacing: 0.2),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: backgroundLight,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: textPrimaryLight),
        titleTextStyle: baseFont(color: textPrimaryLight, fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.4),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: backgroundLight,
        elevation: 0,
        indicatorColor: accentLight.withOpacity(0.3),
        labelTextStyle: MaterialStateProperty.all(
          baseFont(fontSize: 11, fontWeight: FontWeight.w600),
        ),
      ),
      cardColor: cardLight,
      cardTheme: const CardThemeData(
        color: cardLight,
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
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: cardLight,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: cardLight,
        contentTextStyle: baseFont(color: textPrimaryLight, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
      dividerTheme: const DividerThemeData(color: borderLight, thickness: 0.8),
    );
  }

  static ThemeData darkTheme(String languageCode) {
    final baseTextTheme = languageCode == 'am' ? GoogleFonts.notoSansEthiopicTextTheme(ThemeData.dark().textTheme) : GoogleFonts.spaceGroteskTextTheme(ThemeData.dark().textTheme);
    final baseFont = languageCode == 'am' ? GoogleFonts.notoSansEthiopic : GoogleFonts.spaceGrotesk;

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      primaryColor: textPrimaryDark,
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
        primary: textPrimaryDark,
        secondary: accentDark,
        surface: const Color(0xFF18181B),
        background: const Color(0xFF0C0C0E),
      ),
      // Photo 1: Space Grotesk Technical Cockpit Display Aesthetic
      textTheme: baseTextTheme.copyWith(
        displayLarge: baseFont(color: textPrimaryDark, fontSize: 34, fontWeight: FontWeight.bold, letterSpacing: -0.6),
        displayMedium: baseFont(color: textPrimaryDark, fontSize: 28, fontWeight: FontWeight.bold, letterSpacing: -0.4),
        titleLarge: baseFont(color: textPrimaryDark, fontSize: 20, fontWeight: FontWeight.w700, letterSpacing: -0.2),
        titleMedium: baseFont(color: textPrimaryDark, fontSize: 16, fontWeight: FontWeight.w600),
        bodyLarge: baseFont(color: textPrimaryDark, fontSize: 16, fontWeight: FontWeight.w400),
        bodyMedium: baseFont(color: textSecondaryDark, fontSize: 14, fontWeight: FontWeight.w400),
        labelLarge: baseFont(color: accentDark, fontSize: 13, fontWeight: FontWeight.w700, letterSpacing: 0.5),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: const Color(0xFF0C0C0E),
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: textPrimaryDark),
        titleTextStyle: baseFont(color: textPrimaryDark, fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.2),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: const Color(0xFF0C0C0E),
        elevation: 0,
        indicatorColor: accentDark.withOpacity(0.25),
        labelTextStyle: MaterialStateProperty.all(
          baseFont(fontSize: 11, fontWeight: FontWeight.w600),
        ),
      ),
      cardColor: const Color(0xFF18181B),
      cardTheme: const CardThemeData(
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
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
        ),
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
        contentTextStyle: baseFont(color: textPrimaryDark, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
      dividerTheme: const DividerThemeData(color: Color(0xFF2C2C30), thickness: 0.8),
    );
  }
}
