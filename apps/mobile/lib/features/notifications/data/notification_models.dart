/// Mirrors NotificationPreference's 7 boolean columns in schema.prisma exactly - a
/// missing row on the backend reads as every field true, so this class has no "unset"
/// state to represent.
class NotificationPreferences {
  final bool reservationConfirmations;
  final bool reservationReminders;
  final bool reservationChanges;
  final bool paymentConfirmations;
  final bool parkingVehicleAlerts;
  final bool promotionsOffers;
  final bool systemAnnouncements;

  NotificationPreferences({
    required this.reservationConfirmations,
    required this.reservationReminders,
    required this.reservationChanges,
    required this.paymentConfirmations,
    required this.parkingVehicleAlerts,
    required this.promotionsOffers,
    required this.systemAnnouncements,
  });

  factory NotificationPreferences.fromJson(Map<String, dynamic> json) => NotificationPreferences(
        reservationConfirmations: json['reservationConfirmations'] as bool? ?? true,
        reservationReminders: json['reservationReminders'] as bool? ?? true,
        reservationChanges: json['reservationChanges'] as bool? ?? true,
        paymentConfirmations: json['paymentConfirmations'] as bool? ?? true,
        parkingVehicleAlerts: json['parkingVehicleAlerts'] as bool? ?? true,
        promotionsOffers: json['promotionsOffers'] as bool? ?? true,
        systemAnnouncements: json['systemAnnouncements'] as bool? ?? true,
      );

  NotificationPreferences copyWith({
    bool? reservationConfirmations,
    bool? reservationReminders,
    bool? reservationChanges,
    bool? paymentConfirmations,
    bool? parkingVehicleAlerts,
    bool? promotionsOffers,
    bool? systemAnnouncements,
  }) =>
      NotificationPreferences(
        reservationConfirmations: reservationConfirmations ?? this.reservationConfirmations,
        reservationReminders: reservationReminders ?? this.reservationReminders,
        reservationChanges: reservationChanges ?? this.reservationChanges,
        paymentConfirmations: paymentConfirmations ?? this.paymentConfirmations,
        parkingVehicleAlerts: parkingVehicleAlerts ?? this.parkingVehicleAlerts,
        promotionsOffers: promotionsOffers ?? this.promotionsOffers,
        systemAnnouncements: systemAnnouncements ?? this.systemAnnouncements,
      );
}

class AppNotification {
  final String id;
  final String title;
  final String body;
  final String type;
  final DateTime createdAt;
  final DateTime? readAt;

  AppNotification({required this.id, required this.title, required this.body, required this.type, required this.createdAt, this.readAt});

  bool get isUnread => readAt == null;

  factory AppNotification.fromJson(Map<String, dynamic> json) => AppNotification(
        id: json['id'] as String,
        title: json['title'] as String,
        body: json['body'] as String,
        type: json['type'] as String,
        createdAt: DateTime.parse(json['createdAt'] as String),
        readAt: json['readAt'] != null ? DateTime.parse(json['readAt'] as String) : null,
      );
}
