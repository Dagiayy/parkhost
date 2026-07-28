import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/verification/application/verification_controller.dart';

class EntryScreen extends ConsumerStatefulWidget {
  const EntryScreen({super.key});

  @override
  ConsumerState<EntryScreen> createState() => _EntryScreenState();
}

class _EntryScreenState extends ConsumerState<EntryScreen> {
  final TextEditingController _plateController = TextEditingController();
  final TextEditingController _damageController = TextEditingController();
  String _selectedVehicleType = 'Sedan';
  String _inventoryCategory = 'walk_in';
  bool _hasPhotoAttached = false;

  final List<String> _vehicleTypes = ['Sedan', 'SUV / Crossover', 'Truck / Van', 'Motorcycle', 'EV Charging'];

  void _submitEntry() {
    if (_plateController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLocalizations.of(context)!.enterLicensePlate)),
      );
      return;
    }

    final session = ref.read(verificationControllerProvider.notifier).registerWalkInSession(
          plateNumber: _plateController.text.trim(),
          vehicleType: _selectedVehicleType,
          damageNote: _damageController.text.trim().isNotEmpty ? _damageController.text.trim() : null,
          hasPhoto: _hasPhotoAttached,
        );

    ref.read(shiftControllerProvider.notifier).incrementEntry();
    ref.read(shiftControllerProvider.notifier).incrementWalkIn();

    _showTicketModal(session);

    setState(() {
      _plateController.clear();
      _damageController.clear();
      _hasPhotoAttached = false;
    });
  }

  void _showTicketModal(ParkedSession session) {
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
            Icon(LucideIcons.printer, size: 48, color: Theme.of(context).primaryColor),
            SizedBox(height: 16),
            Text(AppLocalizations.of(context)!.digitalEntryTicket, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 4),
            Text(AppLocalizations.of(context)!.garageEntrance, style: Theme.of(context).textTheme.bodyMedium),
            SizedBox(height: 32),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  children: [
                    Icon(LucideIcons.qrCode, size: 100, color: Theme.of(context).textTheme.bodyLarge?.color),
                    SizedBox(height: 16),
                    Text(AppLocalizations.of(context)!.ticketNumber(session.bookingCode), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: Theme.of(context).primaryColor)),
                    Divider(height: 32, color: Theme.of(context).dividerColor),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.plateNumberLabel, style: Theme.of(context).textTheme.bodyMedium),
                        Text(session.plateNumber, style: Theme.of(context).textTheme.titleMedium),
                      ],
                    ),
                    SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.assignedSpotLabel, style: Theme.of(context).textTheme.bodyMedium),
                        Text(session.spaceNumber, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success)),
                      ],
                    ),
                    SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.entryTimeLabel, style: Theme.of(context).textTheme.bodyMedium),
                        Text(session.entryTime.toString().substring(11, 16), style: Theme.of(context).textTheme.titleMedium),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),
            Row(
              children: [
                Expanded(
                  child: AttendantButton(
                    label: AppLocalizations.of(context)!.printTicket,
                    icon: LucideIcons.printer,
                    backgroundColor: Theme.of(context).cardColor,
                    textColor: Theme.of(context).textTheme.bodyLarge?.color,
                    onPressed: () {
                      Navigator.pop(context);
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(AppLocalizations.of(context)!.ticketSentToPrinter)),
                      );
                    },
                  ),
                ),
                SizedBox(width: 16),
                Expanded(
                  child: AttendantButton(
                    label: AppLocalizations.of(context)!.done,
                    icon: LucideIcons.check,
                    backgroundColor: AttendantTheme.success,
                    textColor: Colors.white,
                    onPressed: () => Navigator.pop(context),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final vState = ref.watch(verificationControllerProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.logVehicleEntry),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Capacity Header Banner
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(AppLocalizations.of(context)!.walkInCapacity, style: Theme.of(context).textTheme.labelLarge),
                        SizedBox(height: 4),
                        Text(AppLocalizations.of(context)!.spotsAvailable(vState.walkInCapacity - vState.walkInOccupied), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success)),
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(AppLocalizations.of(context)!.reservedInventory, style: Theme.of(context).textTheme.labelLarge),
                        SizedBox(height: 4),
                        Text(AppLocalizations.of(context)!.spotsHeld(vState.reservedCapacity - vState.reservedOccupied), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.info)),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.vehicleLicensePlateNumber, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            TextField(
              controller: _plateController,
              textCapitalization: TextCapitalization.characters,
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(letterSpacing: 2),
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.plateHint,
                prefixIcon: Icon(LucideIcons.car, color: Theme.of(context).primaryColor),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.selectVehicleCategory, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: _vehicleTypes.map((type) {
                final isSelected = _selectedVehicleType == type;
                return ChoiceChip(
                  label: Text(type),
                  selected: isSelected,
                  selectedColor: Theme.of(context).primaryColor,
                  backgroundColor: Theme.of(context).cardColor,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: BorderSide(color: isSelected ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8),
                  ),
                  labelStyle: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: isSelected ? (Theme.of(context).brightness == Brightness.dark ? Colors.black : Colors.white) : Theme.of(context).textTheme.bodyMedium?.color,
                    fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                  ),
                  onSelected: (selected) {
                    if (selected) setState(() => _selectedVehicleType = type);
                  },
                );
              }).toList(),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.inventoryAllocation, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () => setState(() => _inventoryCategory = 'walk_in'),
                    child: Container(
                      padding: EdgeInsets.symmetric(vertical: 16),
                      decoration: BoxDecoration(
                        color: _inventoryCategory == 'walk_in' ? AttendantTheme.success.withOpacity(0.15) : Theme.of(context).cardColor,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: _inventoryCategory == 'walk_in' ? AttendantTheme.success : Theme.of(context).dividerColor),
                      ),
                      child: Center(
                        child: Text(AppLocalizations.of(context)!.walkInInventory, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: _inventoryCategory == 'walk_in' ? AttendantTheme.success : null)),
                      ),
                    ),
                  ),
                ),
                SizedBox(width: 16),
                Expanded(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () => setState(() => _inventoryCategory = 'reserved'),
                    child: Container(
                      padding: EdgeInsets.symmetric(vertical: 16),
                      decoration: BoxDecoration(
                        color: _inventoryCategory == 'reserved' ? AttendantTheme.info.withOpacity(0.15) : Theme.of(context).cardColor,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: _inventoryCategory == 'reserved' ? AttendantTheme.info : Theme.of(context).dividerColor),
                      ),
                      child: Center(
                        child: Text(AppLocalizations.of(context)!.reservedPool, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: _inventoryCategory == 'reserved' ? AttendantTheme.info : null)),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            SizedBox(height: 32),

            // Damage & Photo Section
            Text(AppLocalizations.of(context)!.vehicleDamageNotes, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            TextField(
              controller: _damageController,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.damageHint,
                prefixIcon: Icon(LucideIcons.clipboardList, color: Theme.of(context).textTheme.bodyMedium!.color!),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 16, horizontal: 16),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
              ),
            ),
            SizedBox(height: 16),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: _hasPhotoAttached ? AttendantTheme.success : Theme.of(context).textTheme.bodyLarge!.color!,
                side: BorderSide(color: _hasPhotoAttached ? AttendantTheme.success : Theme.of(context).dividerColor, width: 1.5),
                padding: EdgeInsets.symmetric(vertical: 16, horizontal: 20),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              icon: Icon(_hasPhotoAttached ? LucideIcons.check : LucideIcons.camera),
              label: Text(_hasPhotoAttached ? AppLocalizations.of(context)!.photoAttached : AppLocalizations.of(context)!.takeOptionalPhoto, style: TextStyle(fontWeight: FontWeight.w700)),
              onPressed: () => setState(() => _hasPhotoAttached = !_hasPhotoAttached),
            ),
            SizedBox(height: 48),

            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.confirmEntryAndPrint,
                backgroundColor: Theme.of(context).primaryColor,
                icon: LucideIcons.checkSquare,
                onPressed: _submitEntry,
              ),
            ),
            SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}
