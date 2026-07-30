import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/features/reports/data/shift_report_model.dart';

class ReportsApi {
  ReportsApi(this._client);
  final ApiClient _client;

  /// GET /reports/shift - defaults to today when no date is given (attendantId
  /// defaults to the caller, req.params.attendantId ?? actor.id).
  Future<ShiftReport> getMyShiftReport({DateTime? date}) async {
    final qs = date != null ? '?date=${date.toIso8601String().substring(0, 10)}' : '';
    final res = await _client.get<Map<String, dynamic>>('/reports/shift$qs');
    return ShiftReport.fromJson(res);
  }
}

final reportsApiProvider = Provider<ReportsApi>((ref) => ReportsApi(ref.read(apiClientProvider)));
