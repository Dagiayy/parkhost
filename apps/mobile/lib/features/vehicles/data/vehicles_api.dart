import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/vehicles/data/vehicle_models.dart';

class VehiclesApi {
  VehiclesApi(this._client);
  final ApiClient _client;

  Future<List<Vehicle>> list() async {
    final res = await _client.get<Map<String, dynamic>>('/vehicles');
    return (res['vehicles'] as List<dynamic>).map((v) => Vehicle.fromJson(v as Map<String, dynamic>)).toList();
  }

  Future<Vehicle> create({
    required String plateNumber,
    required VehicleType vehicleType,
    String? model,
    String? color,
    bool isDefault = false,
  }) async {
    final res = await _client.post<Map<String, dynamic>>('/vehicles', body: {
      'plateNumber': plateNumber,
      'vehicleType': vehicleType.wireValue,
      if (model != null && model.isNotEmpty) 'model': model,
      if (color != null && color.isNotEmpty) 'color': color,
      'isDefault': isDefault,
    });
    return Vehicle.fromJson(res['vehicle'] as Map<String, dynamic>);
  }

  Future<Vehicle> update(String id, {String? plateNumber, VehicleType? vehicleType, String? model, String? color}) async {
    final res = await _client.patch<Map<String, dynamic>>('/vehicles/$id', body: {
      if (plateNumber != null) 'plateNumber': plateNumber,
      if (vehicleType != null) 'vehicleType': vehicleType.wireValue,
      if (model != null) 'model': model,
      if (color != null) 'color': color,
    });
    return Vehicle.fromJson(res['vehicle'] as Map<String, dynamic>);
  }

  Future<void> delete(String id) => _client.delete<void>('/vehicles/$id');

  Future<Vehicle> setDefault(String id) async {
    final res = await _client.patch<Map<String, dynamic>>('/vehicles/$id/default');
    return Vehicle.fromJson(res['vehicle'] as Map<String, dynamic>);
  }
}

final vehiclesApiProvider = Provider<VehiclesApi>((ref) => VehiclesApi(ref.read(apiClientProvider)));
