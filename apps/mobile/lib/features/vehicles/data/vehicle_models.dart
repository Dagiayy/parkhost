/// Real VehicleType enum - matches schema.prisma exactly.
enum VehicleType { motorcycle, smallCar, sedan, suv, minibus, delivery }

extension VehicleTypeWire on VehicleType {
  String get wireValue => switch (this) {
        VehicleType.motorcycle => 'MOTORCYCLE',
        VehicleType.smallCar => 'SMALL_CAR',
        VehicleType.sedan => 'SEDAN',
        VehicleType.suv => 'SUV',
        VehicleType.minibus => 'MINIBUS',
        VehicleType.delivery => 'DELIVERY',
      };

  String get label => switch (this) {
        VehicleType.motorcycle => 'Motorcycle',
        VehicleType.smallCar => 'Small Car',
        VehicleType.sedan => 'Sedan',
        VehicleType.suv => 'SUV',
        VehicleType.minibus => 'Minibus',
        VehicleType.delivery => 'Delivery Vehicle',
      };
}

VehicleType vehicleTypeFromWire(String value) =>
    VehicleType.values.firstWhere((t) => t.wireValue == value, orElse: () => VehicleType.sedan);

/// Matches VehicleVerificationStatus in schema.prisma. Self-declared PENDING at
/// creation - there is no admin review flow yet, so VERIFIED/REJECTED are display-only
/// states this app never sets itself.
enum VehicleVerificationStatus { pending, verified, rejected }

extension VehicleVerificationStatusWire on VehicleVerificationStatus {
  String get label => switch (this) {
        VehicleVerificationStatus.pending => 'Pending Verification',
        VehicleVerificationStatus.verified => 'Verified',
        VehicleVerificationStatus.rejected => 'Verification Rejected',
      };
}

VehicleVerificationStatus vehicleVerificationStatusFromWire(String? value) => switch (value) {
      'VERIFIED' => VehicleVerificationStatus.verified,
      'REJECTED' => VehicleVerificationStatus.rejected,
      _ => VehicleVerificationStatus.pending,
    };

class Vehicle {
  final String id;
  final String plateNumber;
  final VehicleType vehicleType;
  final String? model;
  final String? color;
  final VehicleVerificationStatus verificationStatus;
  final bool isDefault;

  Vehicle({
    required this.id,
    required this.plateNumber,
    required this.vehicleType,
    this.model,
    this.color,
    this.verificationStatus = VehicleVerificationStatus.pending,
    required this.isDefault,
  });

  factory Vehicle.fromJson(Map<String, dynamic> json) => Vehicle(
        id: json['id'] as String,
        plateNumber: json['plateNumber'] as String,
        vehicleType: vehicleTypeFromWire(json['vehicleType'] as String),
        model: json['model'] as String?,
        color: json['color'] as String?,
        verificationStatus: vehicleVerificationStatusFromWire(json['verificationStatus'] as String?),
        isDefault: json['isDefault'] as bool? ?? false,
      );
}
