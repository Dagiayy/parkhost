import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/payment/data/receipt_models.dart';

class ReceiptApi {
  ReceiptApi(this._client);
  final ApiClient _client;

  /// Real GET /payments/:paymentId/receipt - driver-scoped to their own booking's
  /// payment (payments.service.ts::assertReceiptAccess), generated lazily on first call.
  Future<Receipt> getByPaymentId(String paymentId) async {
    final res = await _client.get<Map<String, dynamic>>('/payments/$paymentId/receipt');
    return Receipt.fromJson(res);
  }
}

final receiptApiProvider = Provider<ReceiptApi>((ref) => ReceiptApi(ref.read(apiClientProvider)));
