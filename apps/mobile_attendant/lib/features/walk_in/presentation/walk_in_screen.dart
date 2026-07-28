import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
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
        SnackBar(content: Text(AppLocalizations.of(context)!.pleaseEnterPlateNumber)),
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
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        decoration: BoxDecoration(
          color: Theme.of(context).bottomSheetTheme.backgroundColor,
          borderRadius: Theme.of(context).bottomSheetTheme.shape != null
              ? (Theme.of(context).bottomSheetTheme.shape as RoundedRectangleBorder).borderRadius
              : const BorderRadius.vertical(top: Radius.circular(26)),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(LucideIcons.sparkles, size: 52, color: AttendantTheme.warning),
            SizedBox(height: 16),
            Text(AppLocalizations.of(context)!.convertWalkInToAppUser, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 8),
            Text(AppLocalizations.of(context)!.offerCustomerDiscount, textAlign: TextAlign.center, style: Theme.of(context).textTheme.bodyMedium),
            SizedBox(height: 32),
            TextField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.driverMobilePhone,
                prefixIcon: Icon(LucideIcons.phone, color: Theme.of(context).primaryColor),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
              ),
            ),
            SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.sendAppDownloadLink,
                backgroundColor: Theme.of(context).primaryColor,
                icon: LucideIcons.send,
                onPressed: () {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(AppLocalizations.of(context)!.smsInvitationSent)),
                  );
                },
              ),
            ),
            SizedBox(height: 16),
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(AppLocalizations.of(context)!.skipConversion, style: Theme.of(context).textTheme.labelLarge?.copyWith(color: Theme.of(context).textTheme.bodyMedium?.color)),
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
        title: Text(AppLocalizations.of(context)!.walkInDemandQuoting),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Walk-in Capacity Gauge Card
            Card(
              margin: EdgeInsets.zero,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20),
                side: BorderSide(color: availableWalkIn > 5 ? AttendantTheme.success : Theme.of(context).colorScheme.error, width: 2),
              ),
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 32,
                      backgroundColor: (availableWalkIn > 5 ? AttendantTheme.success : Theme.of(context).colorScheme.error).withOpacity(0.15),
                      child: Icon(LucideIcons.car, color: availableWalkIn > 5 ? AttendantTheme.success : Theme.of(context).colorScheme.error, size: 32),
                    ),
                    SizedBox(width: 20),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(AppLocalizations.of(context)!.walkInCapacityStatus, style: Theme.of(context).textTheme.bodySmall),
                          SizedBox(height: 4),
                          Text(AppLocalizations.of(context)!.availableWalkInSpots(availableWalkIn), style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                          SizedBox(height: 4),
                          Text(AppLocalizations.of(context)!.strictlySeparatedFromReserved(vState.reservedCapacity), style: Theme.of(context).textTheme.labelSmall?.copyWith(color: AttendantTheme.info)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.onTheSpotQuoting, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),

            TextField(
              controller: _plateController,
              textCapitalization: TextCapitalization.characters,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.enterVehicleLicensePlateHint,
                prefixIcon: Icon(LucideIcons.tag, color: Theme.of(context).primaryColor),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
              ),
            ),
            SizedBox(height: 24),

            Text(AppLocalizations.of(context)!.estimatedStayDuration, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [1, 2, 4, 8].map((h) {
                final isSelected = _expectedHours == h;
                return ChoiceChip(
                  label: Text(AppLocalizations.of(context)!.hrs(h), style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: isSelected ? (Theme.of(context).brightness == Brightness.dark ? Colors.black : Colors.white) : Theme.of(context).textTheme.bodyMedium?.color,
                    fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                  )),
                  selected: isSelected,
                  selectedColor: Theme.of(context).primaryColor,
                  backgroundColor: Theme.of(context).cardColor,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: BorderSide(color: isSelected ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8),
                  ),
                  onSelected: (_) => setState(() => _expectedHours = h),
                );
              }).toList(),
            ),
            SizedBox(height: 32),

            // Pricing Quote Card
            Card(
              margin: EdgeInsets.zero,
              color: Theme.of(context).scaffoldBackgroundColor,
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(AppLocalizations.of(context)!.calculatedWalkInQuote, style: Theme.of(context).textTheme.bodySmall),
                        Text('\$${totalDue.toStringAsFixed(2)}', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800, color: AttendantTheme.success)),
                      ],
                    ),
                    Row(
                      children: [
                        ChoiceChip(
                          label: Text('Cash', style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: _paymentType == 'Cash' ? (Theme.of(context).brightness == Brightness.dark ? Colors.black : Colors.white) : Theme.of(context).textTheme.bodyMedium?.color,
                            fontWeight: _paymentType == 'Cash' ? FontWeight.w700 : FontWeight.w500,
                          )),
                          selected: _paymentType == 'Cash',
                          selectedColor: AttendantTheme.success,
                          backgroundColor: Theme.of(context).cardColor,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                            side: BorderSide(color: _paymentType == 'Cash' ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8),
                          ),
                          onSelected: (_) => setState(() => _paymentType = 'Cash'),
                        ),
                        SizedBox(width: 8),
                        ChoiceChip(
                          label: Text('Mobile', style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: _paymentType == 'Mobile' ? (Theme.of(context).brightness == Brightness.dark ? Colors.black : Colors.white) : Theme.of(context).textTheme.bodyMedium?.color,
                            fontWeight: _paymentType == 'Mobile' ? FontWeight.w700 : FontWeight.w500,
                          )),
                          selected: _paymentType == 'Mobile',
                          selectedColor: AttendantTheme.info,
                          backgroundColor: Theme.of(context).cardColor,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                            side: BorderSide(color: _paymentType == 'Mobile' ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8),
                          ),
                          onSelected: (_) => setState(() => _paymentType = 'Mobile'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.collectPaymentIssueTicket,
                backgroundColor: AttendantTheme.success,
                icon: LucideIcons.banknote,
                onPressed: availableWalkIn > 0 ? _processWalkIn : null,
              ),
            ),
            SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}
