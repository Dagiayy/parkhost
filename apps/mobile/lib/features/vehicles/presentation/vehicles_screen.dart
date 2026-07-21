import 'package:flutter/material.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/features/vehicles/presentation/add_edit_vehicle_screen.dart';

class Vehicle {
  final String id;
  final String plateNumber;
  final String type;
  final bool isDefault;

  Vehicle({required this.id, required this.plateNumber, required this.type, this.isDefault = false});
}

class VehiclesScreen extends StatefulWidget {
  const VehiclesScreen({super.key});

  @override
  State<VehiclesScreen> createState() => _VehiclesScreenState();
}

class _VehiclesScreenState extends State<VehiclesScreen> {
  final List<Vehicle> _vehicles = [
    Vehicle(id: '1', plateNumber: 'AA 12345', type: 'Car', isDefault: true),
    Vehicle(id: '2', plateNumber: 'B 6789', type: 'Motorcycle'),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('My Vehicles')),
      body: _vehicles.isEmpty
          ? const Center(child: Text('No vehicles added yet.'))
          : ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: _vehicles.length,
              separatorBuilder: (_, __) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final vehicle = _vehicles[index];
                return _buildVehicleCard(vehicle);
              },
            ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {
          Navigator.push(context, MaterialPageRoute(builder: (_) => const AddEditVehicleScreen()));
        },
        icon: const Icon(LucideIcons.plus),
        label: const Text('Add Vehicle'),
      ),
    );
  }

  Widget _buildVehicleCard(Vehicle vehicle) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: theme.cardColor,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: vehicle.isDefault ? theme.primaryColor : theme.dividerColor),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: theme.primaryColor.withOpacity(0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(vehicle.type == 'Motorcycle' ? LucideIcons.bike : LucideIcons.car, color: theme.primaryColor),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(vehicle.plateNumber, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    if (vehicle.isDefault) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: theme.primaryColor.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text('DEFAULT', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: theme.primaryColor)),
                      )
                    ]
                  ],
                ),
                const SizedBox(height: 4),
                Text(vehicle.type, style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 13)),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(LucideIcons.moreVertical, size: 20),
            onPressed: () {},
          )
        ],
      ),
    );
  }
}
