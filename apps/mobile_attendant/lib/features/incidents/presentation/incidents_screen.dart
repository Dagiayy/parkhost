import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/incidents/data/incident_models.dart';
import 'package:park_spot_attendant/features/incidents/data/incidents_api.dart';

/// Real IncidentType enum (10 values, matches schema.prisma exactly) and real
/// IncidentStatus (OPEN/ASSIGNED/IN_REVIEW/ESCALATED/RESOLVED/REOPENED) - the old mock
/// used a fictional 5-type list with severity/isEscalated fields that don't exist on
/// the real Incident model at all.
const _typeLabels = {
  IncidentType.reservedSpaceUnavailable: 'Reserved space unavailable',
  IncidentType.locationClosed: 'Parking location closed',
  IncidentType.incorrectCharge: 'Incorrect charge',
  IncidentType.paymentCompletedBookingNotConfirmed: 'Payment completed, booking not confirmed',
  IncidentType.vehicleDamage: 'Vehicle damage',
  IncidentType.overstayDisagreement: 'Overstay disagreement',
  IncidentType.staffBehavior: 'Staff behavior',
  IncidentType.wrongLocationInfo: 'Wrong location information',
  IncidentType.securityConcern: 'Security concern',
  IncidentType.generalDispute: 'General dispute',
};

class IncidentsScreen extends ConsumerStatefulWidget {
  const IncidentsScreen({super.key});

  @override
  ConsumerState<IncidentsScreen> createState() => _IncidentsScreenState();
}

class _IncidentsScreenState extends ConsumerState<IncidentsScreen> {
  IncidentType _selectedType = IncidentType.vehicleDamage;
  final TextEditingController _notesController = TextEditingController();
  bool _submitting = false;
  String? _submitError;

  List<AttendantIncident> _incidents = [];
  bool _loadingList = true;

  @override
  void initState() {
    super.initState();
    _loadIncidents();
  }

  Future<void> _loadIncidents() async {
    setState(() => _loadingList = true);
    try {
      final incidents = await ref.read(incidentsApiProvider).listIncidents();
      if (mounted) setState(() => _incidents = incidents);
    } catch (_) {
      // Non-fatal - filing still works without the tracker list.
    } finally {
      if (mounted) setState(() => _loadingList = false);
    }
  }

  Future<void> _submitIncident() async {
    final notes = _notesController.text.trim();
    if (notes.length < 5) {
      setState(() => _submitError = AppLocalizations.of(context)!.pleaseDescribeIncident);
      return;
    }
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;

    setState(() {
      _submitting = true;
      _submitError = null;
    });

    try {
      await ref.read(incidentsApiProvider).fileIncident(facilityId: facilityId, type: _selectedType, notes: notes);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.incidentLoggedEscalated)));
      _notesController.clear();
      setState(() => _submitting = false);
      _loadIncidents();
    } catch (err) {
      setState(() {
        _submitting = false;
        _submitError = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppLocalizations.of(context)!.incidentExceptionReporting)),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(AppLocalizations.of(context)!.incidentCategory, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: 20, vertical: 4),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<IncidentType>(
                    value: _selectedType,
                    isExpanded: true,
                    dropdownColor: Theme.of(context).cardColor,
                    icon: Icon(LucideIcons.chevronDown, color: Theme.of(context).textTheme.bodyMedium?.color),
                    items: _typeLabels.entries.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value, style: Theme.of(context).textTheme.titleMedium))).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedType = val);
                    },
                  ),
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.operationalNotesDetails, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            TextField(
              controller: _notesController,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.provideConciseDetails,
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
              ),
            ),
            SizedBox(height: 32),

            if (_submitError != null)
              Padding(padding: EdgeInsets.only(bottom: 16), child: Text(_submitError!, style: TextStyle(color: Theme.of(context).colorScheme.error))),

            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.submitIncidentReport,
                backgroundColor: Theme.of(context).colorScheme.error,
                icon: LucideIcons.alertTriangle,
                onPressed: _submitting ? null : _submitIncident,
              ),
            ),
            SizedBox(height: 48),

            Text(AppLocalizations.of(context)!.loggedIncidentTracker, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),

            if (_loadingList)
              const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator()))
            else if (_incidents.isEmpty)
              Padding(padding: EdgeInsets.all(24), child: Center(child: Text(AppLocalizations.of(context)!.noIncidentsYet, style: Theme.of(context).textTheme.bodyMedium)))
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: _incidents.length,
                separatorBuilder: (_, __) => SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final inc = _incidents[index];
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
                              Expanded(child: Text(_typeLabels[inc.type] ?? inc.type.wireValue, style: Theme.of(context).textTheme.titleMedium)),
                              StatusBadge(label: inc.status, color: inc.status == 'RESOLVED' ? AttendantTheme.success : AttendantTheme.warning),
                            ],
                          ),
                          SizedBox(height: 12),
                          Text(inc.notes, style: Theme.of(context).textTheme.bodyMedium),
                          SizedBox(height: 16),
                          Text(AppLocalizations.of(context)!.loggedTime(inc.createdAt.toString().substring(11, 16)), style: Theme.of(context).textTheme.bodySmall),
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
}
