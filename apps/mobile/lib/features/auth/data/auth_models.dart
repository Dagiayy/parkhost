class AuthUser {
  final String id;
  final String name;
  final String email;
  final String role;
  final String? companyId;
  final String? phone;

  AuthUser({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.companyId,
    this.phone,
  });

  factory AuthUser.fromJson(Map<String, dynamic> json) => AuthUser(
        id: json['id'] as String,
        name: json['name'] as String,
        email: json['email'] as String,
        role: json['role'] as String,
        companyId: json['companyId'] as String?,
        phone: json['phone'] as String?,
      );
}

class AuthSession {
  final String accessToken;
  final String refreshToken;
  final AuthUser user;

  AuthSession({required this.accessToken, required this.refreshToken, required this.user});

  factory AuthSession.fromJson(Map<String, dynamic> json) => AuthSession(
        accessToken: json['accessToken'] as String,
        refreshToken: json['refreshToken'] as String,
        user: AuthUser.fromJson(json['user'] as Map<String, dynamic>),
      );
}

class AuthException implements Exception {
  final String message;
  AuthException(this.message);

  @override
  String toString() => message;
}
