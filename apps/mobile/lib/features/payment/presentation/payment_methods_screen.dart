import 'package:flutter/material.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/theme/app_theme.dart';

class PaymentMethodsScreen extends StatefulWidget {
  const PaymentMethodsScreen({super.key});

  @override
  State<PaymentMethodsScreen> createState() => _PaymentMethodsScreenState();
}

class _PaymentMethodsScreenState extends State<PaymentMethodsScreen> {
  String _selectedMethod = 'card_1';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Payment Methods')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('Credit / Debit Cards', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.grey)),
          const SizedBox(height: 12),
          _buildPaymentMethodTile(
            id: 'card_1',
            title: 'Visa ending in 4242',
            icon: LucideIcons.creditCard,
            isDefault: true,
          ),
          const SizedBox(height: 12),
          _buildAddButton('Add New Card'),
          
          const SizedBox(height: 32),
          Text('Mobile Money', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.grey)),
          const SizedBox(height: 12),
          _buildPaymentMethodTile(
            id: 'momo_1',
            title: '+1 (555) 012-3456',
            icon: LucideIcons.smartphone,
            isDefault: false,
          ),
          const SizedBox(height: 12),
          _buildAddButton('Add Mobile Money'),

          const SizedBox(height: 32),
          Text('Cash & Other', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.grey)),
          const SizedBox(height: 12),
          _buildPaymentMethodTile(
            id: 'cash',
            title: 'Pay with Cash (at facility)',
            subtitle: 'Only available at supported locations',
            icon: LucideIcons.banknote,
            isDefault: false,
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentMethodTile({
    required String id,
    required String title,
    required IconData icon,
    required bool isDefault,
    String? subtitle,
  }) {
    final theme = Theme.of(context);
    final isSelected = _selectedMethod == id;

    return GestureDetector(
      onTap: () => setState(() => _selectedMethod = id),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: theme.cardColor,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: isSelected ? Theme.of(context).primaryColor : theme.dividerColor.withOpacity(0.1)),
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: isSelected ? Theme.of(context).primaryColor.withOpacity(0.1) : Colors.grey.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, color: isSelected ? Theme.of(context).primaryColor : Colors.grey),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                  if (subtitle != null) ...[
                    const SizedBox(height: 4),
                    Text(subtitle, style: TextStyle(fontSize: 12, color: Colors.grey)),
                  ]
                ],
              ),
            ),
            if (isSelected)
              Icon(LucideIcons.checkCircle2, color: Theme.of(context).primaryColor)
            else if (isDefault)
              Text('Default', style: TextStyle(color: Colors.grey, fontSize: 12))
          ],
        ),
      ),
    );
  }

  Widget _buildAddButton(String text) {
    return OutlinedButton.icon(
      onPressed: () {},
      icon: Icon(LucideIcons.plus, size: 18),
      label: Text(text),
      style: OutlinedButton.styleFrom(
        padding: const EdgeInsets.symmetric(vertical: 16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }
}
