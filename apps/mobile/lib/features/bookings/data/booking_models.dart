/// Real BookingStatus enum - matches schema.prisma exactly. No local invented statuses
/// like the old mock's "Active"/"Upcoming" - these are the only real values.
enum BookingStatus { pendingPayment, confirmed, checkedIn, completed, cancelled, expired, noShow, disputed, refunded }

BookingStatus bookingStatusFromWire(String value) => switch (value) {
      'PENDING_PAYMENT' => BookingStatus.pendingPayment,
      'CONFIRMED' => BookingStatus.confirmed,
      'CHECKED_IN' => BookingStatus.checkedIn,
      'COMPLETED' => BookingStatus.completed,
      'CANCELLED' => BookingStatus.cancelled,
      'EXPIRED' => BookingStatus.expired,
      'NO_SHOW' => BookingStatus.noShow,
      'DISPUTED' => BookingStatus.disputed,
      'REFUNDED' => BookingStatus.refunded,
      _ => BookingStatus.pendingPayment,
    };

class BookingFacility {
  final String id;
  final String name;
  final String city;
  final String? address;

  BookingFacility({required this.id, required this.name, required this.city, this.address});

  factory BookingFacility.fromJson(Map<String, dynamic> json) =>
      BookingFacility(id: json['id'] as String, name: json['name'] as String, city: json['city'] as String, address: json['address'] as String?);
}

class BookingVehicle {
  final String id;
  final String plateNumber;
  final String vehicleType;

  BookingVehicle({required this.id, required this.plateNumber, required this.vehicleType});

  factory BookingVehicle.fromJson(Map<String, dynamic> json) =>
      BookingVehicle(id: json['id'] as String, plateNumber: json['plateNumber'] as String, vehicleType: json['vehicleType'] as String);
}

class Booking {
  final String id;
  final String bookingNumber;
  final DateTime startTime;
  final DateTime endTime;
  final int durationMinutes;
  final double subtotal;
  final double serviceFee;
  final double bookingFee;
  final double deposit;
  final double total;
  final BookingStatus status;
  final String? qrCode;
  final String? numericCode;
  final int gracePeriodMinutes;
  final DateTime? checkedInAt;
  final DateTime? checkedOutAt;
  final DateTime? cancelledAt;
  final String? cancellationReason;
  final DateTime createdAt;
  final BookingFacility? facility;
  final BookingVehicle? vehicle;
  final String? paymentId;

  Booking({
    required this.id,
    required this.bookingNumber,
    required this.startTime,
    required this.endTime,
    required this.durationMinutes,
    required this.subtotal,
    required this.serviceFee,
    required this.bookingFee,
    required this.deposit,
    required this.total,
    required this.status,
    this.qrCode,
    this.numericCode,
    required this.gracePeriodMinutes,
    this.checkedInAt,
    this.checkedOutAt,
    this.cancelledAt,
    this.cancellationReason,
    required this.createdAt,
    this.facility,
    this.vehicle,
    this.paymentId,
  });

  factory Booking.fromJson(Map<String, dynamic> json) => Booking(
        id: json['id'] as String,
        bookingNumber: json['bookingNumber'] as String,
        startTime: DateTime.parse(json['startTime'] as String),
        endTime: DateTime.parse(json['endTime'] as String),
        durationMinutes: json['durationMinutes'] as int,
        subtotal: double.parse(json['subtotal'].toString()),
        serviceFee: double.parse((json['serviceFee'] ?? 0).toString()),
        bookingFee: double.parse((json['bookingFee'] ?? 0).toString()),
        deposit: double.parse((json['deposit'] ?? 0).toString()),
        total: double.parse(json['total'].toString()),
        status: bookingStatusFromWire(json['status'] as String),
        qrCode: json['qrCode'] as String?,
        numericCode: json['numericCode'] as String?,
        gracePeriodMinutes: json['gracePeriodMinutes'] as int? ?? 30,
        checkedInAt: json['checkedInAt'] != null ? DateTime.parse(json['checkedInAt'] as String) : null,
        checkedOutAt: json['checkedOutAt'] != null ? DateTime.parse(json['checkedOutAt'] as String) : null,
        cancelledAt: json['cancelledAt'] != null ? DateTime.parse(json['cancelledAt'] as String) : null,
        cancellationReason: json['cancellationReason'] as String?,
        createdAt: DateTime.parse(json['createdAt'] as String),
        facility: json['facility'] != null ? BookingFacility.fromJson(json['facility'] as Map<String, dynamic>) : null,
        vehicle: json['vehicle'] != null ? BookingVehicle.fromJson(json['vehicle'] as Map<String, dynamic>) : null,
        paymentId: (json['payments'] as List<dynamic>?)?.isNotEmpty == true ? (json['payments'] as List<dynamic>).first['id'] as String? : null,
      );
}
