import 'package:flutter/material.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/constants/mock_data.dart';


class ReceiptScreen extends StatelessWidget {
  final ParkingSpot spot;
  final double totalPaid;
  final String date;

  const ReceiptScreen({
    super.key,
    required this.spot,
    required this.totalPaid,
    required this.date,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Digital Receipt'),
        actions: [
          IconButton(
            icon: const Icon(LucideIcons.share),
            onPressed: () {},
          )
        ],
      ),
      body: SingleChildScrollView(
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
                  Text(date, textAlign: TextAlign.center, style: const TextStyle(color: Colors.grey)),
                  
                  const SizedBox(height: 32),
                  const Divider(),
                  const SizedBox(height: 24),

                  _buildReceiptRow('Facility', spot.title, isBold: true),
                  const SizedBox(height: 12),
                  _buildReceiptRow('Booking ID', '#PK-847291'),
                  const SizedBox(height: 12),
                  _buildReceiptRow('Payment Method', 'Visa •••• 4242'),
                  
                  const SizedBox(height: 24),
                  const Divider(),
                  const SizedBox(height: 24),

                  _buildReceiptRow('Parking Fee', '\$${(totalPaid - 2.0).toStringAsFixed(2)}'),
                  const SizedBox(height: 12),
                  _buildReceiptRow('Service Fee', '\$2.00'),
                  const SizedBox(height: 12),
                  _buildReceiptRow('Total Paid', '\$${totalPaid.toStringAsFixed(2)}', isBold: true, isTotal: true),
                ],
              ),
            ),
            const SizedBox(height: 32),
            OutlinedButton.icon(
              onPressed: () {},
              icon: const Icon(LucideIcons.download),
              label: const Text('Download PDF Receipt'),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(double.infinity, 50),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 16),
            TextButton(
              onPressed: () {},
              child: const Text('Request a Refund', style: TextStyle(color: Colors.red)),
            )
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
