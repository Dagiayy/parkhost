class AuthUser {
  final String id;
  final String name;
  final String email;
  final String role;
  final String? companyId;
  final String? phone;
  final bool phoneVerified;
  final List<String> permissions;
  final String? avatarUrl;
  final String? emergencyContactName;
  final String? emergencyContactPhone;

  AuthUser({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.companyId,
    this.phone,
    this.phoneVerified = false,
    this.permissions = const [],
    this.avatarUrl,
    this.emergencyContactName,
    this.emergencyContactPhone,
  });

  AuthUser copyWith({
    String? name,
    String? phone,
    bool? phoneVerified,
    String? avatarUrl,
    String? emergencyContactName,
    String? emergencyContactPhone,
  }) =>
      AuthUser(
        id: id,
        name: name ?? this.name,
        email: email,
        role: role,
        companyId: companyId,
        phone: phone ?? this.phone,
        phoneVerified: phoneVerified ?? this.phoneVerified,
        permissions: permissions,
        avatarUrl: avatarUrl ?? this.avatarUrl,
        emergencyContactName: emergencyContactName ?? this.emergencyContactName,
        emergencyContactPhone: emergencyContactPhone ?? this.emergencyContactPhone,
      );

  factory AuthUser.fromJson(Map<String, dynamic> json) => AuthUser(
        id: json['id'] as String,
        name: json['name'] as String,
        email: json['email'] as String,
        role: json['role'] as String,
        companyId: json['companyId'] as String?,
        phone: json['phone'] as String?,
        phoneVerified: json['phoneVerifiedAt'] != null,
        // Absent on any cached/stale session shape predating this field - default to
        // empty rather than fail parsing.
        permissions: (json['permissions'] as List<dynamic>?)?.map((e) => e as String).toList() ?? const [],
        avatarUrl: json['avatarUrl'] as String?,
        emergencyContactName: json['emergencyContactName'] as String?,
        emergencyContactPhone: json['emergencyContactPhone'] as String?,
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
