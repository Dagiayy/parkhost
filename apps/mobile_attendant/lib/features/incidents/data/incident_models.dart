/// Real IncidentType enum - matches backend schema.prisma exactly (10 values). The
/// mock this replaced used a fictional 5-value list that doesn't exist server-side.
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
}

IncidentType incidentTypeFromWire(String value) =>
    IncidentType.values.firstWhere((t) => t.wireValue == value, orElse: () => IncidentType.generalDispute);

class AttendantIncident {
  final String id;
  final IncidentType type;
  final String notes;
  final String status; // OPEN | ASSIGNED | IN_REVIEW | ESCALATED | RESOLVED | REOPENED
  final String? resolutionNotes;
  final DateTime createdAt;
  final String? facilityName;

  AttendantIncident({
    required this.id,
    required this.type,
    required this.notes,
    required this.status,
    this.resolutionNotes,
    required this.createdAt,
    this.facilityName,
  });

  factory AttendantIncident.fromJson(Map<String, dynamic> json) => AttendantIncident(
        id: json['id'] as String,
        type: incidentTypeFromWire(json['type'] as String),
        notes: json['notes'] as String,
        status: json['status'] as String,
        resolutionNotes: json['resolutionNotes'] as String?,
        createdAt: DateTime.parse(json['createdAt'] as String),
        facilityName: (json['facility'] as Map<String, dynamic>?)?['name'] as String?,
      );
}
