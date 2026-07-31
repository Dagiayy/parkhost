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

class Vehicle {
  final String id;
  final String plateNumber;
  final VehicleType vehicleType;
  final bool isDefault;

  Vehicle({required this.id, required this.plateNumber, required this.vehicleType, required this.isDefault});

  factory Vehicle.fromJson(Map<String, dynamic> json) => Vehicle(
        id: json['id'] as String,
        plateNumber: json['plateNumber'] as String,
        vehicleType: vehicleTypeFromWire(json['vehicleType'] as String),
        isDefault: json['isDefault'] as bool? ?? false,
      );
}
