class AttendantPayment {
  final String id;
  final String? bookingId;
  final String? sessionId;
  final String method; // MOBILE_MONEY | BANK | CASH
  final double amount;
  final String status; // PENDING | SUCCESSFUL | FAILED | REFUNDED
  final DateTime createdAt;
  final String? recordedByName;
  final String? bookingNumber;
  final String? plateNumber;

  AttendantPayment({
    required this.id,
    this.bookingId,
    this.sessionId,
    required this.method,
    required this.amount,
    required this.status,
    required this.createdAt,
    this.recordedByName,
    this.bookingNumber,
    this.plateNumber,
  });

  factory AttendantPayment.fromJson(Map<String, dynamic> json) => AttendantPayment(
        id: json['id'] as String,
        bookingId: json['bookingId'] as String?,
        sessionId: json['sessionId'] as String?,
        method: json['method'] as String,
        amount: double.parse(json['amount'].toString()),
        status: json['status'] as String,
        createdAt: DateTime.parse(json['createdAt'] as String),
        recordedByName: (json['recordedBy'] as Map<String, dynamic>?)?['name'] as String?,
        bookingNumber: (json['booking'] as Map<String, dynamic>?)?['bookingNumber'] as String?,
        plateNumber: (json['session'] as Map<String, dynamic>?)?['plateNumber'] as String?,
      );
}
