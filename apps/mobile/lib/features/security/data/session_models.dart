class DeviceSession {
  final String id;
  final String deviceId;
  final String deviceType;
  // Best-effort label derived server-side from the stored User-Agent (see
  // deviceSession.service.ts::deriveDeviceName) - never a real device model lookup,
  // just an honest parse of what the client actually sent.
  final String deviceName;
  final DateTime lastLoginAt;
  final DateTime tokenExpiresAt;
  final bool isRevoked;
  final String? userAgent;
  final String? ip;

  DeviceSession({
    required this.id,
    required this.deviceId,
    required this.deviceType,
    required this.deviceName,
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
        deviceName: json['deviceName'] as String? ?? json['deviceType'] as String,
        lastLoginAt: DateTime.parse(json['lastLoginAt'] as String),
        tokenExpiresAt: DateTime.parse(json['tokenExpiresAt'] as String),
        isRevoked: json['isRevoked'] as bool,
        userAgent: json['userAgent'] as String?,
        ip: json['ip'] as String?,
      );
}
