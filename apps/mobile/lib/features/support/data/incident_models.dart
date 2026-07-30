/// Real IncidentType enum - matches schema.prisma exactly (same 10 values used by the
/// Attendant App's Incidents screen this session).
enum IncidentType {
  reservedSpaceUnavailable,
  locationClosed,
  incorrectCharge,
  paymentCompletedBookingNotConfirmed,
  vehicleDamage,
  overstayDisagreement,
  staffBehavior,
  wrongLocationInfo,
  securityConcern,
  generalDispute,
}

extension IncidentTypeWire on IncidentType {
  String get wireValue => switch (this) {
        IncidentType.reservedSpaceUnavailable => 'RESERVED_SPACE_UNAVAILABLE',
        IncidentType.locationClosed => 'LOCATION_CLOSED',
        IncidentType.incorrectCharge => 'INCORRECT_CHARGE',
        IncidentType.paymentCompletedBookingNotConfirmed => 'PAYMENT_COMPLETED_BOOKING_NOT_CONFIRMED',
        IncidentType.vehicleDamage => 'VEHICLE_DAMAGE',
        IncidentType.overstayDisagreement => 'OVERSTAY_DISAGREEMENT',
        IncidentType.staffBehavior => 'STAFF_BEHAVIOR',
        IncidentType.wrongLocationInfo => 'WRONG_LOCATION_INFO',
        IncidentType.securityConcern => 'SECURITY_CONCERN',
        IncidentType.generalDispute => 'GENERAL_DISPUTE',
      };

  String get label => switch (this) {
        IncidentType.reservedSpaceUnavailable => 'Reserved space unavailable',
        IncidentType.locationClosed => 'Parking location closed',
        IncidentType.incorrectCharge => 'Incorrect charge',
        IncidentType.paymentCompletedBookingNotConfirmed => 'Payment completed, booking not confirmed',
        IncidentType.vehicleDamage => 'Vehicle damage',
        IncidentType.overstayDisagreement => 'Overstay disagreement',
        IncidentType.staffBehavior => 'Staff behavior',
        IncidentType.wrongLocationInfo => 'Wrong location information',
        IncidentType.securityConcern => 'Security concern',
        IncidentType.generalDispute => 'General dispute / other',
      };
}

class DriverIncident {
  final String id;
  final IncidentType type;
  final String notes;
  final String status;
  final DateTime createdAt;

  DriverIncident({required this.id, required this.type, required this.notes, required this.status, required this.createdAt});

  factory DriverIncident.fromJson(Map<String, dynamic> json) => DriverIncident(
        id: json['id'] as String,
        type: IncidentType.values.firstWhere((t) => t.wireValue == json['type'], orElse: () => IncidentType.generalDispute),
        notes: json['notes'] as String,
        status: json['status'] as String,
        createdAt: DateTime.parse(json['createdAt'] as String),
      );
}
