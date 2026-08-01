import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/features/facilities/data/facilities_api.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/features/spot_details/presentation/spot_details_sheet.dart';
import 'package:park_spot/providers/saved_spots_provider.dart';

/// savedSpotsProvider now stores real facility ids (toggled from SpotDetailsSheet's
/// heart button) - was cross-referencing MockData.spots, so nothing saved from the real
/// app would ever show up here. Fetches each saved facility's real detail; a facility
/// that's since been removed/deactivated is silently dropped rather than crashing.
class SavedSpotsScreen extends ConsumerStatefulWidget {
  const SavedSpotsScreen({super.key});

  @override
  ConsumerState<SavedSpotsScreen> createState() => _SavedSpotsScreenState();
}

class _SavedSpotsScreenState extends ConsumerState<SavedSpotsScreen> {
  final Map<String, FacilityDetail> _cache = {};
  Set<String> _lastIds = {};
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _sync());
  }

  Future<void> _sync() async {
    final ids = ref.read(savedSpotsProvider);
    if (setEquals(ids, _lastIds)) return;
    setState(() => _loading = true);
    final api = ref.read(facilitiesApiProvider);
    _cache.removeWhere((id, _) => !ids.contains(id));
    for (final id in ids) {
      if (_cache.containsKey(id)) continue;
      try {
        _cache[id] = await api.getById(id);
      } catch (_) {
        // Facility no longer available - just omit it.
      }
    }
    if (!mounted) return;
    setState(() {
      _lastIds = ids;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(savedSpotsProvider, (previous, next) => _sync());
    final spots = _cache.values.toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.savedSpots),
        centerTitle: false,
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: _loading && spots.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : spots.isEmpty
              ? _buildEmptyState(context)
              : ListView.separated(
                  padding: const EdgeInsets.all(20),
                  itemCount: spots.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 16),
                  itemBuilder: (context, index) => _buildSpotCard(context, spots[index]),
                ),
    );
  }

  Widget _buildEmptyState(BuildContext context) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Theme.of(context).primaryColor.withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: Icon(LucideIcons.heartCrack, size: 64, color: Theme.of(context).primaryColor),
          ),
          const SizedBox(height: 24),
          Text(
            AppLocalizations.of(context)!.noSavedSpots,
            style: Theme.of(context).textTheme.displayLarge?.copyWith(fontSize: 24),
          ),
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.tapHeartToSave,
            textAlign: TextAlign.center,
            style: TextStyle(color: Theme.of(context).textTheme.bodyMedium?.color),
          ),
        ],
      ),
    );
  }

  Widget _buildSpotCard(BuildContext context, FacilityDetail facility) {
    final theme = Theme.of(context);
    return Container(
      decoration: BoxDecoration(
        color: theme.cardColor,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 15, offset: const Offset(0, 5)),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () {
            showModalBottomSheet(
              context: context,
              isScrollControlled: true,
              backgroundColor: Colors.transparent,
              builder: (context) => SpotDetailsSheet(facilityId: facility.id),
            );
          },
          child: Row(
            children: [
              Container(
                width: 100,
                height: 100,
                color: theme.primaryColor.withOpacity(0.08),
                child: Icon(LucideIcons.parkingCircle, size: 36, color: theme.primaryColor),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              facility.name,
                              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Text(
                            '${facility.pricePerHour.toStringAsFixed(0)} ETB/hr',
                            style: TextStyle(fontWeight: FontWeight.bold, color: theme.primaryColor),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        facility.address,
                        style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 13),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Icon(LucideIcons.checkCircle, size: 14, color: theme.colorScheme.secondary),
                          const SizedBox(width: 4),
                          Text('${facility.reservableAvailable} spaces available', style: TextStyle(fontSize: 12)),
                          const Spacer(),
                          GestureDetector(
                            onTap: () => ref.read(savedSpotsProvider.notifier).toggleSpot(facility.id),
                            child: Icon(LucideIcons.heart, size: 20, color: theme.primaryColor),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
