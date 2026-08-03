import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/bookings/data/bookings_api.dart';
import 'package:park_spot/features/facilities/data/facilities_api.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/features/vehicles/data/vehicle_models.dart';
import 'package:park_spot/features/vehicles/data/vehicles_api.dart';
import 'package:park_spot/features/vehicles/presentation/add_edit_vehicle_screen.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/features/booking/presentation/active_booking_screen.dart';

const _paymentMethodLabels = {'MOBILE_MONEY': 'Mobile Money', 'BANK': 'Bank Transfer'};

/// Real POST /driver/bookings + POST /bookings/:id/confirm-mock - was a hardcoded
/// vehicle, a hardcoded "•••• 4242" card, and a Future.delayed(2s) fake payment that
/// never created a real booking at all. The price shown before reserving is a real
/// GET /facilities/:id/price-quote estimate; the exact subtotal/fees/total only become
/// final once the real booking exists (server-computed), same two-step reality this
/// backend actually has - both calls just happen back-to-back on one "Pay" tap.
class BookingScreen extends ConsumerStatefulWidget {
  final FacilityDetail facility;

  const BookingScreen({super.key, required this.facility});

  @override
  ConsumerState<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends ConsumerState<BookingScreen> {
  bool _isLoading = false;
  bool _loadingQuote = false;
  String? _error;
  List<Vehicle> _vehicles = [];
  Vehicle? _selectedVehicle;
  String _paymentMethod = 'MOBILE_MONEY';
  FacilityPriceQuote? _quote;

  @override
  void initState() {
    super.initState();
    // selectedDateProvider isn't autoDispose, so without this it keeps whatever moment
    // it was first ever read across the app's lifetime - stale by more than the
    // backend's 5-minute grace period (createBookingSchema) if the driver browses for a
    // while before landing here, which the backend correctly rejects but this screen
    // never re-primes on its own.
    ref.read(selectedDateProvider.notifier).state = DateTime.now();
    _loadVehicles();
    _loadQuote();
  }

  Future<void> _loadVehicles() async {
    try {
      final vehicles = await ref.read(vehiclesApiProvider).list();
      if (!mounted) return;
      setState(() {
        _vehicles = vehicles;
        _selectedVehicle = vehicles.where((v) => v.isDefault).isNotEmpty ? vehicles.firstWhere((v) => v.isDefault) : (vehicles.isNotEmpty ? vehicles.first : null);
      });
    } catch (_) {}
  }

  Future<void> _loadQuote() async {
    setState(() => _loadingQuote = true);
    final start = ref.read(selectedDateProvider);
    final end = start.add(Duration(hours: ref.read(selectedDurationHoursProvider)));
    try {
      final quote = await ref.read(facilitiesApiProvider).getPriceQuote(widget.facility.id, start, end);
      if (mounted) setState(() => _quote = quote);
    } catch (_) {
      if (mounted) setState(() => _quote = null);
    } finally {
      if (mounted) setState(() => _loadingQuote = false);
    }
  }

  Future<void> _pickStartTime() async {
    final current = ref.read(selectedDateProvider);
    final date = await showDatePicker(context: context, initialDate: current, firstDate: DateTime.now(), lastDate: DateTime.now().add(const Duration(days: 90)));
    if (date == null || !mounted) return;
    final time = await showTimePicker(context: context, initialTime: TimeOfDay.fromDateTime(current));
    if (time == null) return;
    ref.read(selectedDateProvider.notifier).state = DateTime(date.year, date.month, date.day, time.hour, time.minute);
    _loadQuote();
  }

  Future<void> _addVehicle() async {
    final created = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const AddEditVehicleScreen()));
    if (created == true) _loadVehicles();
  }

  Future<void> _pay() async {
    if (_selectedVehicle == null) {
      setState(() => _error = 'Add a vehicle before reserving.');
      return;
    }
    setState(() {
      _isLoading = true;
      _error = null;
    });

    final start = ref.read(selectedDateProvider);
    final end = start.add(Duration(hours: ref.read(selectedDurationHoursProvider)));

    final bookingTypeWire = switch (ref.read(selectedBookingTypeProvider)) {
      BookingType.onRoute => 'INSTANT',
      BookingType.early => 'EARLY',
      BookingType.veryEarly => 'VERY_EARLY',
    };

    try {
      final created = await ref.read(bookingsApiProvider).create(facilityId: widget.facility.id, vehicleId: _selectedVehicle!.id, startTime: start, endTime: end, bookingType: bookingTypeWire);
      final confirmed = await ref.read(bookingsApiProvider).confirmPayment(created.id, _paymentMethod);
      if (!mounted) return;
      setState(() => _isLoading = false);
      Navigator.pushAndRemoveUntil(context, MaterialPageRoute(builder: (context) => ActiveBookingScreen(booking: confirmed)), (route) => route.isFirst);
    } catch (err) {
      setState(() {
        _isLoading = false;
        _error = err is ApiException ? err.message : 'Failed to complete booking';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final hours = ref.watch(selectedDurationHoursProvider);
    final selectedDate = ref.watch(selectedDateProvider);
    final bookingType = ref.watch(selectedBookingTypeProvider);

    return Scaffold(
      appBar: AppBar(title: Text('Checkout'), backgroundColor: Colors.transparent, elevation: 0),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(color: theme.primaryColor.withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                  child: Icon(LucideIcons.parkingCircle, color: theme.primaryColor),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(widget.facility.name, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
                      const SizedBox(height: 4),
                      Text(widget.facility.address, style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 14)),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 32),
            Text('Booking Type', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(child: _BookingTypeCard(title: 'On Route', subtitle: 'Standard', isSelected: bookingType == BookingType.onRoute, onTap: () => ref.read(selectedBookingTypeProvider.notifier).state = BookingType.onRoute)),
                const SizedBox(width: 12),
                Expanded(child: _BookingTypeCard(title: 'Early', subtitle: 'Reserve ahead', isSelected: bookingType == BookingType.early, onTap: () => ref.read(selectedBookingTypeProvider.notifier).state = BookingType.early)),
                const SizedBox(width: 12),
                Expanded(child: _BookingTypeCard(title: 'Pre-book', subtitle: 'Far ahead', isSelected: bookingType == BookingType.veryEarly, onTap: () => ref.read(selectedBookingTypeProvider.notifier).state = BookingType.veryEarly)),
              ],
            ),
            const SizedBox(height: 32),
            Text('Select Time', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: theme.cardColor, borderRadius: BorderRadius.circular(16)),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Start', style: TextStyle(fontSize: 16)),
                      TextButton.icon(icon: Icon(LucideIcons.calendar), label: Text(DateFormat('MMM dd, h:mm a').format(selectedDate)), onPressed: _pickStartTime),
                    ],
                  ),
                  const Divider(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Duration', style: TextStyle(fontSize: 16)),
                      Row(
                        children: [
                          IconButton(
                            icon: Icon(LucideIcons.minusCircle),
                            onPressed: hours > 1
                                ? () {
                                    ref.read(selectedDurationHoursProvider.notifier).state--;
                                    _loadQuote();
                                  }
                                : null,
                          ),
                          Text('$hours hrs', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                          IconButton(
                            icon: Icon(LucideIcons.plusCircle),
                            onPressed: () {
                              ref.read(selectedDurationHoursProvider.notifier).state++;
                              _loadQuote();
                            },
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Select Vehicle', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                TextButton.icon(onPressed: _addVehicle, icon: Icon(LucideIcons.plus, size: 16), label: Text('Add')),
              ],
            ),
            const SizedBox(height: 8),
            if (_vehicles.isEmpty)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: theme.cardColor, borderRadius: BorderRadius.circular(16)),
                child: Text('No vehicles on your account yet. Add one to reserve.', style: TextStyle(color: Colors.grey)),
              )
            else
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                decoration: BoxDecoration(color: theme.cardColor, borderRadius: BorderRadius.circular(16)),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<Vehicle>(
                    value: _selectedVehicle,
                    isExpanded: true,
                    items: _vehicles.map((v) => DropdownMenuItem(value: v, child: Text('${v.plateNumber} (${v.vehicleType.label})'))).toList(),
                    onChanged: (v) => setState(() => _selectedVehicle = v),
                  ),
                ),
              ),
            const SizedBox(height: 32),
            Text('Payment Method', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              decoration: BoxDecoration(color: theme.cardColor, borderRadius: BorderRadius.circular(16)),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  value: _paymentMethod,
                  isExpanded: true,
                  items: _paymentMethodLabels.entries.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value))).toList(),
                  onChanged: (v) => setState(() => _paymentMethod = v!),
                ),
              ),
            ),
            const SizedBox(height: 32),
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(color: theme.cardColor, borderRadius: BorderRadius.circular(16), border: Border.all(color: theme.dividerColor.withOpacity(0.1))),
              child: _loadingQuote
                  ? const Center(child: Padding(padding: EdgeInsets.all(8), child: CircularProgressIndicator()))
                  : _quote == null
                      ? Text('Pricing not configured for this facility yet.', style: TextStyle(color: Colors.grey))
                      : Column(
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text('Estimated total ($hours hrs, ${_quote!.strategy} rate)', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                                Text('${_quote!.subtotal.toStringAsFixed(2)} ETB'),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text('Final amount is computed by the server when your reservation is created.', style: TextStyle(fontSize: 12, color: Colors.grey)),
                          ],
                        ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 16),
              Text(_error!, style: TextStyle(color: theme.colorScheme.error)),
            ],
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: PrimaryButton(text: 'Reserve & Pay', isLoading: _isLoading, onPressed: _vehicles.isEmpty ? null : _pay),
        ),
      ),
    );
  }
}

class _BookingTypeCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final bool isSelected;
  final VoidCallback onTap;

  const _BookingTypeCard({required this.title, required this.subtitle, required this.isSelected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
        decoration: BoxDecoration(
          color: isSelected ? Theme.of(context).primaryColor.withOpacity(0.1) : Theme.of(context).cardColor,
          border: Border.all(color: isSelected ? Theme.of(context).primaryColor : Theme.of(context).dividerColor.withOpacity(0.1)),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          children: [
            Text(title, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: isSelected ? Theme.of(context).primaryColor : null), textAlign: TextAlign.center),
            const SizedBox(height: 4),
            Text(subtitle, style: TextStyle(fontSize: 11, color: isSelected ? Theme.of(context).primaryColor : Theme.of(context).textTheme.bodySmall?.color)),
          ],
        ),
      ),
    );
  }
}
