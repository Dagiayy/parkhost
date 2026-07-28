import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/verification/application/verification_controller.dart';

class IncidentsScreen extends ConsumerStatefulWidget {
  const IncidentsScreen({super.key});

  @override
  ConsumerState<IncidentsScreen> createState() => _IncidentsScreenState();
}

class _IncidentsScreenState extends ConsumerState<IncidentsScreen> {
  String _selectedType = 'Vehicle Damage';
  String _severity = 'medium';
  final TextEditingController _descController = TextEditingController();
  bool _isEscalated = true;
  bool _hasPhotoAttached = false;

  final List<String> _incidentTypes = [
    'Vehicle Damage',
    'Reserved Space Unavailable',
    'Customer Dispute',
    'Suspicious Activity',
    'Barrier Hardware Failure'
  ];

  void _submitIncident() {
    if (_descController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLocalizations.of(context)!.pleaseDescribeIncident)),
      );
      return;
    }

    ref.read(verificationControllerProvider.notifier).reportIncident(
          type: _selectedType,
          description: _descController.text.trim(),
          severity: _severity,
          isEscalated: _isEscalated,
        );

    ref.read(shiftControllerProvider.notifier).incrementIncident();

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(AppLocalizations.of(context)!.incidentLoggedEscalated)),
    );

    setState(() {
      _descController.clear();
      _hasPhotoAttached = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final vState = ref.watch(verificationControllerProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.incidentExceptionReporting),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Incident Type Selector
            Text(AppLocalizations.of(context)!.incidentCategory, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: 20, vertical: 4),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: _selectedType,
                    isExpanded: true,
                    dropdownColor: Theme.of(context).cardColor,
                    icon: Icon(LucideIcons.chevronDown, color: Theme.of(context).textTheme.bodyMedium?.color),
                    items: _incidentTypes.map((type) {
                      return DropdownMenuItem(
                        value: type,
                        child: Text(type, style: Theme.of(context).textTheme.titleMedium),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedType = val);
                    },
                  ),
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.severityLevel, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Row(
              children: [
                _buildSeverityChip('low', AppLocalizations.of(context)!.low, AttendantTheme.info),
                SizedBox(width: 12),
                _buildSeverityChip('medium', AppLocalizations.of(context)!.medium, AttendantTheme.warning),
                SizedBox(width: 12),
                _buildSeverityChip('critical', AppLocalizations.of(context)!.critical, Theme.of(context).colorScheme.error),
              ],
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.operationalNotesDetails, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            TextField(
              controller: _descController,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.provideConciseDetails,
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
              ),
            ),
            SizedBox(height: 16),

            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _hasPhotoAttached ? AttendantTheme.success : Theme.of(context).textTheme.bodyLarge!.color!,
                      side: BorderSide(color: _hasPhotoAttached ? AttendantTheme.success : Theme.of(context).dividerColor, width: 1.5),
                      padding: EdgeInsets.symmetric(vertical: 16, horizontal: 20),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                    icon: Icon(_hasPhotoAttached ? LucideIcons.check : LucideIcons.camera),
                    label: Text(_hasPhotoAttached ? AppLocalizations.of(context)!.photoEvidence : AppLocalizations.of(context)!.attachPhoto, style: TextStyle(fontWeight: FontWeight.w700)),
                    onPressed: () => setState(() => _hasPhotoAttached = !_hasPhotoAttached),
                  ),
                ),
              ],
            ),
            SizedBox(height: 32),

            Card(
              margin: EdgeInsets.zero,
              child: SwitchListTile(
                title: Text(AppLocalizations.of(context)!.escalateDirectlyToManager, style: Theme.of(context).textTheme.titleMedium),
                subtitle: Text(AppLocalizations.of(context)!.sendsUrgentPushAlert, style: Theme.of(context).textTheme.bodySmall),
                value: _isEscalated,
                activeColor: Theme.of(context).colorScheme.error,
                contentPadding: EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                onChanged: (val) => setState(() => _isEscalated = val),
              ),
            ),
            SizedBox(height: 32),

            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.submitIncidentReport,
                backgroundColor: Theme.of(context).colorScheme.error,
                icon: LucideIcons.alertTriangle,
                onPressed: _submitIncident,
              ),
            ),
            SizedBox(height: 48),

            Text(AppLocalizations.of(context)!.loggedIncidentTracker, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),

            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: vState.incidents.length,
              separatorBuilder: (_, __) => SizedBox(height: 12),
              itemBuilder: (context, index) {
                final inc = vState.incidents[index];
                return Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(inc.type, style: Theme.of(context).textTheme.titleMedium),
                            StatusBadge(
                              label: inc.status,
                              color: inc.status == 'Resolved' ? AttendantTheme.success : AttendantTheme.warning,
                            ),
                          ],
                        ),
                        SizedBox(height: 12),
                        Text(inc.description, style: Theme.of(context).textTheme.bodyMedium),
                        SizedBox(height: 16),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(AppLocalizations.of(context)!.loggedTime(inc.timestamp.toString().substring(11, 16)), style: Theme.of(context).textTheme.bodySmall),
                            if (inc.isEscalated)
                              Row(
                                children: [
                                  Icon(LucideIcons.arrowUpRight, size: 14, color: Theme.of(context).colorScheme.error),
                                  SizedBox(width: 4),
                                  Text(AppLocalizations.of(context)!.escalatedToManager, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Theme.of(context).colorScheme.error, fontWeight: FontWeight.bold)),
                                ],
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSeverityChip(String key, String label, Color color) {
    final isSelected = _severity == key;
    return Expanded(
      child: ChoiceChip(
        label: Center(child: Text(label)),
        selected: isSelected,
        selectedColor: color,
        backgroundColor: Theme.of(context).cardColor,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: isSelected ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8),
        ),
        labelStyle: Theme.of(context).textTheme.bodyMedium?.copyWith(
          color: isSelected ? (Theme.of(context).brightness == Brightness.dark ? Colors.black : Colors.white) : Theme.of(context).textTheme.bodyMedium?.color,
          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
        ),
        onSelected: (_) => setState(() => _severity = key),
      ),
    );
  }
}
