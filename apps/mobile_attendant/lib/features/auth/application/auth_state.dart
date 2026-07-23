import 'package:park_spot_attendant/features/auth/data/auth_models.dart';

enum AuthStatus { loading, authenticated, unauthenticated }

class AuthState {
  final AuthStatus status;
  final AuthUser? user;
  final String? accessToken;
  final String? error;

  const AuthState({required this.status, this.user, this.accessToken, this.error});

  const AuthState.loading() : this(status: AuthStatus.loading);
  const AuthState.unauthenticated({String? error}) : this(status: AuthStatus.unauthenticated, error: error);
  const AuthState.authenticated(AuthUser user, String accessToken)
      : this(status: AuthStatus.authenticated, user: user, accessToken: accessToken);
}
