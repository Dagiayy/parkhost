/// Mirrors backend sessions.service.ts's sessionInclude - the real ParkingSession shape
/// returned by every check-in/walk-in/check-out/list endpoint. No local mock model.
class ParkingSessionFacility {
  final String id;
  final String name;
  final String address;
  final String city;

  ParkingSessionFacility({required this.id, required this.name, required this.address, required this.city});

  factory ParkingSessionFacility.fromJson(Map<String, dynamic> json) => ParkingSessionFacility(
        id: json['id'] as String,
        name: json['name'] as String,
        address: json['address'] as String,
        city: json['city'] as String,
      );
}

class ParkingSessionVehicle {
  final String plateNumber;
  final String vehicleType;

  ParkingSessionVehicle({required this.plateNumber, required this.vehicleType});

  factory ParkingSessionVehicle.fromJson(Map<String, dynamic> json) => ParkingSessionVehicle(
        plateNumber: json['plateNumber'] as String,
        vehicleType: json['vehicleType'] as String,
      );
}

class ParkingSessionBooking {
  final String id;
  final String bookingNumber;
  final String status;

  ParkingSessionBooking({required this.id, required this.bookingNumber, required this.status});

  factory ParkingSessionBooking.fromJson(Map<String, dynamic> json) => ParkingSessionBooking(
        id: json['id'] as String,
        bookingNumber: json['bookingNumber'] as String,
        status: json['status'] as String,
      );
}

class ParkingSession {
  final String id;
  final String? bookingId;
  final String facilityId;
  final String plateNumber;
  final String attendantId;
  final String attendantName;
  final DateTime entryTime;
  final DateTime? exitTime;
  final String? damageNotes;
  final String status; // ACTIVE | CLOSED
  final ParkingSessionFacility? facility;
  final ParkingSessionVehicle? vehicle;
  final ParkingSessionBooking? booking;
  // Only present on the response of a check-out call - the charge for this stay.
  final int? durationMinutes;
  final double? charge;

  ParkingSession({
    required this.id,
    this.bookingId,
    required this.facilityId,
    required this.plateNumber,
    required this.attendantId,
    required this.attendantName,
    required this.entryTime,
    this.exitTime,
    this.damageNotes,
    required this.status,
    this.facility,
    this.vehicle,
    this.booking,
    this.durationMinutes,
    this.charge,
  });

  bool get isReservation => bookingId != null;

  factory ParkingSession.fromJson(Map<String, dynamic> json) => ParkingSession(
        id: json['id'] as String,
        bookingId: json['bookingId'] as String?,
        facilityId: json['facilityId'] as String,
        plateNumber: json['plateNumber'] as String,
        attendantId: json['attendantId'] as String,
        attendantName: (json['attendant'] as Map<String, dynamic>?)?['name'] as String? ?? '',
        entryTime: DateTime.parse(json['entryTime'] as String),
        exitTime: json['exitTime'] != null ? DateTime.parse(json['exitTime'] as String) : null,
        damageNotes: json['damageNotes'] as String?,
        status: json['status'] as String,
        facility: json['facility'] != null ? ParkingSessionFacility.fromJson(json['facility'] as Map<String, dynamic>) : null,
        vehicle: json['vehicle'] != null ? ParkingSessionVehicle.fromJson(json['vehicle'] as Map<String, dynamic>) : null,
        booking: json['booking'] != null ? ParkingSessionBooking.fromJson(json['booking'] as Map<String, dynamic>) : null,
        durationMinutes: json['durationMinutes'] as int?,
        charge: (json['charge'] as num?)?.toDouble(),
      );
}
