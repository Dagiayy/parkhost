import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/vehicles/data/vehicle_models.dart';
import 'package:park_spot/features/vehicles/data/vehicles_api.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real POST/PATCH /vehicles - real VehicleType enum (MOTORCYCLE/SMALL_CAR/SEDAN/SUV/
/// MINIBUS/DELIVERY) replacing the fake 'Car'/'Motorcycle'/'SUV-Truck'/'EV' list, and
/// "Save Vehicle" actually persists instead of just popping the screen.
class AddEditVehicleScreen extends ConsumerStatefulWidget {
  final Vehicle? vehicle;

  const AddEditVehicleScreen({super.key, this.vehicle});

  @override
  ConsumerState<AddEditVehicleScreen> createState() => _AddEditVehicleScreenState();
}

class _AddEditVehicleScreenState extends ConsumerState<AddEditVehicleScreen> {
  late final TextEditingController _plateController;
  late VehicleType _selectedType;
  bool _isDefault = false;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _plateController = TextEditingController(text: widget.vehicle?.plateNumber ?? '');
    _selectedType = widget.vehicle?.vehicleType ?? VehicleType.sedan;
    _isDefault = widget.vehicle?.isDefault ?? false;
  }

  @override
  void dispose() {
    _plateController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_plateController.text.trim().isEmpty) {
      setState(() => _error = 'Enter a license plate number.');
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final api = ref.read(vehiclesApiProvider);
      if (widget.vehicle != null) {
        await api.update(widget.vehicle!.id, plateNumber: _plateController.text.trim(), vehicleType: _selectedType);
        if (_isDefault && !widget.vehicle!.isDefault) await api.setDefault(widget.vehicle!.id);
      } else {
        final created = await api.create(plateNumber: _plateController.text.trim(), vehicleType: _selectedType, isDefault: _isDefault);
        if (_isDefault && !created.isDefault) await api.setDefault(created.id);
      }
      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (err) {
      setState(() {
        _saving = false;
        _error = err is ApiException ? err.message : 'Failed to save vehicle';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.vehicle != null ? 'Edit Vehicle' : 'Add Vehicle')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppTheme.spaceLg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              PremiumCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    TextField(
                      controller: _plateController,
                      textCapitalization: TextCapitalization.characters,
                      decoration: const InputDecoration(
                        labelText: 'License Plate Number',
                        hintText: 'e.g. AA-12345',
                        border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm))),
                      ),
                    ),
                    const SizedBox(height: AppTheme.spaceMd),
                    DropdownButtonFormField<VehicleType>(
                      value: _selectedType,
                      decoration: const InputDecoration(labelText: 'Vehicle Type', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                      items: VehicleType.values.map((type) => DropdownMenuItem(value: type, child: Text(type.label))).toList(),
                      onChanged: (value) {
                        if (value != null) setState(() => _selectedType = value);
                      },
                    ),
                    const SizedBox(height: AppTheme.spaceSm),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Set as Default Vehicle', style: TextStyle(fontWeight: FontWeight.bold)),
                      subtitle: const Text('Use this vehicle for fast bookings.'),
                      value: _isDefault,
                      onChanged: (val) => setState(() => _isDefault = val),
                    ),
                  ],
                ),
              ),
              if (_error != null) ...[
                const SizedBox(height: AppTheme.spaceMd),
                Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
              ],
              const SizedBox(height: AppTheme.spaceXl),
              PrimaryButton(
                text: 'Save Vehicle',
                isLoading: _saving,
                onPressed: _saving ? null : _save,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
