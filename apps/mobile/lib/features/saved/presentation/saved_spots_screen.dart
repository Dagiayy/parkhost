import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/features/facilities/data/facilities_api.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';
import 'package:park_spot/features/spot_details/presentation/spot_details_sheet.dart';
import 'package:park_spot/providers/saved_spots_provider.dart';
import 'package:park_spot/shared/widgets/list_skeleton.dart';
import 'package:park_spot/shared/widgets/shimmer_skeleton.dart';
import 'package:park_spot/core/theme/app_theme.dart';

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
  Set<String>? _lastIds;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _sync());
  }

  Future<void> _sync() async {
    final ids = ref.read(savedSpotsProvider);
    if (_lastIds != null && setEquals(ids, _lastIds!)) return;
    
    if (ids.isEmpty) {
      if (!mounted) return;
      setState(() {
        _lastIds = Set.from(ids);
        _cache.clear();
        _loading = false;
      });
      return;
    }

    final api = ref.read(facilitiesApiProvider);
    _cache.removeWhere((id, _) => !ids.contains(id));
    
    final missingIds = ids.where((id) => !_cache.containsKey(id)).toList();
    if (_cache.isEmpty && missingIds.isNotEmpty) {
      setState(() => _loading = true);
    }
    
    if (missingIds.isNotEmpty) {
      await Future.wait(missingIds.map((id) async {
        try {
          final detail = await api.getById(id);
          _cache[id] = detail;
        } catch (_) {}
      }));
    }
    
    if (!mounted) return;
    setState(() {
      _lastIds = Set.from(ids);
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(savedSpotsProvider, (previous, next) => _sync());
    final spots = _cache.values.toList();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          AppLocalizations.of(context)!.savedSpots,
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: -0.5),
        ),
        centerTitle: false,
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: _loading && spots.isEmpty
          ? ListView.separated(
              padding: const EdgeInsets.all(20),
              itemCount: 4,
              separatorBuilder: (_, __) => const SizedBox(height: 14),
              itemBuilder: (_, __) => const SavedSpotSkeleton(),
            )
          : spots.isEmpty
              ? _buildEmptyState(context)
              : ListView.separated(
                  padding: const EdgeInsets.all(20),
                  itemCount: spots.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 14),
                  itemBuilder: (context, index) => _buildSpotCard(context, spots[index]),
                ),
    );
  }

  Widget _buildEmptyState(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF26262B) : const Color(0xFFF4F4F6),
              shape: BoxShape.circle,
            ),
            child: Icon(LucideIcons.heart, size: 48, color: isDark ? AppTheme.accentDark : const Color(0xFF111111)),
          ),
          const SizedBox(height: 20),
          Text(
            AppLocalizations.of(context)!.noSavedSpots,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.4,
              color: isDark ? Colors.white : const Color(0xFF111111),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.tapHeartToSave,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: isDark ? const Color(0xFFD8D8D8) : const Color(0xFF4B5563),
              fontSize: 14,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSpotCard(BuildContext context, FacilityDetail facility) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
        borderRadius: BorderRadius.circular(24),
        boxShadow: AppTheme.softShadow(dark: isDark),
        border: Border.all(
          color: isDark ? AppTheme.borderDark : AppTheme.borderLight,
          width: 0.8,
        ),
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(24),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () {
            showModalBottomSheet(
              context: context,
              isScrollControlled: true,
              backgroundColor: Colors.transparent,
              builder: (context) => SpotDetailsSheet(facilityId: facility.id),
            );
          },
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Container(
                  width: 76,
                  height: 76,
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF26262B) : const Color(0xFFF4F4F6),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Center(
                    child: Icon(
                      LucideIcons.parkingCircle,
                      size: 32,
                      color: isDark ? AppTheme.accentDark : AppTheme.accentLight,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              facility.name,
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16, letterSpacing: -0.3),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          GestureDetector(
                            onTap: () => ref.read(savedSpotsProvider.notifier).toggleSpot(facility.id),
                            child: const Icon(LucideIcons.heart, size: 20, color: Colors.redAccent),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        facility.address,
                        style: const TextStyle(color: Color(0xFF8A8A93), fontSize: 13),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: isDark ? const Color(0xFF26262B) : const Color(0xFF111111),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              '${facility.pricePerHour.toStringAsFixed(0)} ETB/hr',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Colors.white),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '${facility.reservableAvailable} spaces',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: facility.reservableAvailable > 0 ? Colors.green : Colors.orange,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
