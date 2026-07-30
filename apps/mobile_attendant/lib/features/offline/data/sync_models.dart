import 'package:park_spot_attendant/core/utils/uuid.dart';

/// One queued offline mutation - matches backend sync.schemas.ts's offlineActionSchema
/// exactly: idempotencyKey (uuid), clientTimestamp, actionType, payload.
class OfflineAction {
  final String idempotencyKey;
  final DateTime clientTimestamp;
  final String actionType; // CHECK_IN | CHECK_OUT | WALK_IN | CASH_PAYMENT
  final Map<String, dynamic> payload;
  final String label; // human-readable summary for the queue UI, not sent to the server

  OfflineAction({required this.actionType, required this.payload, required this.label})
      : idempotencyKey = generateUuidV4(),
        clientTimestamp = DateTime.now();

  Map<String, dynamic> toJson() => {
        'idempotencyKey': idempotencyKey,
        'clientTimestamp': clientTimestamp.toIso8601String(),
        'actionType': actionType,
        'payload': payload,
      };
}

class SyncActionResult {
  final String idempotencyKey;
  final String actionType;
  final bool success;
  final String status; // PROCESSED | IDEMPOTENT_REPLAY | CONFLICT
  final String? conflictReason;

  SyncActionResult({required this.idempotencyKey, required this.actionType, required this.success, required this.status, this.conflictReason});

  factory SyncActionResult.fromJson(Map<String, dynamic> json) => SyncActionResult(
        idempotencyKey: json['idempotencyKey'] as String,
        actionType: json['actionType'] as String,
        success: json['success'] as bool,
        status: json['status'] as String,
        conflictReason: json['conflictReason'] as String?,
      );
}

class BatchSyncResult {
  final int syncedCount;
  final int total;
  final List<SyncActionResult> results;

  BatchSyncResult({required this.syncedCount, required this.total, required this.results});

  factory BatchSyncResult.fromJson(Map<String, dynamic> json) => BatchSyncResult(
        syncedCount: json['syncedCount'] as int,
        total: json['total'] as int,
        results: (json['results'] as List<dynamic>).map((r) => SyncActionResult.fromJson(r as Map<String, dynamic>)).toList(),
      );
}

/// GET /attendant/facilities/:id/offline-cache - today's CONFIRMED bookings, so the
/// app can verify a code/plate against a locally cached list while offline.
class CachedBooking {
  final String id;
  final String bookingNumber;
  final String? numericCode;
  final String? plateNumber;

  CachedBooking({required this.id, required this.bookingNumber, this.numericCode, this.plateNumber});

  factory CachedBooking.fromJson(Map<String, dynamic> json) => CachedBooking(
        id: json['id'] as String,
        bookingNumber: json['bookingNumber'] as String,
        numericCode: json['numericCode'] as String?,
        plateNumber: (json['vehicle'] as Map<String, dynamic>?)?['plateNumber'] as String?,
      );
}

class OfflineCache {
  final String facilityId;
  final DateTime syncedAt;
  final List<CachedBooking> confirmedBookings;

  OfflineCache({required this.facilityId, required this.syncedAt, required this.confirmedBookings});

  factory OfflineCache.fromJson(Map<String, dynamic> json) => OfflineCache(
        facilityId: json['facilityId'] as String,
        syncedAt: DateTime.parse(json['syncedAt'] as String),
        confirmedBookings: (json['confirmedBookings'] as List<dynamic>).map((b) => CachedBooking.fromJson(b as Map<String, dynamic>)).toList(),
      );
}
