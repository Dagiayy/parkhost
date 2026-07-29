import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/features/auth/data/auth_api.dart';
import 'package:park_spot_attendant/features/auth/data/auth_models.dart';
import 'package:park_spot_attendant/features/auth/data/token_storage.dart';
import 'package:park_spot_attendant/features/auth/application/auth_state.dart';

const _wrongAppMessage = 'This account is not a gate attendant account. Use the ParkSpot driver app or web dashboard instead.';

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
      if (session.user.role != 'ONFIELD_ATTENDANT') {
        await _storage.clear();
        state = const AuthState.unauthenticated(error: _wrongAppMessage);
        return;
      }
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
  /// (or a role no longer matching this app) it signs the user out, same as
  /// _tryAutoLogin's failure path.
  Future<bool> refreshAccessToken() async {
    final refreshToken = await _storage.readRefreshToken();
    if (refreshToken == null) {
      state = const AuthState.unauthenticated();
      return false;
    }
    try {
      final session = await _api.refresh(refreshToken);
      if (session.user.role != 'ONFIELD_ATTENDANT') {
        await _storage.clear();
        state = const AuthState.unauthenticated(error: _wrongAppMessage);
        return false;
      }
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
      // This device is a shared, on-field gate terminal - only gate attendant
      // accounts may ever hold a session on it, regardless of what other
      // credentials someone tries here.
      if (session.user.role != 'ONFIELD_ATTENDANT') {
        state = const AuthState.unauthenticated(error: _wrongAppMessage);
        return;
      }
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
