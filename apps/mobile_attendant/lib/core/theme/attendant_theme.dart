import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AttendantTheme {
  // Brand & Field Operational Palette
  static const Color primary = Color(0xFF3B82F6); // Electric Blue for Actions
  static const Color primaryDark = Color(0xFF1D4ED8);
  static const Color success = Color(0xFF10B981); // Emerald Green for Valid QR / Clocked In
  static const Color warning = Color(0xFFF59E0B); // Amber for Overstay / Nearing Full
  static const Color danger = Color(0xFFEF4444); // Crimson for Invalid / Incidents
  static const Color info = Color(0xFF06B6D4); // Cyan for Information & Notifications

  // Dark Field Theme Surfaces
  static const Color bgDark = Color(0xFF0F172A); // Slate 900
  static const Color surfaceDark = Color(0xFF1E293B); // Slate 800
  static const Color surfaceCard = Color(0xFF334155); // Slate 700
  static const Color borderDark = Color(0xFF475569); // Slate 600

  // Text Colors
  static const Color textBright = Color(0xFFF8FAFC); // Slate 50
  static const Color textMuted = Color(0xFF94A3B8); // Slate 400
  static const Color textDim = Color(0xFF64748B); // Slate 500

  static ThemeData get darkTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      primaryColor: primary,
      scaffoldBackgroundColor: bgDark,
      colorScheme: const ColorScheme.dark(
        primary: primary,
        secondary: success,
        surface: surfaceDark,
        background: bgDark,
        error: danger,
      ),
      cardTheme: const CardTheme(
        color: surfaceDark,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(16)),
          side: BorderSide(color: borderDark, width: 1),
        ),
      ),
      textTheme: GoogleFonts.interTextTheme(ThemeData.dark().textTheme).copyWith(
        displayLarge: GoogleFonts.inter(color: textBright, fontWeight: FontWeight.w800, fontSize: 32),
        displayMedium: GoogleFonts.inter(color: textBright, fontWeight: FontWeight.bold, fontSize: 24),
        titleLarge: GoogleFonts.inter(color: textBright, fontWeight: FontWeight.w700, fontSize: 20),
        titleMedium: GoogleFonts.inter(color: textBright, fontWeight: FontWeight.w600, fontSize: 16),
        bodyLarge: GoogleFonts.inter(color: textBright, fontSize: 15),
        bodyMedium: GoogleFonts.inter(color: textMuted, fontSize: 13),
        labelLarge: GoogleFonts.inter(color: textBright, fontWeight: FontWeight.w700, fontSize: 14),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: bgDark,
        elevation: 0,
        centerTitle: false,
        iconTheme: IconThemeData(color: textBright),
        titleTextStyle: TextStyle(color: textBright, fontSize: 18, fontWeight: FontWeight.bold),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: surfaceDark,
        elevation: 10,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: surfaceCard,
        contentTextStyle: GoogleFonts.inter(color: textBright, fontWeight: FontWeight.w600),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }
}
