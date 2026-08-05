import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/providers/app_providers.dart';
import 'package:park_spot/core/theme/app_theme.dart';
import 'package:park_spot/features/map/presentation/widgets/filter_bottom_sheet.dart';

class SearchOverlay extends ConsumerStatefulWidget {
  const SearchOverlay({super.key});

  @override
  ConsumerState<SearchOverlay> createState() => _SearchOverlayState();
}

class _SearchOverlayState extends ConsumerState<SearchOverlay> {
  late final TextEditingController _controller;

  static const List<Map<String, String>> _categories = [
    {'id': 'all', 'label': 'All Spots'},
    {'id': 'isCovered', 'label': 'Covered'},
    {'id': 'hasSecurityGuard', 'label': 'Guarded'},
    {'id': 'hasCctv', 'label': 'CCTV'},
    {'id': 'allowsOvernight', 'label': 'Overnight'},
  ];

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: ref.read(searchQueryProvider));
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeFilters = ref.watch(activeAmenityFiltersProvider);

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Floating iOS Rounded Search Input Container
        Container(
          height: 52,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          decoration: BoxDecoration(
            color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
            borderRadius: BorderRadius.circular(30),
            boxShadow: AppTheme.softShadow(dark: isDark),
            border: Border.all(
              color: isDark ? AppTheme.borderDark : AppTheme.borderLight,
              width: 0.8,
            ),
          ),
          child: Row(
            children: [
              const Icon(LucideIcons.search, size: 20, color: Color(0xFF8A8A93)),
              const SizedBox(width: 10),
              Expanded(
                child: TextField(
                  controller: _controller,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: isDark ? Colors.white : const Color(0xFF111111),
                  ),
                  decoration: const InputDecoration(
                    hintText: 'Search spot, city, landmark...',
                    hintStyle: TextStyle(
                      color: Color(0xFF8A8A93),
                      fontSize: 15,
                      fontWeight: FontWeight.w400,
                    ),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    filled: false,
                    contentPadding: EdgeInsets.zero,
                    isDense: true,
                  ),
                  onSubmitted: (value) => ref.read(searchQueryProvider.notifier).state = value.trim(),
                ),
              ),
              if (_controller.text.isNotEmpty)
                GestureDetector(
                  onTap: () {
                    _controller.clear();
                    ref.read(searchQueryProvider.notifier).state = '';
                  },
                  child: const Icon(LucideIcons.circleX, size: 18, color: Color(0xFF8A8A93)),
                ),
              const SizedBox(width: 8),
              // Pill Filter Trigger Button
              GestureDetector(
                onTap: () => showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (_) => const FilterBottomSheet(),
                ),
                child: Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF26262B) : const Color(0xFF111111),
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: Icon(LucideIcons.slidersHorizontal, size: 16, color: Colors.white),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),

        // Horizontal iOS Category Pills
        SizedBox(
          height: 36,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 4),
            itemCount: _categories.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (context, index) {
              final cat = _categories[index];
              final catId = cat['id']!;
              final isSelected = catId == 'all'
                  ? activeFilters.isEmpty
                  : activeFilters.contains(catId);

              return GestureDetector(
                onTap: () {
                  final notifier = ref.read(activeAmenityFiltersProvider.notifier);
                  if (catId == 'all') {
                    notifier.state = {};
                  } else {
                    final current = Set<String>.from(activeFilters);
                    if (current.contains(catId)) {
                      current.remove(catId);
                    } else {
                      current.add(catId);
                    }
                    notifier.state = current;
                  }
                },
                child: AnimatedContainer(
                  duration: AppTheme.motionDuration,
                  curve: AppTheme.motionCurve,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  decoration: BoxDecoration(
                    color: isSelected
                        ? (isDark ? AppTheme.accentDark : const Color(0xFF111111))
                        : (isDark ? AppTheme.cardDark : AppTheme.cardLight),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isSelected
                          ? Colors.transparent
                          : (isDark ? AppTheme.borderDark : AppTheme.borderLight),
                      width: 0.8,
                    ),
                    boxShadow: isSelected ? AppTheme.softShadow(dark: isDark) : null,
                  ),
                  child: Text(
                    cat['label']!,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: isSelected ? FontWeight.w700 : FontWeight.w600,
                      color: isSelected
                          ? (isDark ? Colors.black : Colors.white)
                          : (isDark ? const Color(0xFFE5E7EB) : const Color(0xFF111111)),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}
