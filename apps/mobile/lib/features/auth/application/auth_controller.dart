import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/features/auth/data/auth_api.dart';
import 'package:park_spot/features/auth/data/auth_models.dart';
import 'package:park_spot/features/auth/data/token_storage.dart';
import 'package:park_spot/features/auth/application/auth_state.dart';

class AuthController extends StateNotifier<AuthState> {
  AuthController(this._api, this._storage) : super(const AuthState.loading()) {
    _tryAutoLogin();
  }

  final AuthApi _api;
  final TokenStorage _storage;

  Future<void> _tryAutoLogin() async {
    final refreshToken = await _storage.readRefreshToken();
    if (refreshToken == null) {
      state = const AuthState.unauthenticated();
      return;
    }
    try {
      final session = await _api.refresh(refreshToken);
      await _storage.saveRefreshToken(session.refreshToken);
      state = AuthState.authenticated(session.user, session.accessToken);
    } catch (_) {
      await _storage.clear();
      state = const AuthState.unauthenticated();
    }
  }

  Future<void> login(String email, String password) async {
    state = const AuthState.loading();
    try {
      final session = await _api.login(email, password);
      await _storage.saveRefreshToken(session.refreshToken);
      state = AuthState.authenticated(session.user, session.accessToken);
    } on AuthException catch (e) {
      state = AuthState.unauthenticated(error: e.message);
    }
  }

  Future<void> signup({
    required String name,
    required String email,
    required String password,
    String? phone,
  }) async {
    state = const AuthState.loading();
    try {
      final session = await _api.signupDriver(name: name, email: email, password: password, phone: phone);
      await _storage.saveRefreshToken(session.refreshToken);
      state = AuthState.authenticated(session.user, session.accessToken);
    } on AuthException catch (e) {
      state = AuthState.unauthenticated(error: e.message);
    }
  }

  Future<void> logout() async {
    final refreshToken = await _storage.readRefreshToken();
    if (refreshToken != null) {
      await _api.logout(refreshToken).catchError((_) {});
    }
    await _storage.clear();
    state = const AuthState.unauthenticated();
  }
}

final authControllerProvider = StateNotifierProvider<AuthController, AuthState>((ref) {
  return AuthController(AuthApi(), TokenStorage());
});
