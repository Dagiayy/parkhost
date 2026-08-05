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
import 'package:park_spot/shared/widgets/list_skeleton.dart';
import 'package:park_spot/shared/widgets/shimmer_skeleton.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/providers/app_providers.dart';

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
    if (_bookings.isEmpty) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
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
        if (_bookings.isEmpty) {
          _error = err is ApiException ? err.message : 'Failed to load bookings';
        }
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
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusLg)),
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
    final bookingsAsync = ref.watch(userBookingsProvider);
    final bookings = bookingsAsync.valueOrNull ?? _bookings;
    final upcoming = bookings.where((b) => [BookingStatus.pendingPayment, BookingStatus.confirmed, BookingStatus.checkedIn].contains(b.status)).toList();
    final past = bookings.where((b) => [BookingStatus.completed, BookingStatus.cancelled, BookingStatus.expired, BookingStatus.noShow, BookingStatus.disputed, BookingStatus.refunded].contains(b.status)).toList();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: Text(
            AppLocalizations.of(context)!.bookings,
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: -0.5),
          ),
          centerTitle: false,
          backgroundColor: Colors.transparent,
          elevation: 0,
          actions: [
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: IconButton(
                icon: const Icon(LucideIcons.refreshCw, size: 20),
                onPressed: () => ref.invalidate(userBookingsProvider),
              ),
            ),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(54),
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
              height: 44,
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF1E1E24) : const Color(0xFFF4F4F6),
                borderRadius: BorderRadius.circular(24),
              ),
              child: TabBar(
                indicator: BoxDecoration(
                  color: isDark ? AppTheme.accentDark : const Color(0xFF111111),
                  borderRadius: BorderRadius.circular(20),
                ),
                indicatorSize: TabBarIndicatorSize.tab,
                labelColor: isDark ? Colors.black : Colors.white,
                unselectedLabelColor: const Color(0xFF8A8A93),
                labelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                unselectedLabelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                dividerColor: Colors.transparent,
                tabs: [
                  Tab(text: '${AppLocalizations.of(context)!.upcomingActive} (${upcoming.length})'),
                  Tab(text: '${AppLocalizations.of(context)!.completed} (${past.length})'),
                ],
              ),
            ),
          ),
        ),
        body: bookingsAsync.isLoading && bookings.isEmpty
            ? ListView.separated(
                padding: const EdgeInsets.all(20),
                itemCount: 3,
                separatorBuilder: (_, __) => const SizedBox(height: 14),
                itemBuilder: (_, __) => const BookingCardSkeleton(),
              )
            : TabBarView(children: [_buildList(context, upcoming), _buildList(context, past)]),
      ),
    );
  }

  Widget _buildList(BuildContext context, List<Booking> bookings) {
    if (bookings.isEmpty) {
      return _buildEmptyState(context);
    }
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(userBookingsProvider),
      child: ListView.separated(
        padding: const EdgeInsets.all(AppTheme.spaceLg),
        itemCount: bookings.length,
        separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spaceMd),
        itemBuilder: (context, index) => _buildBookingCard(context, bookings[index]),
      ),
    );
  }

  Widget _buildEmptyState(BuildContext context) {
    final theme = Theme.of(context);
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppTheme.spaceXl),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(AppTheme.spaceLg),
              decoration: BoxDecoration(color: theme.primaryColor.withOpacity(0.1), shape: BoxShape.circle),
              child: Icon(LucideIcons.calendarX2, size: 64, color: theme.primaryColor),
            ),
            const SizedBox(height: AppTheme.spaceLg),
            Text(
              AppLocalizations.of(context)!.noBookingsYet,
              style: theme.textTheme.displayLarge?.copyWith(fontSize: 24),
            ),
            const SizedBox(height: AppTheme.spaceSm),
            Text(
              AppLocalizations.of(context)!.bookingsWillAppearHere,
              textAlign: TextAlign.center,
              style: TextStyle(color: theme.textTheme.bodyMedium?.color),
            ),
          ],
        ),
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
      child: PremiumCard(
        outerRadius: AppTheme.radiusLg,
        innerPadding: const EdgeInsets.all(AppTheme.spaceLg),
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
