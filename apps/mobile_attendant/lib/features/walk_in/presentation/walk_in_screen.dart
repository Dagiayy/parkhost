import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/verification/application/verification_controller.dart';

class WalkInScreen extends ConsumerStatefulWidget {
  const WalkInScreen({super.key});

  @override
  ConsumerState<WalkInScreen> createState() => _WalkInScreenState();
}

class _WalkInScreenState extends ConsumerState<WalkInScreen> {
  final TextEditingController _plateController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  int _expectedHours = 2;
  final double _hourlyRate = 5.0;
  String _paymentType = 'Cash';

  void _processWalkIn() {
    if (_plateController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter plate number.')),
      );
      return;
    }

    final total = _expectedHours * _hourlyRate;
    if (_paymentType == 'Cash') {
      ref.read(shiftControllerProvider.notifier).recordCashPayment(total);
    }

    ref.read(verificationControllerProvider.notifier).registerWalkInSession(
          plateNumber: _plateController.text.trim(),
          vehicleType: 'Sedan',
        );

    ref.read(shiftControllerProvider.notifier).incrementWalkIn();
    ref.read(shiftControllerProvider.notifier).incrementEntry();

    _showConversionModal(_plateController.text.trim(), total);

    setState(() {
      _plateController.clear();
      _phoneController.clear();
    });
  }

  void _showConversionModal(String plate, double amount) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (context) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(LucideIcons.sparkles, size: 50, color: AttendantTheme.warning),
            const SizedBox(height: 12),
            const Text('CONVERT WALK-IN TO APP USER', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const Text('Offer customer 15% discount on next parking reservation!', textAlign: TextAlign.center, style: TextStyle(color: AttendantTheme.textMuted, fontSize: 13)),
            const SizedBox(height: 20),
            TextField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: InputDecoration(
                hintText: 'Driver Mobile Phone (+1 ...)',
                prefixIcon: const Icon(LucideIcons.phone, color: AttendantTheme.primary),
                filled: true,
                fillColor: AttendantTheme.bgDark,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 20),
            AttendantButton(
              label: 'SEND APP DOWNLOAD LINK & VOUCHER',
              backgroundColor: AttendantTheme.primary,
              icon: LucideIcons.send,
              onPressed: () {
                Navigator.pop(context);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('SMS Invitation & 15% Discount Voucher sent!')),
                );
              },
            ),
            const SizedBox(height: 10),
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('SKIP CONVERSION', style: TextStyle(color: AttendantTheme.textMuted)),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final vState = ref.watch(verificationControllerProvider);
    final availableWalkIn = vState.walkInCapacity - vState.walkInOccupied;
    final totalDue = _expectedHours * _hourlyRate;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Walk-In Demand & Quoting'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Walk-in Capacity Gauge Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: availableWalkIn > 5 ? AttendantTheme.success : AttendantTheme.danger, width: 2),
              ),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: (availableWalkIn > 5 ? AttendantTheme.success : AttendantTheme.danger).withOpacity(0.2),
                    child: Icon(LucideIcons.car, color: availableWalkIn > 5 ? AttendantTheme.success : AttendantTheme.danger, size: 28),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Walk-in Capacity Status', style: TextStyle(fontSize: 12, color: AttendantTheme.textMuted)),
                        Text('$availableWalkIn Available Walk-in Spots', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
                        Text('Strictly separated from ${vState.reservedCapacity} reserved spots', style: const TextStyle(fontSize: 11, color: AttendantTheme.info)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            const Text('On-the-Spot Quoting & Registration', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),

            TextField(
              controller: _plateController,
              textCapitalization: TextCapitalization.characters,
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              decoration: InputDecoration(
                hintText: 'Enter Vehicle License Plate',
                prefixIcon: const Icon(LucideIcons.tag, color: AttendantTheme.primary),
                filled: true,
                fillColor: AttendantTheme.surfaceDark,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
              ),
            ),
            const SizedBox(height: 16),

            const Text('Estimated Stay Duration (Hours):', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [1, 2, 4, 8].map((h) {
                final isSelected = _expectedHours == h;
                return ChoiceChip(
                  label: Text('$h hrs'),
                  selected: isSelected,
                  selectedColor: AttendantTheme.primary,
                  backgroundColor: AttendantTheme.surfaceDark,
                  onSelected: (_) => setState(() => _expectedHours = h),
                );
              }).toList(),
            ),
            const SizedBox(height: 20),

            // Pricing Quote Card
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.bgDark,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Calculated Walk-In Quote:', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
                      Text('\$${totalDue.toStringAsFixed(2)}', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: AttendantTheme.success)),
                    ],
                  ),
                  Row(
                    children: [
                      ChoiceChip(
                        label: const Text('Cash'),
                        selected: _paymentType == 'Cash',
                        selectedColor: AttendantTheme.success,
                        onSelected: (_) => setState(() => _paymentType = 'Cash'),
                      ),
                      const SizedBox(width: 6),
                      ChoiceChip(
                        label: const Text('Mobile'),
                        selected: _paymentType == 'Mobile',
                        selectedColor: AttendantTheme.info,
                        onSelected: (_) => setState(() => _paymentType = 'Mobile'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            AttendantButton(
              label: 'COLLECT PAYMENT & ISSUE TICKET',
              backgroundColor: AttendantTheme.success,
              icon: LucideIcons.banknote,
              onPressed: availableWalkIn > 0 ? _processWalkIn : null,
            ),
          ],
        ),
      ),
    );
  }
}
