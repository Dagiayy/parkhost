class Receipt {
  final String id;
  final String receiptNumber;
  final double amount;
  final String currency;
  final String method;
  final String facilityName;
  final String vehiclePlate;
  final DateTime timestamp;

  Receipt({
    required this.id,
    required this.receiptNumber,
    required this.amount,
    required this.currency,
    required this.method,
    required this.facilityName,
    required this.vehiclePlate,
    required this.timestamp,
  });

  factory Receipt.fromJson(Map<String, dynamic> json) {
    final metadata = json['metadata'] as Map<String, dynamic>;
    return Receipt(
      id: json['id'] as String,
      receiptNumber: json['receiptNumber'] as String,
      amount: double.parse(metadata['amount'].toString()),
      currency: metadata['currency'] as String? ?? 'ETB',
      method: metadata['method'] as String,
      facilityName: metadata['facilityName'] as String,
      vehiclePlate: metadata['vehiclePlate'] as String,
      timestamp: DateTime.parse(metadata['timestamp'] as String),
    );
  }
}
