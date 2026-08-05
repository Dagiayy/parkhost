import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/vehicles/data/vehicle_models.dart';
import 'package:park_spot/features/vehicles/data/vehicles_api.dart';
import 'package:park_spot/features/vehicles/presentation/add_edit_vehicle_screen.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:park_spot/shared/widgets/list_skeleton.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real GET/PATCH/DELETE /vehicles + set-default - was 2 hardcoded entries with a
/// disconnected local Vehicle model and a dead "..." menu button.
class VehiclesScreen extends ConsumerStatefulWidget {
  const VehiclesScreen({super.key});

  @override
  ConsumerState<VehiclesScreen> createState() => _VehiclesScreenState();
}

class _VehiclesScreenState extends ConsumerState<VehiclesScreen> {
  List<Vehicle> _vehicles = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final vehicles = await ref.read(vehiclesApiProvider).list();
      if (!mounted) return;
      setState(() {
        _vehicles = vehicles;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err is ApiException ? err.message : 'Failed to load vehicles';
        _loading = false;
      });
    }
  }

  Future<void> _setDefault(Vehicle v) async {
    try {
      await ref.read(vehiclesApiProvider).setDefault(v.id);
      _load();
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err is ApiException ? err.message : 'Failed to set default')));
    }
  }

  Future<void> _delete(Vehicle v) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusLg)),
        title: Text('Remove Vehicle'),
        content: Text('Remove ${v.plateNumber} from your account?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text('Cancel')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: Text('Remove', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await ref.read(vehiclesApiProvider).delete(v.id);
      _load();
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err is ApiException ? err.message : 'Failed to remove vehicle')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppLocalizations.of(context)!.myVehicles), actions: [IconButton(icon: Icon(LucideIcons.refreshCw), onPressed: _load)]),
      body: _loading
          ? const ListSkeleton()
          : _error != null
              ? Center(child: Text(_error!))
              : _vehicles.isEmpty
                  ? _buildEmptyState(context)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.all(AppTheme.spaceLg),
                        itemCount: _vehicles.length,
                        separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spaceMd),
                        itemBuilder: (context, index) => _buildVehicleCard(_vehicles[index]),
                      ),
                    ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () async {
          final saved = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const AddEditVehicleScreen()));
          if (saved == true) _load();
        },
        icon: Icon(LucideIcons.plus),
        label: Text('Add Vehicle'),
      ),
    );
  }

  Widget _buildEmptyState(BuildContext context) {
    final theme = Theme.of(context);
    final l10n = AppLocalizations.of(context)!;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppTheme.spaceXl),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(AppTheme.spaceLg),
              decoration: BoxDecoration(color: theme.primaryColor.withOpacity(0.1), shape: BoxShape.circle),
              child: Icon(LucideIcons.car, size: 64, color: theme.primaryColor),
            ),
            const SizedBox(height: AppTheme.spaceLg),
            Text(l10n.noVehiclesYet, style: theme.textTheme.displayLarge?.copyWith(fontSize: 24)),
            const SizedBox(height: AppTheme.spaceSm),
            Text(
              l10n.addVehicleToGetStarted,
              textAlign: TextAlign.center,
              style: TextStyle(color: theme.textTheme.bodyMedium?.color),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVehicleCard(Vehicle vehicle) {
    final theme = Theme.of(context);
    return PremiumCard(
      outerRadius: AppTheme.radiusLg,
      innerColor: vehicle.isDefault ? theme.primaryColor.withOpacity(0.04) : null,
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: theme.primaryColor.withOpacity(0.1), borderRadius: BorderRadius.circular(AppTheme.radiusSm)),
            child: Icon(vehicle.vehicleType == VehicleType.motorcycle ? LucideIcons.bike : LucideIcons.car, color: theme.primaryColor),
          ),
          const SizedBox(width: AppTheme.spaceMd),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(vehicle.plateNumber, style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    if (vehicle.isDefault) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: theme.primaryColor.withOpacity(0.1), borderRadius: BorderRadius.circular(4)),
                        child: Text('DEFAULT', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: theme.primaryColor)),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 4),
                Text(vehicle.vehicleType.label, style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 13)),
              ],
            ),
          ),
          PopupMenuButton<String>(
            icon: Icon(LucideIcons.moreVertical, size: 20),
            onSelected: (action) {
              if (action == 'default') _setDefault(vehicle);
              if (action == 'edit') {
                Navigator.push(context, MaterialPageRoute(builder: (_) => AddEditVehicleScreen(vehicle: vehicle))).then((saved) {
                  if (saved == true) _load();
                });
              }
              if (action == 'delete') _delete(vehicle);
            },
            itemBuilder: (context) => [
              if (!vehicle.isDefault) const PopupMenuItem(value: 'default', child: Text('Set as Default')),
              const PopupMenuItem(value: 'edit', child: Text('Edit')),
              const PopupMenuItem(value: 'delete', child: Text('Remove', style: TextStyle(color: Colors.red))),
            ],
          ),
        ],
      ),
    );
  }
}
