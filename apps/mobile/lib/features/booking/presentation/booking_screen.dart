import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/constants/mock_data.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/features/booking/presentation/active_booking_screen.dart';

class BookingScreen extends ConsumerStatefulWidget {
  final ParkingSpot spot;

  const BookingScreen({super.key, required this.spot});

  @override
  ConsumerState<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends ConsumerState<BookingScreen> {
  bool _isLoading = false;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final hours = ref.watch(selectedDurationHoursProvider);
    final selectedDate = ref.watch(selectedDateProvider);
    final bookingType = ref.watch(selectedBookingTypeProvider);
    
    const serviceFee = 2.00;
    double bookingFee = 0;
    double deposit = 0;
    
    if (bookingType == BookingType.early) {
      bookingFee = 3.00;
    } else if (bookingType == BookingType.veryEarly) {
      deposit = 5.00;
    }

    final subtotal = (widget.spot.pricePerHour * hours);
    final total = subtotal + serviceFee + bookingFee;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Checkout'),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Spot info summary
            Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.network(
                    widget.spot.imageUrls.first,
                    width: 80,
                    height: 80,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(widget.spot.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
                      const SizedBox(height: 4),
                      Text(widget.spot.address, style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 14)),
                    ],
                  ),
                )
              ],
            ),
            
            const SizedBox(height: 32),
            const Text('Booking Type', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: _BookingTypeCard(
                    title: 'On Route',
                    subtitle: 'Standard',
                    isSelected: bookingType == BookingType.onRoute,
                    onTap: () => ref.read(selectedBookingTypeProvider.notifier).state = BookingType.onRoute,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _BookingTypeCard(
                    title: 'Early',
                    subtitle: '+\$3 Fee',
                    isSelected: bookingType == BookingType.early,
                    onTap: () => ref.read(selectedBookingTypeProvider.notifier).state = BookingType.early,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _BookingTypeCard(
                    title: 'Pre-book',
                    subtitle: '\$5 Deposit',
                    isSelected: bookingType == BookingType.veryEarly,
                    onTap: () => ref.read(selectedBookingTypeProvider.notifier).state = BookingType.veryEarly,
                  ),
                ),
              ],
            ),
            
            const SizedBox(height: 32),
            const Text('Select Time', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            
            // Date & Time Selector (Simplified for UI)
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: theme.cardColor,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Start', style: TextStyle(fontSize: 16)),
                      TextButton.icon(
                        icon: const Icon(LucideIcons.calendar),
                        label: Text(DateFormat('MMM dd, h:mm a').format(selectedDate)),
                        onPressed: () {},
                      ),
                    ],
                  ),
                  const Divider(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Duration', style: TextStyle(fontSize: 16)),
                      Row(
                        children: [
                          IconButton(
                            icon: const Icon(LucideIcons.minusCircle),
                            onPressed: hours > 1 ? () => ref.read(selectedDurationHoursProvider.notifier).state-- : null,
                          ),
                          Text('$hours hrs', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                          IconButton(
                            icon: const Icon(LucideIcons.plusCircle),
                            onPressed: () => ref.read(selectedDurationHoursProvider.notifier).state++,
                          ),
                        ],
                      )
                    ],
                  ),
                ],
              ),

            ),

            const SizedBox(height: 32),
            const Text('Select Vehicle', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: theme.cardColor,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.car, color: AppTheme.primary),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('AA 12345 (Car)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
                        Text('Default', style: TextStyle(fontSize: 12, color: Colors.grey)),
                      ],
                    ),
                  ),
                  TextButton(onPressed: () {}, child: const Text('Change')),
                ],
              ),
            ),

            const SizedBox(height: 32),
            const Text('Payment Method', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: theme.cardColor,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.creditCard, color: AppTheme.primary),
                  const SizedBox(width: 12),
                  const Text('•••• 4242', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
                  const Spacer(),
                  TextButton(onPressed: () {}, child: const Text('Change')),
                ],
              ),
            ),

            const SizedBox(height: 32),
            
            // Price Breakdown Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: theme.cardColor,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: theme.dividerColor.withOpacity(0.1)),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('\$${widget.spot.pricePerHour} x $hours hours', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                      Text('\$${subtotal.toStringAsFixed(2)}'),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Service Fee', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                      Text('\$${serviceFee.toStringAsFixed(2)}'),
                    ],
                  ),
                  if (bookingFee > 0) ...[
                    const SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Early Booking Fee', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                        Text('\$${bookingFee.toStringAsFixed(2)}'),
                      ],
                    ),
                  ],
                  const SizedBox(height: 16),
                  const Divider(),
                  const SizedBox(height: 16),
                  if (bookingType == BookingType.veryEarly) ...[
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Due Now (Deposit)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                        Text('\$${deposit.toStringAsFixed(2)}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.primary)),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Due Later', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                        Text('\$${(total - deposit).toStringAsFixed(2)}'),
                      ],
                    ),
                  ] else ...[
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Total', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                        Text('\$${total.toStringAsFixed(2)}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.primary)),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: PrimaryButton(
            text: bookingType == BookingType.veryEarly ? 'Pay \$${deposit.toStringAsFixed(2)} Deposit' : 'Pay \$${total.toStringAsFixed(2)}',
            isLoading: _isLoading,
            onPressed: () async {
              setState(() => _isLoading = true);
              await Future.delayed(const Duration(seconds: 2));
              if (!mounted) return;
              setState(() => _isLoading = false);
              
              Navigator.pushAndRemoveUntil(
                context,
                MaterialPageRoute(
                  builder: (context) => ActiveBookingScreen(
                    spot: widget.spot,
                    endTime: selectedDate.add(Duration(hours: hours)),
                  ),
                ),
                (route) => route.isFirst,
              );
            },
          ),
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

  const _BookingTypeCard({
    required this.title,
    required this.subtitle,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primary.withOpacity(0.1) : Theme.of(context).cardColor,
          border: Border.all(color: isSelected ? AppTheme.primary : Theme.of(context).dividerColor.withOpacity(0.1)),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          children: [
            Text(title, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: isSelected ? AppTheme.primary : null), textAlign: TextAlign.center),
            const SizedBox(height: 4),
            Text(subtitle, style: TextStyle(fontSize: 11, color: isSelected ? AppTheme.primary : Theme.of(context).textTheme.bodySmall?.color)),
          ],
        ),
      ),
    );
  }
}
