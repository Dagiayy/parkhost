import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:park_spot/core/config/api_config.dart';
import 'package:park_spot/core/device/device_id_storage.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';

class ApiException implements Exception {
  final int status;
  final String message;
  ApiException(this.status, this.message);

  @override
  String toString() => message;
}

/// Authenticated HTTP client for every feature beyond auth itself - login/signup/refresh
/// stay in AuthApi (unauthenticated by definition, that's what establishes the token this
/// client then attaches). Mirrors apps/web's lib/api.ts::apiFetch: attaches the current
/// access token + device headers, and on a 401 tries exactly one silent refresh-and-retry
/// before giving up, so a mid-session token expiry doesn't force a full re-login.
class ApiClient {
  ApiClient(this._ref);
  final Ref _ref;
  final _deviceIdStorage = DeviceIdStorage();

  Future<Map<String, String>> _baseHeaders() async => {
        'Content-Type': 'application/json',
        // Backend's DeviceSession tracking - identifies this device across separate logins.
        'X-Device-Id': await _deviceIdStorage.getOrCreateDeviceId(),
        'X-Device-Type': defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android',
      };

  Future<http.Response> _send(String method, String path, {Object? body, bool isRetry = false}) async {
    final token = _ref.read(authControllerProvider).accessToken;
    final headers = await _baseHeaders();
    if (token != null) headers['Authorization'] = 'Bearer $token';

    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final encodedBody = body != null ? jsonEncode(body) : null;

    http.Response res;
    switch (method) {
      case 'GET':
        res = await http.get(uri, headers: headers);
        break;
      case 'POST':
        res = await http.post(uri, headers: headers, body: encodedBody);
        break;
      case 'PATCH':
        res = await http.patch(uri, headers: headers, body: encodedBody);
        break;
      case 'DELETE':
        res = await http.delete(uri, headers: headers);
        break;
      default:
        throw UnsupportedError('Unsupported method: $method');
    }

    if (res.statusCode == 401 && !isRetry) {
      final refreshed = await _ref.read(authControllerProvider.notifier).refreshAccessToken();
      if (refreshed) {
        return _send(method, path, body: body, isRetry: true);
      }
    }

    return res;
  }

  /// Decodes a successful JSON response, or throws ApiException with the backend's own
  /// error message on failure - same contract as apps/web's apiFetch.
  Future<T> request<T>(String method, String path, {Object? body}) async {
    final res = await _send(method, path, body: body);
    if (res.statusCode < 200 || res.statusCode >= 300) {
      final decoded = _tryDecodeMap(res.body);
      throw ApiException(res.statusCode, decoded?['message'] as String? ?? 'Something went wrong. Please try again.');
    }
    if (res.body.isEmpty) return null as T;
    return jsonDecode(res.body) as T;
  }

  Map<String, dynamic>? _tryDecodeMap(String body) {
    try {
      return jsonDecode(body) as Map<String, dynamic>;
    } catch (_) {
      return null;
    }
  }

  Future<T> get<T>(String path) => request<T>('GET', path);
  Future<T> post<T>(String path, {Object? body}) => request<T>('POST', path, body: body);
  Future<T> patch<T>(String path, {Object? body}) => request<T>('PATCH', path, body: body);
  Future<T> delete<T>(String path) => request<T>('DELETE', path);

  /// Multipart file upload (avatar/document upload etc.) - same auth-header + one-retry-
  /// on-401 contract as [request], but built on [http.MultipartRequest] since the JSON
  /// body path above can't carry raw file bytes.
  Future<T> uploadFile<T>(
    String path, {
    required List<int> bytes,
    required String filename,
    required String fieldName,
    required String contentType,
    bool isRetry = false,
  }) async {
    final token = _ref.read(authControllerProvider).accessToken;
    final headers = await _baseHeaders();
    headers.remove('Content-Type'); // MultipartRequest sets its own multipart/form-data boundary header
    if (token != null) headers['Authorization'] = 'Bearer $token';

    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final request = http.MultipartRequest('POST', uri)
      ..headers.addAll(headers)
      ..files.add(http.MultipartFile.fromBytes(
        fieldName,
        bytes,
        filename: filename,
        contentType: MediaType.parse(contentType),
      ));

    final streamed = await request.send();
    final res = await http.Response.fromStream(streamed);

    if (res.statusCode == 401 && !isRetry) {
      final refreshed = await _ref.read(authControllerProvider.notifier).refreshAccessToken();
      if (refreshed) {
        return uploadFile<T>(path, bytes: bytes, filename: filename, fieldName: fieldName, contentType: contentType, isRetry: true);
      }
    }

    if (res.statusCode < 200 || res.statusCode >= 300) {
      final decoded = _tryDecodeMap(res.body);
      throw ApiException(res.statusCode, decoded?['message'] as String? ?? 'Something went wrong. Please try again.');
    }
    if (res.body.isEmpty) return null as T;
    return jsonDecode(res.body) as T;
  }
}

final apiClientProvider = Provider<ApiClient>((ref) => ApiClient(ref));
