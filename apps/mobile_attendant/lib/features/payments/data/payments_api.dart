import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/features/payments/data/payment_models.dart';

class PaymentsApi {
  PaymentsApi(this._client);
  final ApiClient _client;

  /// POST /payments/cash - exactly one of bookingId/sessionId required
  /// (recordCashPaymentSchema's xor refine). Standalone cash recording, distinct from
  /// the paymentMethod passed at checkout - useful for a mid-stay cash collection.
  Future<AttendantPayment> recordCashPayment({String? bookingId, String? sessionId, required double amount, String? description}) async {
    final res = await _client.post<Map<String, dynamic>>('/payments/cash', body: {
      if (bookingId != null) 'bookingId': bookingId,
      if (sessionId != null) 'sessionId': sessionId,
      'amount': amount,
      if (description != null) 'description': description,
    });
    return AttendantPayment.fromJson(res);
  }

  Future<List<AttendantPayment>> listFacilityPayments(String facilityId) async {
    final res = await _client.get<Map<String, dynamic>>('/facilities/$facilityId/payments?pageSize=100');
    return (res['payments'] as List<dynamic>).map((p) => AttendantPayment.fromJson(p as Map<String, dynamic>)).toList();
  }
}

final paymentsApiProvider = Provider<PaymentsApi>((ref) => PaymentsApi(ref.read(apiClientProvider)));
