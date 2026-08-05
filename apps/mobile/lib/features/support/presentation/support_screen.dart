import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/bookings/data/bookings_api.dart';
import 'package:park_spot/features/support/data/incident_models.dart';
import 'package:park_spot/features/support/data/incidents_api.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real POST /driver/incidents - was a snackbar-only form with an invented issue-type
/// list. fileIncidentSchema requires a real facilityId, so this picks from facilities
/// the driver has actually booked at (a support request has to be about *something*
/// real) rather than a facility-less general contact form.
class SupportScreen extends ConsumerStatefulWidget {
  final String? initialFacilityId;
  final String? initialBookingId;

  const SupportScreen({super.key, this.initialFacilityId, this.initialBookingId});

  @override
  ConsumerState<SupportScreen> createState() => _SupportScreenState();
}

class _SupportScreenState extends ConsumerState<SupportScreen> {
  IncidentType _issueType = IncidentType.generalDispute;
  final _messageController = TextEditingController();
  List<MapEntry<String, String>> _facilityOptions = []; // id -> name
  String? _selectedFacilityId;
  bool _loadingFacilities = true;
  bool _submitting = false;
  String? _error;
  bool _submitted = false;

  @override
  void initState() {
    super.initState();
    _selectedFacilityId = widget.initialFacilityId;
    _loadFacilityOptions();
  }

  Future<void> _loadFacilityOptions() async {
    try {
      final bookings = await ref.read(bookingsApiProvider).list();
      final seen = <String, String>{};
      for (final b in bookings) {
        if (b.facility != null) seen[b.facility!.id] = b.facility!.name;
      }
      if (!mounted) return;
      setState(() {
        _facilityOptions = seen.entries.toList();
        _selectedFacilityId ??= _facilityOptions.isNotEmpty ? _facilityOptions.first.key : null;
        _loadingFacilities = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loadingFacilities = false);
    }
  }

  @override
  void dispose() {
    _messageController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_selectedFacilityId == null) {
      setState(() => _error = 'Select which parking location this is about.');
      return;
    }
    if (_messageController.text.trim().length < 5) {
      setState(() => _error = 'Please describe the issue (at least 5 characters).');
      return;
    }
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      await ref.read(incidentsApiProvider).fileIncident(
            facilityId: _selectedFacilityId!,
            type: _issueType,
            notes: _messageController.text.trim(),
            linkedBookingId: widget.initialBookingId,
          );
      if (!mounted) return;
      setState(() => _submitted = true);
    } catch (err) {
      setState(() {
        _submitting = false;
        _error = err is ApiException ? err.message : 'Failed to submit report';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_submitted) {
      final theme = Theme.of(context);
      return Scaffold(
        appBar: AppBar(title: const Text('Help & Support')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(AppTheme.spaceLg),
            child: PremiumCard(
              outerRadius: AppTheme.radiusLg,
              innerPadding: const EdgeInsets.all(AppTheme.spaceLg),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    padding: const EdgeInsets.all(AppTheme.spaceMd),
                    decoration: BoxDecoration(color: Colors.green.withOpacity(0.1), shape: BoxShape.circle),
                    child: const Icon(Icons.check_circle, color: Colors.green, size: 48),
                  ),
                  const SizedBox(height: AppTheme.spaceMd),
                  Text('Report submitted. Our team will follow up.', textAlign: TextAlign.center, style: theme.textTheme.bodyLarge),
                  const SizedBox(height: AppTheme.spaceLg),
                  PrimaryButton(text: 'Done', onPressed: () => Navigator.pop(context)),
                ],
              ),
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Help & Support')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppTheme.spaceLg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            PremiumCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_loadingFacilities)
                    const Center(child: Padding(padding: EdgeInsets.all(AppTheme.spaceMd), child: CircularProgressIndicator()))
                  else if (_facilityOptions.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(AppTheme.spaceMd),
                      decoration: BoxDecoration(color: Colors.orange.withOpacity(0.1), borderRadius: BorderRadius.circular(AppTheme.radiusSm)),
                      child: const Text('You need at least one booking before you can file a support report.'),
                    )
                  else ...[
                    const Text('Which parking location?', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    const SizedBox(height: AppTheme.spaceSm),
                    DropdownButtonFormField<String>(
                      value: _selectedFacilityId,
                      decoration: const InputDecoration(border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                      items: _facilityOptions.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value))).toList(),
                      onChanged: (v) => setState(() => _selectedFacilityId = v),
                    ),
                  ],
                  const SizedBox(height: AppTheme.spaceLg),
                  const Text('What do you need help with?', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  const SizedBox(height: AppTheme.spaceMd),
                  DropdownButtonFormField<IncidentType>(
                    value: _issueType,
                    decoration: const InputDecoration(border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                    items: IncidentType.values.map((type) => DropdownMenuItem(value: type, child: Text(type.label))).toList(),
                    onChanged: (value) {
                      if (value != null) setState(() => _issueType = value);
                    },
                  ),
                  const SizedBox(height: AppTheme.spaceLg),
                  const Text('Describe the issue', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                  const SizedBox(height: AppTheme.spaceSm),
                  TextField(
                    controller: _messageController,
                    maxLines: 5,
                    decoration: const InputDecoration(hintText: 'Please provide as much detail as possible...', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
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
              text: 'Submit Report',
              isLoading: _submitting,
              onPressed: (_submitting || _facilityOptions.isEmpty) ? null : _submit,
            ),
          ],
        ),
      ),
    );
  }
}
