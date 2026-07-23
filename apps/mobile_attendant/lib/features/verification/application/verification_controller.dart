import 'package:flutter_riverpod/flutter_riverpod.dart';

class BookingReservation {
  final String bookingCode;
  final String driverName;
  final String driverPhone;
  final String plateNumber;
  final String vehicleType;
  final String spaceType; // VIP, EV Charging, Standard
  final DateTime startTime;
  final DateTime endTime;
  final String facilityName;
  final String status; // 'valid', 'expired', 'already_used', 'mismatch'
  final String? mismatchReason;
  final double amountPaid;

  BookingReservation({
    required this.bookingCode,
    required this.driverName,
    required this.driverPhone,
    required this.plateNumber,
    required this.vehicleType,
    required this.spaceType,
    required this.startTime,
    required this.endTime,
    required this.facilityName,
    required this.status,
    this.mismatchReason,
    required this.amountPaid,
  });
}

class ParkedSession {
  final String sessionId;
  final String plateNumber;
  final String bookingCode;
  final String driverName;
  final String vehicleType;
  final String category; // 'reserved' or 'walk_in'
  final DateTime entryTime;
  final String? damageNote;
  final bool hasDamagePhoto;
  final String spaceNumber;
  final double hourlyRate;
  final bool isPaid;

  ParkedSession({
    required this.sessionId,
    required this.plateNumber,
    required this.bookingCode,
    required this.driverName,
    required this.vehicleType,
    required this.category,
    required this.entryTime,
    this.damageNote,
    this.hasDamagePhoto = false,
    required this.spaceNumber,
    this.hourlyRate = 5.0,
    this.isPaid = false,
  });
}

class IncidentReport {
  final String id;
  final String type; // 'Space Unavailable', 'Vehicle Damage', 'Customer Dispute', 'Suspicious Activity'
  final String description;
  final String severity; // 'low', 'medium', 'critical'
  final DateTime timestamp;
  final bool isEscalated;
  final String status; // 'Open', 'Under Review', 'Resolved'

  IncidentReport({
    required this.id,
    required this.type,
    required this.description,
    required this.severity,
    required this.timestamp,
    required this.isEscalated,
    required this.status,
  });
}

class VerificationState {
  final List<BookingReservation> mockReservations;
  final List<ParkedSession> activeSessions;
  final List<IncidentReport> incidents;
  final BookingReservation? lastVerifiedReservation;
  final String? verificationError;

  // Capacity Stats
  final int totalCapacity;
  final int reservedCapacity;
  final int reservedOccupied;
  final int walkInCapacity;
  final int walkInOccupied;
  final int blockedSpaces;

  // Arrival Pipeline (Next 30-60 mins)
  final List<Map<String, dynamic>> upcomingArrivals;

  const VerificationState({
    required this.mockReservations,
    required this.activeSessions,
    required this.incidents,
    this.lastVerifiedReservation,
    this.verificationError,
    required this.totalCapacity,
    required this.reservedCapacity,
    required this.reservedOccupied,
    required this.walkInCapacity,
    required this.walkInOccupied,
    required this.blockedSpaces,
    required this.upcomingArrivals,
  });

  VerificationState copyWith({
    List<BookingReservation>? mockReservations,
    List<ParkedSession>? activeSessions,
    List<IncidentReport>? incidents,
    BookingReservation? lastVerifiedReservation,
    String? verificationError,
    int? totalCapacity,
    int? reservedCapacity,
    int? reservedOccupied,
    int? walkInCapacity,
    int? walkInOccupied,
    int? blockedSpaces,
    List<Map<String, dynamic>>? upcomingArrivals,
  }) {
    return VerificationState(
      mockReservations: mockReservations ?? this.mockReservations,
      activeSessions: activeSessions ?? this.activeSessions,
      incidents: incidents ?? this.incidents,
      lastVerifiedReservation: lastVerifiedReservation,
      verificationError: verificationError,
      totalCapacity: totalCapacity ?? this.totalCapacity,
      reservedCapacity: reservedCapacity ?? this.reservedCapacity,
      reservedOccupied: reservedOccupied ?? this.reservedOccupied,
      walkInCapacity: walkInCapacity ?? this.walkInCapacity,
      walkInOccupied: walkInOccupied ?? this.walkInOccupied,
      blockedSpaces: blockedSpaces ?? this.blockedSpaces,
      upcomingArrivals: upcomingArrivals ?? this.upcomingArrivals,
    );
  }
}

class VerificationController extends StateNotifier<VerificationState> {
  VerificationController()
      : super(VerificationState(
          mockReservations: [
            BookingReservation(
              bookingCode: 'PS-8921',
              driverName: 'Sarah Connor',
              driverPhone: '+1 555-0192',
              plateNumber: 'KBC-492A',
              vehicleType: 'SUV / Crossover',
              spaceType: 'EV Charging Bay',
              startTime: DateTime.now().subtract(const Duration(minutes: 15)),
              endTime: DateTime.now().add(const Duration(hours: 3)),
              facilityName: 'Grand Central Multi-Level Garage - North Gate',
              status: 'valid',
              amountPaid: 15.00,
            ),
            BookingReservation(
              bookingCode: 'PS-3104',
              driverName: 'John Wick',
              driverPhone: '+1 555-8821',
              plateNumber: 'BABY-YAGA',
              vehicleType: 'Sedan',
              spaceType: 'VIP Premium Space',
              startTime: DateTime.now().subtract(const Duration(hours: 4)),
              endTime: DateTime.now().subtract(const Duration(hours: 1)),
              facilityName: 'Grand Central Multi-Level Garage - North Gate',
              status: 'expired',
              mismatchReason: 'Reservation expired 60 minutes ago.',
              amountPaid: 20.00,
            ),
            BookingReservation(
              bookingCode: 'PS-4411',
              driverName: 'Marcus Vance',
              driverPhone: '+1 555-4019',
              plateNumber: 'XYZ-7788',
              vehicleType: 'Truck',
              spaceType: 'Standard Space',
              startTime: DateTime.now(),
              endTime: DateTime.now().add(const Duration(hours: 2)),
              facilityName: 'Downtown West Lot B',
              status: 'mismatch',
              mismatchReason: 'Booking belongs to Downtown West Lot B (Wrong Facility).',
              amountPaid: 10.00,
            ),
          ],
          activeSessions: [
            ParkedSession(
              sessionId: 'SESS-101',
              plateNumber: 'KBC-492A',
              bookingCode: 'PS-8921',
              driverName: 'Sarah Connor',
              vehicleType: 'SUV',
              category: 'reserved',
              entryTime: DateTime.now().subtract(const Duration(hours: 1, minutes: 45)),
              spaceNumber: 'A-14',
              hourlyRate: 6.0,
              isPaid: true,
            ),
            ParkedSession(
              sessionId: 'SESS-102',
              plateNumber: 'WALK-8812',
              bookingCode: 'WALKIN-90',
              driverName: 'Walk-In Driver',
              vehicleType: 'Sedan',
              category: 'walk_in',
              entryTime: DateTime.now().subtract(const Duration(minutes: 50)),
              damageNote: 'Minor scratch on rear right bumper',
              hasDamagePhoto: true,
              spaceNumber: 'W-03',
              hourlyRate: 5.0,
              isPaid: false,
            ),
          ],
          incidents: [
            IncidentReport(
              id: 'INC-701',
              type: 'Vehicle Damage',
              description: 'Customer reported door dent from adjacent pillar at Spot A-12',
              severity: 'medium',
              timestamp: DateTime.now().subtract(const Duration(hours: 2)),
              isEscalated: true,
              status: 'Under Review',
            ),
          ],
          totalCapacity: 100,
          reservedCapacity: 60,
          reservedOccupied: 42,
          walkInCapacity: 40,
          walkInOccupied: 31,
          blockedSpaces: 3,
          upcomingArrivals: [
            {
              'name': 'David Miller',
              'plate': 'KCD-1122',
              'time': 'In 12 mins',
              'space': 'EV Charging B-04',
              'code': 'PS-9912',
            },
            {
              'name': 'Elena Rostova',
              'plate': 'LUX-9090',
              'time': 'In 28 mins',
              'space': 'VIP Spot A-01',
              'code': 'PS-9988',
            },
            {
              'name': 'James Bond',
              'plate': '007-DB5',
              'time': 'In 45 mins',
              'space': 'Standard Spot C-19',
              'code': 'PS-0007',
            },
          ],
        ));

  BookingReservation? searchBooking(String query) {
    final cleanQuery = query.trim().toUpperCase();
    final match = state.mockReservations.firstWhere(
      (r) =>
          r.bookingCode.toUpperCase() == cleanQuery ||
          r.plateNumber.toUpperCase() == cleanQuery ||
          r.driverPhone.contains(cleanQuery),
      orElse: () => BookingReservation(
        bookingCode: cleanQuery,
        driverName: 'Unknown',
        driverPhone: 'N/A',
        plateNumber: cleanQuery,
        vehicleType: 'Standard',
        spaceType: 'Standard',
        startTime: DateTime.now(),
        endTime: DateTime.now(),
        facilityName: 'Grand Central',
        status: 'not_found',
        mismatchReason: 'No active booking found matching "$query".',
        amountPaid: 0,
      ),
    );

    state = state.copyWith(lastVerifiedReservation: match);
    return match;
  }

  void openSessionForReservation(BookingReservation booking) {
    final newSession = ParkedSession(
      sessionId: 'SESS-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
      plateNumber: booking.plateNumber,
      bookingCode: booking.bookingCode,
      driverName: booking.driverName,
      vehicleType: booking.vehicleType,
      category: 'reserved',
      entryTime: DateTime.now(),
      spaceNumber: 'A-${(state.reservedOccupied + 1)}',
      isPaid: true,
    );

    state = state.copyWith(
      activeSessions: [newSession, ...state.activeSessions],
      reservedOccupied: state.reservedOccupied + 1,
    );
  }

  ParkedSession registerWalkInSession({
    required String plateNumber,
    required String vehicleType,
    String? damageNote,
    bool hasPhoto = false,
  }) {
    final newSession = ParkedSession(
      sessionId: 'SESS-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
      plateNumber: plateNumber.toUpperCase(),
      bookingCode: 'W-${DateTime.now().millisecondsSinceEpoch.toString().substring(8)}',
      driverName: 'Walk-In Customer',
      vehicleType: vehicleType,
      category: 'walk_in',
      entryTime: DateTime.now(),
      damageNote: damageNote,
      hasDamagePhoto: hasPhoto,
      spaceNumber: 'W-${(state.walkInOccupied + 1)}',
      hourlyRate: 5.0,
      isPaid: false,
    );

    state = state.copyWith(
      activeSessions: [newSession, ...state.activeSessions],
      walkInOccupied: state.walkInOccupied + 1,
    );
    return newSession;
  }

  void closeSession(ParkedSession session) {
    final updatedSessions = state.activeSessions.where((s) => s.sessionId != session.sessionId).toList();
    final isWalkIn = session.category == 'walk_in';

    state = state.copyWith(
      activeSessions: updatedSessions,
      walkInOccupied: isWalkIn ? (state.walkInOccupied - 1).clamp(0, 100) : state.walkInOccupied,
      reservedOccupied: !isWalkIn ? (state.reservedOccupied - 1).clamp(0, 100) : state.reservedOccupied,
    );
  }

  void reportIncident({
    required String type,
    required String description,
    required String severity,
    required bool isEscalated,
  }) {
    final incident = IncidentReport(
      id: 'INC-${DateTime.now().millisecondsSinceEpoch.toString().substring(8)}',
      type: type,
      description: description,
      severity: severity,
      timestamp: DateTime.now(),
      isEscalated: isEscalated,
      status: 'Open',
    );

    state = state.copyWith(
      incidents: [incident, ...state.incidents],
    );
  }

  void toggleBlockSpace() {
    state = state.copyWith(blockedSpaces: state.blockedSpaces + 1);
  }
}

final verificationControllerProvider =
    StateNotifierProvider<VerificationController, VerificationState>((ref) {
  return VerificationController();
});
