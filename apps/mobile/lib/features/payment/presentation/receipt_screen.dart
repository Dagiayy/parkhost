import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/bookings/data/booking_models.dart';
import 'package:park_spot/features/payment/data/receipt_api.dart';
import 'package:park_spot/features/payment/data/receipt_models.dart';

String _methodLabel(String wire) => switch (wire) {
      'MOBILE_MONEY' => 'Mobile Money',
      'BANK' => 'Bank Payment',
      'CASH' => 'Cash',
      _ => wire,
    };

/// Real GET /payments/:paymentId/receipt - was a StatelessWidget fed fake mock data
/// ('#PK-847291', 'Visa •••• 4242') with dead share/download/refund buttons. Requires
/// a booking with a paymentId (set once its payment has actually succeeded -
/// bookings.service.ts now includes the latest SUCCESSFUL payment on every Booking
/// response), so it's only reachable from a booking that's actually been paid for.
class ReceiptScreen extends ConsumerStatefulWidget {
  final Booking booking;

  const ReceiptScreen({super.key, required this.booking});

  @override
  ConsumerState<ReceiptScreen> createState() => _ReceiptScreenState();
}

class _ReceiptScreenState extends ConsumerState<ReceiptScreen> {
  Receipt? _receipt;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final paymentId = widget.booking.paymentId;
    if (paymentId == null) {
      setState(() {
        _loading = false;
        _error = 'No payment on record for this booking yet.';
      });
      return;
    }
    try {
      final receipt = await ref.read(receiptApiProvider).getByPaymentId(paymentId);
      if (!mounted) return;
      setState(() {
        _receipt = receipt;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err is ApiException ? err.message : 'Failed to load receipt';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Digital Receipt')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(_error!, textAlign: TextAlign.center)))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(
                          color: theme.cardColor,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: theme.dividerColor.withOpacity(0.1)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Icon(LucideIcons.checkCircle, color: Colors.green, size: 48),
                            const SizedBox(height: 16),
                            const Text('Payment Successful', textAlign: TextAlign.center, style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                            const SizedBox(height: 8),
                            Text(DateFormat('MMM d, y - h:mm a').format(_receipt!.timestamp.toLocal()), textAlign: TextAlign.center, style: const TextStyle(color: Colors.grey)),
                            const SizedBox(height: 32),
                            const Divider(),
                            const SizedBox(height: 24),
                            _buildReceiptRow('Facility', _receipt!.facilityName, isBold: true),
                            const SizedBox(height: 12),
                            _buildReceiptRow('Receipt No.', _receipt!.receiptNumber),
                            const SizedBox(height: 12),
                            _buildReceiptRow('Booking No.', widget.booking.bookingNumber),
                            const SizedBox(height: 12),
                            _buildReceiptRow('Vehicle', _receipt!.vehiclePlate),
                            const SizedBox(height: 12),
                            _buildReceiptRow('Payment Method', _methodLabel(_receipt!.method)),
                            const SizedBox(height: 24),
                            const Divider(),
                            const SizedBox(height: 24),
                            _buildReceiptRow('Total Paid', '${_receipt!.amount.toStringAsFixed(2)} ${_receipt!.currency}', isBold: true, isTotal: true),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
    );
  }

  Widget _buildReceiptRow(String label, String value, {bool isBold = false, bool isTotal = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: isTotal ? 18 : 14, color: isBold ? null : Colors.grey, fontWeight: isTotal ? FontWeight.bold : null)),
        Text(value, style: TextStyle(fontSize: isTotal ? 18 : 14, fontWeight: isBold || isTotal ? FontWeight.bold : null)),
      ],
    );
  }
}
