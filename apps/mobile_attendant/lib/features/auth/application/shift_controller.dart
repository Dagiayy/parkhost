import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/features/auth/data/auth_api.dart';
import 'package:park_spot_attendant/features/auth/data/auth_models.dart';

class ShiftState {
  final bool isPinVerified;
  final String attendantName;
  final String employeeCode;
  final String assignedFacility;
  final bool isClockedIn;
  final DateTime? shiftStartTime;
  final double openingCashFloat;
  final double closingCashTotal;
  final double cashCollectedDuringShift;
  final int vehiclesProcessedIn;
  final int vehiclesProcessedOut;
  final int walkInsRegistered;
  final int incidentsReported;

  const ShiftState({
    required this.isPinVerified,
    required this.attendantName,
    required this.employeeCode,
    required this.assignedFacility,
    required this.isClockedIn,
    this.shiftStartTime,
    required this.openingCashFloat,
    required this.closingCashTotal,
    required this.cashCollectedDuringShift,
    required this.vehiclesProcessedIn,
    required this.vehiclesProcessedOut,
    required this.walkInsRegistered,
    required this.incidentsReported,
  });

  ShiftState copyWith({
    bool? isPinVerified,
    String? attendantName,
    String? employeeCode,
    String? assignedFacility,
    bool? isClockedIn,
    DateTime? shiftStartTime,
    double? openingCashFloat,
    double? closingCashTotal,
    double? cashCollectedDuringShift,
    int? vehiclesProcessedIn,
    int? vehiclesProcessedOut,
    int? walkInsRegistered,
    int? incidentsReported,
  }) {
    return ShiftState(
      isPinVerified: isPinVerified ?? this.isPinVerified,
      attendantName: attendantName ?? this.attendantName,
      employeeCode: employeeCode ?? this.employeeCode,
      assignedFacility: assignedFacility ?? this.assignedFacility,
      isClockedIn: isClockedIn ?? this.isClockedIn,
      shiftStartTime: shiftStartTime ?? this.shiftStartTime,
      openingCashFloat: openingCashFloat ?? this.openingCashFloat,
      closingCashTotal: closingCashTotal ?? this.closingCashTotal,
      cashCollectedDuringShift: cashCollectedDuringShift ?? this.cashCollectedDuringShift,
      vehiclesProcessedIn: vehiclesProcessedIn ?? this.vehiclesProcessedIn,
      vehiclesProcessedOut: vehiclesProcessedOut ?? this.vehiclesProcessedOut,
      walkInsRegistered: walkInsRegistered ?? this.walkInsRegistered,
      incidentsReported: incidentsReported ?? this.incidentsReported,
    );
  }
}

class ShiftController extends StateNotifier<ShiftState> {
  ShiftController(this._api)
      : super(const ShiftState(
          isPinVerified: false,
          attendantName: 'Alex Mercer (ID: #4092)',
          employeeCode: '1234',
          assignedFacility: 'Grand Central Multi-Level Garage - North Gate',
          isClockedIn: false,
          openingCashFloat: 100.0,
          closingCashTotal: 0.0,
          cashCollectedDuringShift: 245.0,
          vehiclesProcessedIn: 18,
          vehiclesProcessedOut: 12,
          walkInsRegistered: 5,
          incidentsReported: 1,
        ));

  final AuthApi _api;

  /// Shift-start gate, not an auth step - the user already authenticated with
  /// their real account before ever reaching this screen (see AuthController),
  /// and `accessToken` is that same session's token. The backend requires it
  /// (requireAuth runs before PIN verification) - this can never establish a
  /// session on its own, only confirm one that already exists.
  Future<bool> verifyPin(String pin, String accessToken) async {
    try {
      await _api.verifyPin(pin, accessToken);
      state = state.copyWith(isPinVerified: true);
      return true;
    } on AuthException {
      return false;
    }
  }

  void clockIn(double openingFloat) {
    state = state.copyWith(
      isClockedIn: true,
      shiftStartTime: DateTime.now(),
      openingCashFloat: openingFloat,
    );
  }

  void clockOut(double closingCash) {
    state = state.copyWith(
      isClockedIn: false,
      closingCashTotal: closingCash,
    );
  }

  void recordCashPayment(double amount) {
    state = state.copyWith(
      cashCollectedDuringShift: state.cashCollectedDuringShift + amount,
    );
  }

  void incrementEntry() {
    state = state.copyWith(vehiclesProcessedIn: state.vehiclesProcessedIn + 1);
  }

  void incrementExit() {
    state = state.copyWith(vehiclesProcessedOut: state.vehiclesProcessedOut + 1);
  }

  void incrementWalkIn() {
    state = state.copyWith(walkInsRegistered: state.walkInsRegistered + 1);
  }

  void incrementIncident() {
    state = state.copyWith(incidentsReported: state.incidentsReported + 1);
  }

  /// Called when the real account session ends, so the next login requires
  /// the shift PIN again rather than dropping straight into the shift portal.
  void resetForLogout() {
    state = state.copyWith(isPinVerified: false, isClockedIn: false);
  }
}

final shiftControllerProvider = StateNotifierProvider<ShiftController, ShiftState>((ref) {
  return ShiftController(AuthApi());
});
