import 'package:flutter/material.dart';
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
        const SnackBar(content: Text('Please describe the incident.')),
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
      const SnackBar(content: Text('Incident logged and escalated to Lot Manager.')),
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
        title: const Text('Incident & Exception Reporting'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Incident Type Selector
            const Text('Incident Category', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  value: _selectedType,
                  isExpanded: true,
                  dropdownColor: AttendantTheme.surfaceDark,
                  items: _incidentTypes.map((type) {
                    return DropdownMenuItem(
                      value: type,
                      child: Text(type, style: const TextStyle(fontWeight: FontWeight.bold, color: AttendantTheme.textBright)),
                    );
                  }).toList(),
                  onChanged: (val) {
                    if (val != null) setState(() => _selectedType = val);
                  },
                ),
              ),
            ),
            const SizedBox(height: 16),

            const Text('Severity Level', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 8),
            Row(
              children: [
                _buildSeverityChip('low', 'Low', AttendantTheme.info),
                const SizedBox(width: 8),
                _buildSeverityChip('medium', 'Medium', AttendantTheme.warning),
                const SizedBox(width: 8),
                _buildSeverityChip('critical', 'Critical', AttendantTheme.danger),
              ],
            ),
            const SizedBox(height: 16),

            const Text('Operational Notes / Details', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 8),
            TextField(
              controller: _descController,
              maxLines: 3,
              decoration: InputDecoration(
                hintText: 'Provide concise details about the issue...',
                filled: true,
                fillColor: AttendantTheme.surfaceDark,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: AttendantTheme.borderDark),
                ),
              ),
            ),
            const SizedBox(height: 12),

            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _hasPhotoAttached ? AttendantTheme.success : AttendantTheme.textBright,
                      side: BorderSide(color: _hasPhotoAttached ? AttendantTheme.success : AttendantTheme.borderDark),
                    ),
                    icon: Icon(_hasPhotoAttached ? LucideIcons.check : LucideIcons.camera),
                    label: Text(_hasPhotoAttached ? 'Photo Evidence (1)' : 'Attach Photo'),
                    onPressed: () => setState(() => _hasPhotoAttached = !_hasPhotoAttached),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),

            SwitchListTile(
              title: const Text('Escalate Directly to Manager', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              subtitle: const Text('Sends urgent push alert to lot supervisor', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 11)),
              value: _isEscalated,
              activeColor: AttendantTheme.danger,
              onChanged: (val) => setState(() => _isEscalated = val),
            ),
            const SizedBox(height: 20),

            AttendantButton(
              label: 'SUBMIT INCIDENT REPORT',
              backgroundColor: AttendantTheme.danger,
              icon: LucideIcons.alertTriangle,
              onPressed: _submitIncident,
            ),
            const SizedBox(height: 28),

            const Text('Logged Incident Tracker', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),

            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: vState.incidents.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, index) {
                final inc = vState.incidents[index];
                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AttendantTheme.surfaceDark,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AttendantTheme.borderDark),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(inc.type, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                          StatusBadge(
                            label: inc.status,
                            color: inc.status == 'Resolved' ? AttendantTheme.success : AttendantTheme.warning,
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(inc.description, style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 13)),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Logged: ${inc.timestamp.toString().substring(11, 16)}', style: const TextStyle(fontSize: 11, color: AttendantTheme.textDim)),
                          if (inc.isEscalated)
                            const Row(
                              children: [
                                Icon(LucideIcons.arrowUpRight, size: 12, color: AttendantTheme.danger),
                                SizedBox(width: 4),
                                Text('ESCALATED TO MANAGER', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AttendantTheme.danger)),
                              ],
                            ),
                        ],
                      ),
                    ],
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
        backgroundColor: AttendantTheme.surfaceDark,
        labelStyle: TextStyle(
          color: isSelected ? Colors.white : AttendantTheme.textMuted,
          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
        ),
        onSelected: (_) => setState(() => _severity = key),
      ),
    );
  }
}
