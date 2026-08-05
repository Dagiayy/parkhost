import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/shimmer_skeleton.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/facilities/data/facilities_api.dart';
import 'package:park_spot_attendant/features/facilities/data/facility_models.dart';

/// Real GET /facilities/:id/capacity - live occupied/available counts that update
/// automatically on every check-in, walk-in, and check-out (capacity.service.ts's
/// atomic mutations). There is no per-space "block one spot" capability in the flat
/// capacity-pool data model (the old mock's local blockedSpaces counter was fictional)
/// - what IS real and attendant-accessible is a facility-wide operational status change
/// (PATCH /facilities/:id/status includes ONFIELD_ATTENDANT), used here for "mark full".
class FacilityStatusScreen extends ConsumerStatefulWidget {
  const FacilityStatusScreen({super.key});

  @override
  ConsumerState<FacilityStatusScreen> createState() => _FacilityStatusScreenState();
}

class _FacilityStatusScreenState extends ConsumerState<FacilityStatusScreen> {
  FacilityCapacity? _capacity;
  bool _loading = true;
  String? _error;
  bool _updatingStatus = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final capacity = await ref.read(facilitiesApiProvider).getCapacity(facilityId);
      if (mounted) setState(() => _capacity = capacity);
    } catch (err) {
      if (mounted) setState(() => _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _toggleStatus() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null || _capacity == null) return;
    final next = _capacity!.operationalStatus == 'ACTIVE' ? 'FULL' : 'ACTIVE';

    setState(() => _updatingStatus = true);
    try {
      await ref.read(facilitiesApiProvider).updateOperationalStatus(facilityId, next);
      await _load();
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong)));
      }
    } finally {
      if (mounted) setState(() => _updatingStatus = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.realTimeOccupancy),
        actions: [IconButton(icon: Icon(LucideIcons.refreshCw, size: 20), onPressed: _load)],
      ),
      body: _loading
          ? const Padding(padding: EdgeInsets.all(20), child: Column(children: [AttendantCardSkeleton(height: 180), SizedBox(height: 14), AttendantCardSkeleton(height: 120)]))
          : _error != null
              ? Center(child: Padding(padding: EdgeInsets.all(24), child: Text(_error!, textAlign: TextAlign.center)))
              : _capacity == null
                  ? const SizedBox.shrink()
                  : RefreshIndicator(onRefresh: _load, child: _buildBody(_capacity!)),
    );
  }

  Widget _buildBody(FacilityCapacity c) {
    final totalAvailable = c.totalCapacity - c.totalOccupied;
    final occupancyPercentage = c.totalCapacity > 0 ? (c.totalOccupied / c.totalCapacity * 100).round() : 0;
    final isNearFull = occupancyPercentage >= 75;

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (isNearFull)
            Padding(
              padding: EdgeInsets.only(bottom: 24),
              child: Container(
                padding: EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.error.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Theme.of(context).colorScheme.error.withOpacity(0.5)),
                ),
                child: Row(
                  children: [
                    Icon(LucideIcons.alertTriangle, color: Theme.of(context).colorScheme.error, size: 24),
                    SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(AppLocalizations.of(context)!.highOccupancyAlert, style: Theme.of(context).textTheme.labelLarge?.copyWith(color: Theme.of(context).colorScheme.error)),
                          SizedBox(height: 4),
                          Text(AppLocalizations.of(context)!.facilityFullPercent(occupancyPercentage, totalAvailable), style: Theme.of(context).textTheme.bodyMedium),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),

          Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(AppLocalizations.of(context)!.overallAvailable, style: Theme.of(context).textTheme.labelLarge),
                          SizedBox(height: 4),
                          Text('$totalAvailable / ${c.totalCapacity}', style: Theme.of(context).textTheme.displayLarge),
                        ],
                      ),
                      SizedBox(
                        height: 64,
                        width: 64,
                        child: CircularProgressIndicator(
                          value: c.totalCapacity > 0 ? c.totalOccupied / c.totalCapacity : 0,
                          strokeWidth: 8,
                          backgroundColor: Theme.of(context).scaffoldBackgroundColor,
                          color: isNearFull ? Theme.of(context).colorScheme.error : Theme.of(context).primaryColor,
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 24),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: LinearProgressIndicator(
                      value: c.totalCapacity > 0 ? c.totalOccupied / c.totalCapacity : 0,
                      minHeight: 12,
                      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
                      color: isNearFull ? Theme.of(context).colorScheme.error : Theme.of(context).primaryColor,
                    ),
                  ),
                  SizedBox(height: 24),
                  Row(
                    children: [
                      Expanded(
                        child: Container(
                          padding: EdgeInsets.all(16),
                          decoration: BoxDecoration(color: Theme.of(context).scaffoldBackgroundColor, borderRadius: BorderRadius.circular(16)),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(AppLocalizations.of(context)!.reservedPool, style: Theme.of(context).textTheme.labelLarge?.copyWith(color: AttendantTheme.info)),
                              SizedBox(height: 8),
                              Text(AppLocalizations.of(context)!.spotsAvailable(c.reservableAvailable), style: Theme.of(context).textTheme.titleLarge),
                              SizedBox(height: 4),
                              Text('${c.reservableOccupied} / ${c.reservableCapacity}', style: Theme.of(context).textTheme.bodyMedium),
                            ],
                          ),
                        ),
                      ),
                      SizedBox(width: 16),
                      Expanded(
                        child: Container(
                          padding: EdgeInsets.all(16),
                          decoration: BoxDecoration(color: Theme.of(context).scaffoldBackgroundColor, borderRadius: BorderRadius.circular(16)),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(AppLocalizations.of(context)!.walkInInventory, style: Theme.of(context).textTheme.labelLarge?.copyWith(color: AttendantTheme.success)),
                              SizedBox(height: 8),
                              Text(AppLocalizations.of(context)!.spotsAvailable(c.walkinAvailable), style: Theme.of(context).textTheme.titleLarge),
                              SizedBox(height: 4),
                              Text('${c.walkinOccupied} / ${c.walkinCapacity}', style: Theme.of(context).textTheme.bodyMedium),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          SizedBox(height: 24),

          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AttendantTheme.warning,
                    side: BorderSide(color: AttendantTheme.warning, width: 1.5),
                    padding: EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  ),
                  icon: _updatingStatus ? SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: AttendantTheme.warning)) : Icon(LucideIcons.ban),
                  label: Text(
                    c.operationalStatus == 'ACTIVE' ? AppLocalizations.of(context)!.markFacilityFull : AppLocalizations.of(context)!.reopenFacility,
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                  onPressed: _updatingStatus ? null : _toggleStatus,
                ),
              ),
            ],
          ),
          SizedBox(height: 8),
          Text(AppLocalizations.of(context)!.facilityWideNotPerSpace, style: Theme.of(context).textTheme.labelSmall),
          SizedBox(height: 40),
        ],
      ),
    );
  }
}
