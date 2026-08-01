import 'package:flutter/material.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/booking/presentation/active_booking_screen.dart';
import 'package:park_spot/features/bookings/data/booking_models.dart';
import 'package:park_spot/features/bookings/data/bookings_api.dart';
import 'package:park_spot/features/payment/presentation/receipt_screen.dart';
import 'package:park_spot/features/reviews/presentation/review_screen.dart';
import 'package:park_spot/features/support/presentation/support_screen.dart';

const _statusLabels = {
  BookingStatus.pendingPayment: 'Pending Payment',
  BookingStatus.confirmed: 'Confirmed',
  BookingStatus.checkedIn: 'Checked In',
  BookingStatus.completed: 'Completed',
  BookingStatus.cancelled: 'Cancelled',
  BookingStatus.expired: 'Expired',
  BookingStatus.noShow: 'No-Show',
  BookingStatus.disputed: 'Disputed',
  BookingStatus.refunded: 'Refunded',
};

/// Real GET /driver/bookings - was two hardcoded cards per tab with every action
/// (Modify/Cancel/Leave Review/Report Issue) a no-op. Tab grouping uses the real
/// BookingStatus enum, not invented "Active"/"Upcoming" labels.
class BookingHistoryScreen extends ConsumerStatefulWidget {
  const BookingHistoryScreen({super.key});

  @override
  ConsumerState<BookingHistoryScreen> createState() => _BookingHistoryScreenState();
}

class _BookingHistoryScreenState extends ConsumerState<BookingHistoryScreen> {
  List<Booking> _bookings = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final bookings = await ref.read(bookingsApiProvider).list();
      if (!mounted) return;
      setState(() {
        _bookings = bookings..sort((a, b) => b.startTime.compareTo(a.startTime));
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err is ApiException ? err.message : 'Failed to load bookings';
        _loading = false;
      });
    }
  }

  Future<void> _cancel(Booking booking) async {
    final reason = await showDialog<String>(
      context: context,
      builder: (context) {
        final controller = TextEditingController();
        return AlertDialog(
          title: Text('Cancel Reservation'),
          content: TextField(controller: controller, decoration: InputDecoration(hintText: 'Reason (optional)')),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: Text('Keep Booking')),
            TextButton(onPressed: () => Navigator.pop(context, controller.text), child: Text('Cancel Reservation', style: TextStyle(color: Colors.red))),
          ],
        );
      },
    );
    if (reason == null) return;
    try {
      await ref.read(bookingsApiProvider).cancel(booking.id, reason: reason.trim().isEmpty ? null : reason.trim());
      _load();
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err is ApiException ? err.message : 'Failed to cancel')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final upcoming = _bookings.where((b) => [BookingStatus.pendingPayment, BookingStatus.confirmed, BookingStatus.checkedIn].contains(b.status)).toList();
    final past = _bookings.where((b) => [BookingStatus.completed, BookingStatus.cancelled, BookingStatus.expired, BookingStatus.noShow, BookingStatus.disputed, BookingStatus.refunded].contains(b.status)).toList();

    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: Text(AppLocalizations.of(context)!.bookings),
          centerTitle: false,
          backgroundColor: Colors.transparent,
          elevation: 0,
          actions: [IconButton(icon: Icon(LucideIcons.refreshCw), onPressed: _load)],
          bottom: TabBar(
            indicatorColor: Theme.of(context).primaryColor,
            labelColor: Theme.of(context).textTheme.displayLarge?.color,
            unselectedLabelColor: Theme.of(context).textTheme.bodyMedium?.color,
            tabs: [
              Tab(text: '${AppLocalizations.of(context)!.upcomingActive} (${upcoming.length})'),
              Tab(text: '${AppLocalizations.of(context)!.completed} (${past.length})'),
            ],
          ),
        ),
        body: _loading
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? Center(child: Text(_error!))
                : TabBarView(children: [_buildList(context, upcoming), _buildList(context, past)]),
      ),
    );
  }

  Widget _buildList(BuildContext context, List<Booking> bookings) {
    if (bookings.isEmpty) {
      return Center(child: Text('No bookings here yet.', style: Theme.of(context).textTheme.bodyMedium));
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.all(20),
        itemCount: bookings.length,
        separatorBuilder: (_, __) => const SizedBox(height: 16),
        itemBuilder: (context, index) => _buildBookingCard(context, bookings[index]),
      ),
    );
  }

  Widget _buildBookingCard(BuildContext context, Booking booking) {
    final theme = Theme.of(context);
    final statusColor = switch (booking.status) {
      BookingStatus.confirmed || BookingStatus.checkedIn => theme.colorScheme.secondary,
      BookingStatus.pendingPayment => Colors.orange,
      BookingStatus.completed => Colors.grey,
      _ => Colors.red,
    };
    final dateFmt = DateFormat('MMM d, h:mm a');
    final canCancel = booking.status == BookingStatus.pendingPayment || booking.status == BookingStatus.confirmed;
    final canView = booking.status == BookingStatus.confirmed || booking.status == BookingStatus.checkedIn;

    return GestureDetector(
      onTap: canView ? () => Navigator.push(context, MaterialPageRoute(builder: (_) => ActiveBookingScreen(booking: booking))) : null,
      child: Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: theme.cardColor,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.03), blurRadius: 10, offset: const Offset(0, 4))],
          border: Border.all(color: theme.dividerColor.withOpacity(0.1)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(color: statusColor.withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                  child: Text(_statusLabels[booking.status] ?? '', style: TextStyle(color: statusColor, fontWeight: FontWeight.bold, fontSize: 12)),
                ),
                Row(
                  children: [
                    Text('${booking.total.toStringAsFixed(2)} ETB', style: TextStyle(fontWeight: FontWeight.bold)),
                    if (booking.paymentId != null) ...[
                      const SizedBox(width: 4),
                      IconButton(
                        icon: Icon(LucideIcons.receipt, size: 18),
                        tooltip: 'View Receipt',
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(),
                        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ReceiptScreen(booking: booking))),
                      ),
                    ],
                  ],
                ),
              ],
            ),
            const SizedBox(height: 16),
            Text(booking.facility?.name ?? '', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(LucideIcons.calendar, size: 14, color: theme.textTheme.bodyMedium?.color),
                const SizedBox(width: 6),
                Text('${dateFmt.format(booking.startTime)} - ${DateFormat('h:mm a').format(booking.endTime)}', style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 13)),
              ],
            ),
            if (canCancel) ...[
              const SizedBox(height: 16),
              const Divider(),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextButton(
                      onPressed: () => _cancel(booking),
                      child: Text('Cancel', style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
            ] else if (booking.status == BookingStatus.completed) ...[
              const SizedBox(height: 16),
              const Divider(),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextButton.icon(
                      onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ReviewScreen(booking: booking))).then((_) => _load()),
                      icon: Icon(LucideIcons.star, size: 16),
                      label: Text(AppLocalizations.of(context)!.leaveReview, style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ),
                  Expanded(
                    child: TextButton.icon(
                      onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => SupportScreen(initialFacilityId: booking.facility?.id, initialBookingId: booking.id))),
                      icon: Icon(LucideIcons.alertTriangle, size: 16, color: Colors.orange),
                      label: Text(AppLocalizations.of(context)!.reportIssue, style: TextStyle(color: Colors.orange, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
