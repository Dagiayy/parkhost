import 'package:flutter/material.dart';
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
        const SnackBar(content: Text('Please enter a vehicle license plate.')),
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
      builder: (context) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(LucideIcons.printer, size: 48, color: AttendantTheme.primary),
            const SizedBox(height: 12),
            const Text('DIGITAL ENTRY TICKET', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, letterSpacing: 1)),
            const Text('Grand Central Garage - Entrance Gate 1', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.bgDark,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Column(
                children: [
                  const Icon(LucideIcons.qrCode, size: 100, color: AttendantTheme.textBright),
                  const SizedBox(height: 12),
                  Text('TICKET #${session.bookingCode}', style: const TextStyle(fontWeight: FontWeight.bold, color: AttendantTheme.primary)),
                  const Divider(height: 20, color: AttendantTheme.borderDark),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Plate Number:', style: TextStyle(color: AttendantTheme.textMuted)),
                      Text(session.plateNumber, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Assigned Spot:', style: TextStyle(color: AttendantTheme.textMuted)),
                      Text(session.spaceNumber, style: const TextStyle(fontWeight: FontWeight.bold, color: AttendantTheme.success)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Entry Time:', style: TextStyle(color: AttendantTheme.textMuted)),
                      Text(session.entryTime.toString().substring(11, 16), style: const TextStyle(fontWeight: FontWeight.bold)),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: AttendantButton(
                    label: 'PRINT TICKET',
                    icon: LucideIcons.printer,
                    backgroundColor: AttendantTheme.surfaceCard,
                    onPressed: () {
                      Navigator.pop(context);
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Ticket sent to Bluetooth POS printer!')),
                      );
                    },
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: AttendantButton(
                    label: 'DONE',
                    icon: LucideIcons.check,
                    backgroundColor: AttendantTheme.success,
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
        title: const Text('Log Vehicle Entry'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Capacity Header Banner
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Walk-in Capacity', style: TextStyle(fontSize: 12, color: AttendantTheme.textMuted)),
                      Text('${vState.walkInCapacity - vState.walkInOccupied} Spots Available', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AttendantTheme.success)),
                    ],
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      const Text('Reserved Inventory', style: TextStyle(fontSize: 12, color: AttendantTheme.textMuted)),
                      Text('${vState.reservedCapacity - vState.reservedOccupied} Spots Held', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AttendantTheme.info)),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            const Text('Vehicle License Plate Number', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 8),
            TextField(
              controller: _plateController,
              textCapitalization: TextCapitalization.characters,
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, letterSpacing: 2),
              decoration: InputDecoration(
                hintText: 'e.g. KBC-9081',
                prefixIcon: const Icon(LucideIcons.car, color: AttendantTheme.primary),
                filled: true,
                fillColor: AttendantTheme.surfaceDark,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: AttendantTheme.borderDark),
                ),
              ),
            ),
            const SizedBox(height: 20),

            const Text('Select Vehicle Category', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _vehicleTypes.map((type) {
                final isSelected = _selectedVehicleType == type;
                return ChoiceChip(
                  label: Text(type),
                  selected: isSelected,
                  selectedColor: AttendantTheme.primary,
                  backgroundColor: AttendantTheme.surfaceDark,
                  labelStyle: TextStyle(
                    color: isSelected ? Colors.white : AttendantTheme.textMuted,
                    fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                  ),
                  onSelected: (selected) {
                    if (selected) setState(() => _selectedVehicleType = type);
                  },
                );
              }).toList(),
            ),
            const SizedBox(height: 20),

            const Text('Inventory Allocation', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: InkWell(
                    onTap: () => setState(() => _inventoryCategory = 'walk_in'),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: _inventoryCategory == 'walk_in' ? AttendantTheme.success.withOpacity(0.2) : AttendantTheme.surfaceDark,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _inventoryCategory == 'walk_in' ? AttendantTheme.success : AttendantTheme.borderDark),
                      ),
                      child: const Center(
                        child: Text('Walk-In Inventory', style: TextStyle(fontWeight: FontWeight.bold)),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: InkWell(
                    onTap: () => setState(() => _inventoryCategory = 'reserved'),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: _inventoryCategory == 'reserved' ? AttendantTheme.info.withOpacity(0.2) : AttendantTheme.surfaceDark,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _inventoryCategory == 'reserved' ? AttendantTheme.info : AttendantTheme.borderDark),
                      ),
                      child: const Center(
                        child: Text('Reserved Pool', style: TextStyle(fontWeight: FontWeight.bold)),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),

            // Damage & Photo Section
            const Text('Existing Vehicle Damage / Notes (Optional)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 8),
            TextField(
              controller: _damageController,
              decoration: InputDecoration(
                hintText: 'e.g. Dent on rear fender, cracked windshield',
                prefixIcon: const Icon(LucideIcons.clipboardList, color: AttendantTheme.textMuted),
                filled: true,
                fillColor: AttendantTheme.surfaceDark,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: AttendantTheme.borderDark),
                ),
              ),
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: _hasPhotoAttached ? AttendantTheme.success : AttendantTheme.textBright,
                side: BorderSide(color: _hasPhotoAttached ? AttendantTheme.success : AttendantTheme.borderDark),
              ),
              icon: Icon(_hasPhotoAttached ? LucideIcons.check : LucideIcons.camera),
              label: Text(_hasPhotoAttached ? 'Photo Attached (1 file)' : 'Take Optional Vehicle Photo'),
              onPressed: () => setState(() => _hasPhotoAttached = !_hasPhotoAttached),
            ),
            const SizedBox(height: 28),

            AttendantButton(
              label: 'CONFIRM ENTRY & PRINT TICKET',
              backgroundColor: AttendantTheme.primary,
              icon: LucideIcons.checkSquare,
              onPressed: _submitEntry,
            ),
          ],
        ),
      ),
    );
  }
}
