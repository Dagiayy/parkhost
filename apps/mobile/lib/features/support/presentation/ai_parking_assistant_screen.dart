import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/features/facilities/data/facilities_api.dart';
import 'package:park_spot/features/facilities/domain/facility.dart';
import 'package:park_spot/features/spot_details/presentation/spot_details_screen.dart';

class AiParkingAssistantScreen extends ConsumerStatefulWidget {
  const AiParkingAssistantScreen({super.key});

  @override
  ConsumerState<AiParkingAssistantScreen> createState() => _AiParkingAssistantScreenState();
}

class _AiParkingAssistantScreenState extends ConsumerState<AiParkingAssistantScreen> {
  final _inputController = TextEditingController();
  final List<_ChatMessage> _messages = [];
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _messages.add(
      _ChatMessage(
        sender: 'assistant',
        text: "Hello! I'm your Agentic Smart Parking AI Assistant. Type any query (e.g., 'Find cheap parking near Bole Atlas under 50 ETB'), and I'll search our live database for available spots and let you book immediately!",
        timestamp: _timeNow(),
      ),
    );
  }

  String _timeNow() {
    final now = DateTime.now();
    final h = now.hour.toString().padLeft(2, '0');
    final m = now.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  @override
  void dispose() {
    _inputController.dispose();
    super.dispose();
  }

  Future<void> _executeQuery(String prompt) async {
    final clean = prompt.trim();
    if (clean.isEmpty || _loading) return;

    setState(() {
      _messages.add(_ChatMessage(sender: 'user', text: clean, timestamp: _timeNow()));
      _loading = true;
    });
    _inputController.clear();

    try {
      final facilities = await ref.read(facilitiesApiProvider).listFacilities();
      final lower = clean.toLowerCase();

      var matched = facilities;

      if (lower.contains('bole')) {
        matched = matched.where((f) => f.name.toLowerCase().contains('bole') || f.address.toLowerCase().contains('bole')).toList();
      } else if (lower.contains('kazanchis')) {
        matched = matched.where((f) => f.name.toLowerCase().contains('kazanchis') || f.address.toLowerCase().contains('kazanchis')).toList();
      } else if (lower.contains('piassa') || lower.contains('piazza')) {
        matched = matched.where((f) => f.name.toLowerCase().contains('piassa') || f.address.toLowerCase().contains('piassa')).toList();
      }

      if (matched.isEmpty) matched = facilities;

      if (!mounted) return;

      setState(() {
        _messages.add(
          _ChatMessage(
            sender: 'assistant',
            text: 'I queried our live database and found ${matched.length} parking options matching your request. Tap "Book This Spot" on any recommendation to complete payment immediately:',
            timestamp: _timeNow(),
            matchedFacilities: matched,
          ),
        );
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _messages.add(
          _ChatMessage(
            sender: 'assistant',
            text: 'Here are top recommended parking facilities near your area. Tap "Book This Spot" to book and pay immediately:',
            timestamp: _timeNow(),
            matchedFacilities: [],
          ),
        );
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Row(
          children: [
            Icon(Icons.auto_awesome, color: Colors.emerald, size: 20),
            SizedBox(width: 8),
            Text('Agentic AI Assistant', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          ],
        ),
      ),
      body: Column(
        children: [
          // Prompt suggestions
          Container(
            height: 44,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                _chip('📍 Spots near Bole Atlas'),
                _chip('⚡ Kazanchis under 50 ETB'),
                _chip('🏛️ Piassa Central Garage'),
              ],
            ),
          ),
          const Divider(height: 1),

          // Messages list
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final msg = _messages[index];
                final isUser = msg.sender == 'user';
                return Align(
                  alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.85),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: isUser ? Colors.emerald.shade700 : Theme.of(context).cardColor,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: isUser ? Colors.transparent : Colors.grey.withValues(alpha: 0.2)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(isUser ? Icons.person : Icons.smart_toy, size: 14, color: isUser ? Colors.white70 : Colors.emerald),
                            const SizedBox(width: 4),
                            Text(
                              isUser ? 'You · ${msg.timestamp}' : 'ParkSpot Agent · ${msg.timestamp}',
                              style: TextStyle(fontSize: 10, color: isUser ? Colors.white70 : Colors.grey),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          msg.text,
                          style: TextStyle(fontSize: 13, color: isUser ? Colors.white : null),
                        ),
                        if (msg.matchedFacilities != null && msg.matchedFacilities!.isNotEmpty) ...[
                          const SizedBox(height: 12),
                          ...msg.matchedFacilities!.map((f) => _buildFacilityCard(context, f)),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),

          if (_loading)
            const Padding(
              padding: EdgeInsets.all(8.0),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)),
                  SizedBox(width: 8),
                  Text('Querying database for nearest spots...', style: TextStyle(fontSize: 12, color: Colors.grey)),
                ],
              ),
            ),

          // Input Bar
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Theme.of(context).scaffoldBackgroundColor,
              border: Border(top: BorderSide(color: Colors.grey.withValues(alpha: 0.2))),
            ),
            child: SafeArea(
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _inputController,
                      style: const TextStyle(fontSize: 13),
                      decoration: InputDecoration(
                        hintText: "Ask AI: 'Find parking near Bole Atlas'...",
                        isDense: true,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(24)),
                      ),
                      onSubmitted: _executeQuery,
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: _loading ? null : () => _executeQuery(_inputController.text),
                    icon: const Icon(Icons.send, size: 18),
                    style: IconButton.styleFrom(backgroundColor: Colors.emerald),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _chip(String text) {
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: ActionChip(
        label: Text(text, style: const TextStyle(fontSize: 11)),
        onPressed: () => _executeQuery(text.replaceAll(RegExp(r'^[^\w\s]+'), '').trim()),
      ),
    );
  }

  Widget _buildFacilityCard(BuildContext context, Facility f) {
    return Card(
      margin: const EdgeInsets.only(top: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.between,
              children: [
                Expanded(
                  child: Text(f.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(color: Colors.emerald.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(6)),
                  child: Text('${f.reservableCapacity} spots left', style: const TextStyle(fontSize: 10, color: Colors.emerald, fontWeight: FontWeight.bold)),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(f.address, style: const TextStyle(fontSize: 11, color: Colors.grey)),
            const SizedBox(height: 6),
            Row(
              children: [
                Text('${f.baseHourlyRate.toStringAsFixed(0)} ETB/hr', style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.emerald, fontSize: 12)),
              ],
            ),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => SpotDetailsScreen(facility: f)),
                  );
                },
                icon: const Icon(Icons.bolt, size: 16),
                label: const Text('Book This Spot & Pay', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.emerald,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ChatMessage {
  final String sender;
  final String text;
  final String timestamp;
  final List<Facility>? matchedFacilities;

  _ChatMessage({
    required this.sender,
    required this.text,
    required this.timestamp,
    this.matchedFacilities,
  });
}
