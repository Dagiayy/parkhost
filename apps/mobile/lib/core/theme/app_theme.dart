import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  // Spacing scale — generous iOS macro-whitespace
  static const double spaceXs = 4;
  static const double spaceSm = 8;
  static const double spaceMd = 16;
  static const double spaceLg = 24;
  static const double spaceXl = 32;
  static const double spaceXxl = 48;

  // Radius scale — soft iOS geometry
  static const double radiusSm = 12;
  static const double radiusMd = 16;
  static const double radiusLg = 22;
  static const double radiusXl = 28;
  static const double radiusPill = 50;

  // Motion — smooth iOS spring easing
  static const Curve motionCurve = Cubic(0.32, 0.72, 0.0, 1.0);
  static const Duration motionDuration = Duration(milliseconds: 380);

  /// Soft, multi-layered diffused ambient shadow matching high-end iOS UI.
  static List<BoxShadow> softShadow({bool dark = false}) => [
        BoxShadow(
          color: dark ? Colors.black.withValues(alpha: 0.45) : Colors.black.withValues(alpha: 0.06),
          blurRadius: 28,
          offset: const Offset(0, 12),
          spreadRadius: -4,
        ),
        BoxShadow(
          color: dark ? Colors.black.withValues(alpha: 0.25) : Colors.black.withValues(alpha: 0.02),
          blurRadius: 8,
          offset: const Offset(0, 4),
          spreadRadius: 0,
        ),
      ];

  // Common Accents
  static const Color accentLight = Color(0xFF111111); // Matte Black primary action in Light Mode
  static const Color accentGold = Color(0xFFF5C84C); // Warm Golden Yellow
  static const Color accentDark = Color(0xFFF59E2E); // Aviation Orange / Warm Amber in Dark Mode
  
  // Light Mode Colors (Soft Off-White, Pure White Cards, Slate Text)
  static const Color backgroundLight = Color(0xFFFAFAFA);
  static const Color backgroundSecondaryLight = Color(0xFFF4F4F6);
  static const Color cardLight = Color(0xFFFFFFFF);
  static const Color textPrimaryLight = Color(0xFF111111);
  static const Color textSecondaryLight = Color(0xFF8A8A93);
  static const Color borderLight = Color(0xFFEBEBEF);

  // Dark Mode Colors (Matte Black, Charcoal Cards, Warm Yellow/Amber Accent)
  static const Color backgroundDark = Color(0xFF111111);
  static const Color backgroundSecondaryDark = Color(0xFF1A1A1A);
  static const Color cardDark = Color(0xFF1F1F1F);
  static const Color cardSecondaryDark = Color(0xFF2B2B2B);
  static const Color textPrimaryDark = Color(0xFFFFFFFF);
  static const Color textSecondaryDark = Color(0xFFD8D8D8);
  static const Color borderDark = Color(0xFF343434);

  static ThemeData lightTheme(String languageCode) {
    final baseTextTheme = languageCode == 'am' 
        ? GoogleFonts.notoSansEthiopicTextTheme() 
        : GoogleFonts.interTextTheme();
    final baseFont = languageCode == 'am' 
        ? GoogleFonts.notoSansEthiopic 
        : GoogleFonts.inter;

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      primaryColor: textPrimaryLight,
      scaffoldBackgroundColor: backgroundLight,
      splashFactory: NoSplash.splashFactory,
      highlightColor: textPrimaryLight.withValues(alpha: 0.04),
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
        secondary: accentGold,
        surface: cardLight,
        background: backgroundLight,
      ),
      textTheme: baseTextTheme.copyWith(
        displayLarge: baseFont(color: textPrimaryLight, fontSize: 32, fontWeight: FontWeight.w700, letterSpacing: -0.6),
        displayMedium: baseFont(color: textPrimaryLight, fontSize: 26, fontWeight: FontWeight.w700, letterSpacing: -0.5),
        titleLarge: baseFont(color: textPrimaryLight, fontSize: 20, fontWeight: FontWeight.w700, letterSpacing: -0.3),
        titleMedium: baseFont(color: textPrimaryLight, fontSize: 16, fontWeight: FontWeight.w600, letterSpacing: -0.2),
        bodyLarge: baseFont(color: textPrimaryLight, fontSize: 15, fontWeight: FontWeight.w400, height: 1.4),
        bodyMedium: baseFont(color: textSecondaryLight, fontSize: 14, fontWeight: FontWeight.w400),
        labelLarge: baseFont(color: textPrimaryLight, fontSize: 13, fontWeight: FontWeight.w700, letterSpacing: 0.1),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: backgroundLight,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: textPrimaryLight),
        titleTextStyle: baseFont(color: textPrimaryLight, fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.3),
      ),
      cardColor: cardLight,
      cardTheme: const CardThemeData(
        color: cardLight,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(radiusLg)),
          side: BorderSide(color: borderLight, width: 0.8),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: textPrimaryLight,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(radiusPill)),
          textStyle: baseFont(fontSize: 15, fontWeight: FontWeight.w700, letterSpacing: -0.2),
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: cardLight,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: backgroundSecondaryLight,
        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusPill),
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusPill),
          borderSide: BorderSide.none,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusPill),
          borderSide: const BorderSide(color: textPrimaryLight, width: 1.2),
        ),
        hintStyle: baseFont(color: textSecondaryLight, fontSize: 14, fontWeight: FontWeight.w400),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: cardLight,
        contentTextStyle: baseFont(color: textPrimaryLight, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      dividerTheme: const DividerThemeData(color: borderLight, thickness: 0.8),
    );
  }

  static ThemeData darkTheme(String languageCode) {
    final baseTextTheme = languageCode == 'am' 
        ? GoogleFonts.notoSansEthiopicTextTheme(ThemeData.dark().textTheme) 
        : GoogleFonts.interTextTheme(ThemeData.dark().textTheme);
    final baseFont = languageCode == 'am' 
        ? GoogleFonts.notoSansEthiopic 
        : GoogleFonts.inter;

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      primaryColor: textPrimaryDark,
      scaffoldBackgroundColor: backgroundDark,
      splashFactory: NoSplash.splashFactory,
      highlightColor: Colors.white.withValues(alpha: 0.04),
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
        surface: cardDark,
        background: backgroundDark,
      ),
      textTheme: baseTextTheme.copyWith(
        displayLarge: baseFont(color: textPrimaryDark, fontSize: 32, fontWeight: FontWeight.w700, letterSpacing: -0.6),
        displayMedium: baseFont(color: textPrimaryDark, fontSize: 26, fontWeight: FontWeight.w700, letterSpacing: -0.5),
        titleLarge: baseFont(color: textPrimaryDark, fontSize: 20, fontWeight: FontWeight.w700, letterSpacing: -0.3),
        titleMedium: baseFont(color: textPrimaryDark, fontSize: 16, fontWeight: FontWeight.w600, letterSpacing: -0.2),
        bodyLarge: baseFont(color: textPrimaryDark, fontSize: 15, fontWeight: FontWeight.w400, height: 1.4),
        bodyMedium: baseFont(color: textSecondaryDark, fontSize: 14, fontWeight: FontWeight.w400),
        labelLarge: baseFont(color: textPrimaryDark, fontSize: 13, fontWeight: FontWeight.w700, letterSpacing: 0.1),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: backgroundDark,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: textPrimaryDark),
        titleTextStyle: baseFont(color: textPrimaryDark, fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.3),
      ),
      cardColor: cardDark,
      cardTheme: const CardThemeData(
        color: cardDark,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(radiusLg)),
          side: BorderSide(color: borderDark, width: 0.8),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: accentDark,
          foregroundColor: Colors.black,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(radiusPill)),
          textStyle: baseFont(fontSize: 15, fontWeight: FontWeight.w700, letterSpacing: -0.2),
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: cardDark,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: cardSecondaryDark,
        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusPill),
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusPill),
          borderSide: BorderSide.none,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusPill),
          borderSide: const BorderSide(color: accentDark, width: 1.2),
        ),
        hintStyle: baseFont(color: textSecondaryDark, fontSize: 14, fontWeight: FontWeight.w400),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: cardDark,
        contentTextStyle: baseFont(color: textPrimaryDark, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      dividerTheme: const DividerThemeData(color: borderDark, thickness: 0.8),
    );
  }
}
