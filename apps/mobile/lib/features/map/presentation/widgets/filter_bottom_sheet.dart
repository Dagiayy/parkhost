import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/core/theme/app_theme.dart';

const _amenityLabels = {
  'isCovered': 'Covered Parking',
  'hasSecurityGuard': 'Security Guard',
  'hasCctv': 'CCTV',
  'allowsOvernight': 'Overnight Parking',
  'isAccessible': 'Accessible (Disabled)',
};

const _sortLabels = {'nearest': 'Nearest', 'price_asc': 'Lowest Price', 'availability_desc': 'Highest Availability'};

/// Real filters - every control here writes to a provider the map screen's search call
/// actually reads (SearchFacilitiesParams' real minPrice/maxPrice/sort/amenity params).
/// The old version's sliders/chips updated only local widget state that nothing consumed.
class FilterBottomSheet extends ConsumerStatefulWidget {
  const FilterBottomSheet({super.key});

  @override
  ConsumerState<FilterBottomSheet> createState() => _FilterBottomSheetState();
}

class _FilterBottomSheetState extends ConsumerState<FilterBottomSheet> {
  late double _maxPrice;
  late String? _sortBy;
  late Set<String> _selectedAmenities;

  @override
  void initState() {
    super.initState();
    _maxPrice = ref.read(maxPriceFilterProvider) ?? 200;
    _sortBy = ref.read(sortFilterProvider);
    _selectedAmenities = {...ref.read(activeAmenityFiltersProvider)};
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(color: Theme.of(context).scaffoldBackgroundColor, borderRadius: const BorderRadius.vertical(top: Radius.circular(AppTheme.radiusLg))),
      child: SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.all(AppTheme.spaceMd),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Filters & Sorting', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  IconButton(icon: Icon(LucideIcons.x), onPressed: () => Navigator.pop(context)),
                ],
              ),
            ),
            Flexible(
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                shrinkWrap: true,
                children: [
                  Text('Sort By', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 12),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: _sortLabels.entries.map((entry) {
                        final isSelected = _sortBy == entry.key;
                        return Padding(
                          padding: const EdgeInsets.only(right: AppTheme.spaceSm),
                          child: FilterChip(
                            label: Text(entry.value),
                            selected: isSelected,
                            onSelected: (_) => setState(() => _sortBy = entry.key),
                            selectedColor: Theme.of(context).primaryColor.withOpacity(0.2),
                            checkmarkColor: Theme.of(context).primaryColor,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999), side: BorderSide(color: Theme.of(context).dividerColor.withOpacity(0.15))),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Max Price / Hour', style: TextStyle(fontWeight: FontWeight.bold)),
                      Text('${_maxPrice.toStringAsFixed(0)} ETB', style: TextStyle(color: Theme.of(context).primaryColor, fontWeight: FontWeight.bold)),
                    ],
                  ),
                  Slider(value: _maxPrice, min: 10, max: 500, divisions: 49, onChanged: (val) => setState(() => _maxPrice = val)),
                  const SizedBox(height: 16),
                  Text('Amenities & Security', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _amenityLabels.entries.map((entry) {
                      final isSelected = _selectedAmenities.contains(entry.key);
                      return FilterChip(
                        label: Text(entry.value),
                        selected: isSelected,
                        onSelected: (_) => setState(() {
                          if (isSelected) {
                            _selectedAmenities.remove(entry.key);
                          } else {
                            _selectedAmenities.add(entry.key);
                          }
                        }),
                        selectedColor: Theme.of(context).primaryColor.withOpacity(0.2),
                        checkmarkColor: Theme.of(context).primaryColor,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999), side: BorderSide(color: Theme.of(context).dividerColor.withOpacity(0.15))),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 24),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(AppTheme.spaceLg),
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () {
                        ref.read(maxPriceFilterProvider.notifier).state = null;
                        ref.read(sortFilterProvider.notifier).state = null;
                        ref.read(activeAmenityFiltersProvider.notifier).state = {};
                        Navigator.pop(context);
                      },
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl)),
                      ),
                      child: Text('Clear All'),
                    ),
                  ),
                  const SizedBox(width: AppTheme.spaceMd),
                  Expanded(
                    flex: 2,
                    child: FilledButton(
                      onPressed: () {
                        ref.read(maxPriceFilterProvider.notifier).state = _maxPrice;
                        ref.read(sortFilterProvider.notifier).state = _sortBy;
                        ref.read(activeAmenityFiltersProvider.notifier).state = _selectedAmenities;
                        Navigator.pop(context);
                      },
                      style: FilledButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl)),
                      ),
                      child: Text('Apply Filters'),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
