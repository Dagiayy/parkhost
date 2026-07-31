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

  /// On-demand version of the same refresh path _tryAutoLogin takes at startup -
  /// ApiClient calls this after a 401 to silently exchange the stored refresh token for
  /// a fresh access token and retry, instead of bouncing the user to the login screen
  /// for a mid-session token expiry. Returns whether the refresh succeeded; on failure
  /// it signs the user out (the refresh token itself is gone/invalid), same as
  /// _tryAutoLogin's failure path.
  Future<bool> refreshAccessToken() async {
    final refreshToken = await _storage.readRefreshToken();
    if (refreshToken == null) {
      state = const AuthState.unauthenticated();
      return false;
    }
    try {
      final session = await _api.refresh(refreshToken);
      await _storage.saveRefreshToken(session.refreshToken);
      state = AuthState.authenticated(session.user, session.accessToken);
      return true;
    } catch (_) {
      await _storage.clear();
      state = const AuthState.unauthenticated();
      return false;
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

  /// Merges a freshly-fetched/updated AuthUser into state - used after PATCH /auth/me
  /// or a successful phone-OTP verify, so the UI reflects the change immediately
  /// without a full token refresh.
  void setUser(AuthUser user) {
    final current = state;
    if (current.status == AuthStatus.authenticated && current.accessToken != null) {
      state = AuthState.authenticated(user, current.accessToken!);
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
