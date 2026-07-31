import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/features/auth/data/auth_api.dart';
import 'package:park_spot_attendant/features/auth/data/auth_models.dart';
import 'package:park_spot_attendant/features/facilities/data/facilities_api.dart';
import 'package:park_spot_attendant/features/facilities/data/facility_models.dart';

/// Shift-start gate + this-session's facility selection. There is no backend Shift
/// model (confirmed against schema.prisma) and no "assignedFacility" on User - every
/// real endpoint takes an explicit facilityId, so the attendant picks one here after
/// PIN verification and every other screen reads it from this same state.
class ShiftState {
  final bool isPinVerified;
  final DateTime? shiftStartTime;
  final List<AttendantFacility> facilities;
  final String? selectedFacilityId;
  final bool loadingFacilities;
  final String? facilitiesError;

  const ShiftState({
    required this.isPinVerified,
    this.shiftStartTime,
    this.facilities = const [],
    this.selectedFacilityId,
    this.loadingFacilities = false,
    this.facilitiesError,
  });

  AttendantFacility? get selectedFacility {
    for (final f in facilities) {
      if (f.id == selectedFacilityId) return f;
    }
    return null;
  }

  ShiftState copyWith({
    bool? isPinVerified,
    DateTime? shiftStartTime,
    List<AttendantFacility>? facilities,
    String? selectedFacilityId,
    bool? loadingFacilities,
    String? facilitiesError,
    bool clearFacilitiesError = false,
  }) {
    return ShiftState(
      isPinVerified: isPinVerified ?? this.isPinVerified,
      shiftStartTime: shiftStartTime ?? this.shiftStartTime,
      facilities: facilities ?? this.facilities,
      selectedFacilityId: selectedFacilityId ?? this.selectedFacilityId,
      loadingFacilities: loadingFacilities ?? this.loadingFacilities,
      facilitiesError: clearFacilitiesError ? null : (facilitiesError ?? this.facilitiesError),
    );
  }
}

class ShiftController extends StateNotifier<ShiftState> {
  ShiftController(this._authApi, this._facilitiesApi) : super(const ShiftState(isPinVerified: false));

  final AuthApi _authApi;
  final FacilitiesApi _facilitiesApi;

  /// Shift-start gate, not an auth step - the user already authenticated with their
  /// real account before ever reaching this screen (see AuthController), and
  /// accessToken is that same session's token. The backend requires it (requireAuth
  /// runs before PIN verification) - this can never establish a session on its own,
  /// only confirm one that already exists.
  Future<bool> verifyPin(String pin, String accessToken) async {
    try {
      await _authApi.verifyPin(pin, accessToken);
      state = state.copyWith(isPinVerified: true, shiftStartTime: DateTime.now());
      await loadFacilities();
      return true;
    } on AuthException {
      return false;
    }
  }

  Future<void> loadFacilities() async {
    state = state.copyWith(loadingFacilities: true, clearFacilitiesError: true);
    try {
      final facilities = await _facilitiesApi.listMyFacilities();
      state = state.copyWith(
        facilities: facilities,
        loadingFacilities: false,
        selectedFacilityId: state.selectedFacilityId ?? (facilities.length == 1 ? facilities.first.id : null),
      );
    } catch (err) {
      state = state.copyWith(loadingFacilities: false, facilitiesError: err.toString());
    }
  }

  void selectFacility(String facilityId) {
    state = state.copyWith(selectedFacilityId: facilityId);
  }

  void clearFacilitySelection() {
    state = ShiftState(
      isPinVerified: state.isPinVerified,
      shiftStartTime: state.shiftStartTime,
      facilities: state.facilities,
    );
  }

  /// Called when the real account session ends, so the next login requires the shift
  /// PIN again rather than dropping straight into the shift portal.
  void resetForLogout() {
    state = const ShiftState(isPinVerified: false);
  }
}

final shiftControllerProvider = StateNotifierProvider<ShiftController, ShiftState>((ref) {
  return ShiftController(AuthApi(), ref.read(facilitiesApiProvider));
});
