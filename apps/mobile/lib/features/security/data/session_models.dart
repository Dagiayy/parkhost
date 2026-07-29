class DeviceSession {
  final String id;
  final String deviceId;
  final String deviceType;
  final DateTime lastLoginAt;
  final DateTime tokenExpiresAt;
  final bool isRevoked;
  final String? userAgent;
  final String? ip;

  DeviceSession({
    required this.id,
    required this.deviceId,
    required this.deviceType,
    required this.lastLoginAt,
    required this.tokenExpiresAt,
    required this.isRevoked,
    this.userAgent,
    this.ip,
  });

  factory DeviceSession.fromJson(Map<String, dynamic> json) => DeviceSession(
        id: json['id'] as String,
        deviceId: json['deviceId'] as String,
        deviceType: json['deviceType'] as String,
        lastLoginAt: DateTime.parse(json['lastLoginAt'] as String),
        tokenExpiresAt: DateTime.parse(json['tokenExpiresAt'] as String),
        isRevoked: json['isRevoked'] as bool,
        userAgent: json['userAgent'] as String?,
        ip: json['ip'] as String?,
      );
}
