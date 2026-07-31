/// Matches reports.service.ts::getAttendantShiftReport's real response exactly - the
/// attendant's own operational day, no CAN_VIEW_FINANCIAL_REPORTS gate (it's not a
/// "financial report" in the platform sense, same reasoning as reports.routes.ts).
class ShiftReport {
  final String attendantId;
  final String attendantName;
  final String date;
  final int entries;
  final int exits;
  final double cashCollected;
  final int cashTransactionCount;
  final int incidentsReported;

  ShiftReport({
    required this.attendantId,
    required this.attendantName,
    required this.date,
    required this.entries,
    required this.exits,
    required this.cashCollected,
    required this.cashTransactionCount,
    required this.incidentsReported,
  });

  factory ShiftReport.fromJson(Map<String, dynamic> json) => ShiftReport(
        attendantId: json['attendantId'] as String,
        attendantName: json['attendantName'] as String,
        date: json['date'] as String,
        entries: json['entries'] as int,
        exits: json['exits'] as int,
        cashCollected: (json['cashCollected'] as num).toDouble(),
        cashTransactionCount: json['cashTransactionCount'] as int,
        incidentsReported: json['incidentsReported'] as int,
      );
}
