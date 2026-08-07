import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/providers/app_providers.dart';

/// Conversational driver assistant - real backend tool-calling agent
/// (POST /v1/ai/driver/chat) that searches live facilities and can create a real
/// Pending-Payment booking once the driver confirms in conversation. No client-side
/// keyword matching or fabricated data here; every fact shown comes from the backend.
///
/// Shown as a compact draggable bottom sheet (see MapScreen's FAB) rather than a full
/// page, and persists its transcript per driverId in secure storage so it survives
/// navigating away/reopening or an app reload instead of resetting to just the welcome
/// message - the underlying bookings are always safe in the database either way, but the
/// conversation that led to them was previously lost as soon as this screen unmounted.
class AiParkingAssistantScreen extends ConsumerStatefulWidget {
  const AiParkingAssistantScreen({super.key});

  @override
  ConsumerState<AiParkingAssistantScreen> createState() => _AiParkingAssistantScreenState();
}

class _ChatFacility {
  final String id;
  final String name;
  final String address;
  final String? landmarks;
  final double pricePerHour;
  final int availableSpaces;
  final double? distanceKm;

  _ChatFacility.fromJson(Map<String, dynamic> j)
      : id = j['id'] as String,
        name = j['name'] as String,
        address = j['address'] as String,
        landmarks = j['landmarks'] as String?,
        pricePerHour = (j['pricePerHour'] as num).toDouble(),
        availableSpaces = j['availableSpaces'] as int,
        distanceKm = (j['distanceKm'] as num?)?.toDouble();

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'address': address,
        'landmarks': landmarks,
        'pricePerHour': pricePerHour,
        'availableSpaces': availableSpaces,
        'distanceKm': distanceKm,
      };
}

class _ChatBooking {
  final String id;
  final String bookingNumber;
  final String status;
  final String facilityName;
  final String vehiclePlate;
  final DateTime startTime;
  final DateTime endTime;
  final String total;

  _ChatBooking.fromJson(Map<String, dynamic> j)
      : id = j['id'] as String,
        bookingNumber = j['bookingNumber'] as String,
        status = j['status'] as String,
        facilityName = j['facilityName'] as String,
        vehiclePlate = j['vehiclePlate'] as String,
        startTime = DateTime.parse(j['startTime'] as String),
        endTime = DateTime.parse(j['endTime'] as String),
        total = j['total'] as String;

  Map<String, dynamic> toJson() => {
        'id': id,
        'bookingNumber': bookingNumber,
        'status': status,
        'facilityName': facilityName,
        'vehiclePlate': vehiclePlate,
        'startTime': startTime.toIso8601String(),
        'endTime': endTime.toIso8601String(),
        'total': total,
      };
}

class _ChatMessage {
  final String sender;
  final String text;
  final String timestamp;
  final List<_ChatFacility>? matchedFacilities;
  final _ChatBooking? booking;

  _ChatMessage({
    required this.sender,
    required this.text,
    required this.timestamp,
    this.matchedFacilities,
    this.booking,
  });

  factory _ChatMessage.fromJson(Map<String, dynamic> j) => _ChatMessage(
        sender: j['sender'] as String,
        text: j['text'] as String,
        timestamp: j['timestamp'] as String,
        matchedFacilities:
            (j['matchedFacilities'] as List<dynamic>?)?.map((f) => _ChatFacility.fromJson(f as Map<String, dynamic>)).toList(),
        booking: j['booking'] != null ? _ChatBooking.fromJson(j['booking'] as Map<String, dynamic>) : null,
      );

  Map<String, dynamic> toJson() => {
        'sender': sender,
        'text': text,
        'timestamp': timestamp,
        if (matchedFacilities != null) 'matchedFacilities': matchedFacilities!.map((f) => f.toJson()).toList(),
        if (booking != null) 'booking': booking!.toJson(),
      };
}

_ChatMessage _welcomeMessage(String timestamp) => _ChatMessage(
      sender: 'assistant',
      text: "Hello! I'm your ParkSpot Driver Assistant. Tell me where you need parking, when, "
          "and for how long - e.g. \"parking near Bole for 2 hours starting now\" - and I'll search "
          "live availability and can book it for you.",
      timestamp: timestamp,
    );

class _AiParkingAssistantScreenState extends ConsumerState<AiParkingAssistantScreen> {
  final _inputController = TextEditingController();
  final _messages = <_ChatMessage>[];
  bool _loading = false;
  bool _historyLoaded = false;
  final Set<String> _payingBookingIds = {};
  final Set<String> _confirmedBookingIds = {};

  static const _storage = FlutterSecureStorage();
  // Capped so secure storage doesn't grow unbounded and so the history resent to the
  // backend on every turn (it has no server-side session) stays a reasonable token cost.
  static const _maxStoredMessages = 40;

  String? get _driverId => ref.read(authControllerProvider).user?.id;
  String _storageKey(String driverId) => 'ps_ai_chat_$driverId';

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    final driverId = _driverId;
    if (driverId == null) {
      setState(() {
        _messages.add(_welcomeMessage(_timeNow()));
        _historyLoaded = true;
      });
      return;
    }
    final raw = await _storage.read(key: _storageKey(driverId));
    if (!mounted) return;
    setState(() {
      if (raw != null && raw.isNotEmpty) {
        try {
          final decoded = jsonDecode(raw) as List<dynamic>;
          _messages.addAll(decoded.map((m) => _ChatMessage.fromJson(m as Map<String, dynamic>)));
        } catch (_) {
          // Corrupt/old-format entry - start fresh rather than crash the screen.
        }
      }
      if (_messages.isEmpty) _messages.add(_welcomeMessage(_timeNow()));
      _historyLoaded = true;
    });
  }

  Future<void> _persistHistory() async {
    final driverId = _driverId;
    if (driverId == null) return;
    final toStore = _messages.length > _maxStoredMessages
        ? _messages.sublist(_messages.length - _maxStoredMessages)
        : _messages;
    await _storage.write(key: _storageKey(driverId), value: jsonEncode(toStore.map((m) => m.toJson()).toList()));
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
    unawaited(_persistHistory());

    final history = _messages
        .map((m) => {'role': m.sender == 'assistant' ? 'assistant' : 'user', 'content': m.text})
        .toList();

    try {
      final client = ref.read(apiClientProvider);
      final res = await client.post<Map<String, dynamic>>('/v1/ai/driver/chat', body: {'messages': history});
      final data = res['data'] as Map<String, dynamic>;

      final facilitiesJson = data['matchedFacilities'] as List<dynamic>?;
      final bookingJson = data['booking'] as Map<String, dynamic>?;

      if (!mounted) return;
      setState(() {
        _messages.add(
          _ChatMessage(
            sender: 'assistant',
            text: data['textResponse'] as String? ?? "Sorry, I couldn't process that.",
            timestamp: _timeNow(),
            matchedFacilities: facilitiesJson?.map((f) => _ChatFacility.fromJson(f as Map<String, dynamic>)).toList(),
            booking: bookingJson != null ? _ChatBooking.fromJson(bookingJson) : null,
          ),
        );
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _messages.add(_ChatMessage(sender: 'assistant', text: e.message, timestamp: _timeNow()));
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _messages.add(
          _ChatMessage(
            sender: 'assistant',
            text: 'The assistant is temporarily unavailable - please try again in a moment.',
            timestamp: _timeNow(),
          ),
        );
        _loading = false;
      });
    }
    unawaited(_persistHistory());
  }

  Future<void> _payBooking(_ChatBooking booking, String paymentMethod) async {
    setState(() => _payingBookingIds.add(booking.id));
    try {
      final client = ref.read(apiClientProvider);
      await client.post<Map<String, dynamic>>(
        '/bookings/${booking.id}/confirm-mock',
        body: {'paymentMethod': paymentMethod},
      );
      if (!mounted) return;
      setState(() => _confirmedBookingIds.add(booking.id));
      // The Bookings tab (BookingHistoryScreen) reads from userBookingsProvider, which is
      // only ever populated once at app start and otherwise cached - without this, a
      // booking made through this chat is genuinely saved (see bookings.service.ts) but
      // never shows up there, looking exactly like it "didn't persist."
      ref.invalidate(userBookingsProvider);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _messages.add(_ChatMessage(sender: 'assistant', text: e.message, timestamp: _timeNow()));
      });
      unawaited(_persistHistory());
    } finally {
      if (mounted) setState(() => _payingBookingIds.remove(booking.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    final accent = Theme.of(context).colorScheme.secondary;

    // Compact by default (65% of screen height), draggable up to 92% or down to dismiss -
    // deliberately not a full-screen page, so the map stays visible/reachable behind it.
    return DraggableScrollableSheet(
      initialChildSize: 0.65,
      minChildSize: 0.4,
      maxChildSize: 0.92,
      expand: false,
      builder: (context, scrollController) {
        return Container(
          decoration: BoxDecoration(
            color: Theme.of(context).scaffoldBackgroundColor,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            children: [
              const SizedBox(height: 10),
              Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(color: Colors.grey.withValues(alpha: 0.4), borderRadius: BorderRadius.circular(2)),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 8, 4),
                child: Row(
                  children: [
                    Icon(Icons.auto_awesome, color: accent, size: 18),
                    const SizedBox(width: 8),
                    const Expanded(
                      child: Text('Driver Assistant', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    ),
                    IconButton(
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close, size: 20),
                      visualDensity: VisualDensity.compact,
                    ),
                  ],
                ),
              ),
              Container(
                height: 40,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    _chip('Parking near Bole for 2 hours'),
                    _chip('Cheapest spot near Kazanchis'),
                    _chip('Guarded parking near Piassa'),
                  ],
                ),
              ),
              const Divider(height: 1),
              Expanded(
                child: !_historyLoaded
                    ? const Center(child: CircularProgressIndicator(strokeWidth: 2))
                    : ListView.builder(
                        controller: scrollController,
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
                                color: isUser ? accent : Theme.of(context).cardColor,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: isUser ? Colors.transparent : Colors.grey.withValues(alpha: 0.2)),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(isUser ? Icons.person : Icons.smart_toy, size: 14, color: isUser ? Colors.white70 : accent),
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
                                  if (msg.matchedFacilities != null && msg.matchedFacilities!.isNotEmpty && msg.booking == null) ...[
                                    const SizedBox(height: 12),
                                    ...msg.matchedFacilities!.map((f) => _buildFacilityCard(context, f, accent)),
                                  ],
                                  if (msg.booking != null) ...[
                                    const SizedBox(height: 12),
                                    _buildBookingCard(context, msg.booking!, accent),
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
                      Text('Thinking...', style: TextStyle(fontSize: 12, color: Colors.grey)),
                    ],
                  ),
                ),
              Padding(
                padding: EdgeInsets.fromLTRB(12, 8, 12, MediaQuery.of(context).viewInsets.bottom + 12),
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _inputController,
                        style: const TextStyle(fontSize: 13),
                        decoration: InputDecoration(
                          hintText: "Ask the assistant to find and book parking...",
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
                      style: IconButton.styleFrom(backgroundColor: accent),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _chip(String text) {
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: ActionChip(
        label: Text(text, style: const TextStyle(fontSize: 11)),
        onPressed: () => _executeQuery(text),
      ),
    );
  }

  Widget _buildFacilityCard(BuildContext context, _ChatFacility f, Color accent) {
    return Card(
      margin: const EdgeInsets.only(top: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(f.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(color: accent.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(6)),
                  child: Text('${f.availableSpaces} left', style: TextStyle(fontSize: 10, color: accent, fontWeight: FontWeight.bold)),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(f.address, style: const TextStyle(fontSize: 11, color: Colors.grey)),
            if (f.landmarks != null) Text(f.landmarks!, style: const TextStyle(fontSize: 10, color: Colors.grey)),
            const SizedBox(height: 6),
            Row(
              children: [
                Text('${f.pricePerHour.toStringAsFixed(0)} ETB/hr', style: TextStyle(fontWeight: FontWeight.bold, color: accent, fontSize: 12)),
                if (f.distanceKm != null) ...[
                  const SizedBox(width: 8),
                  Text('${f.distanceKm!.toStringAsFixed(1)} km away', style: const TextStyle(fontSize: 11, color: Colors.grey)),
                ],
              ],
            ),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () => _executeQuery('Book ${f.name} for me'),
                icon: const Icon(Icons.bolt, size: 16),
                label: const Text('Book this spot', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                style: ElevatedButton.styleFrom(
                  backgroundColor: accent,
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

  Widget _buildBookingCard(BuildContext context, _ChatBooking booking, Color accent) {
    final paying = _payingBookingIds.contains(booking.id);
    final confirmed = _confirmedBookingIds.contains(booking.id);

    return Card(
      margin: const EdgeInsets.only(top: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: Colors.orange.withValues(alpha: 0.4))),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.access_time, size: 14, color: Colors.orange),
                const SizedBox(width: 4),
                Text('#${booking.bookingNumber} · Pending Payment', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.orange)),
              ],
            ),
            const SizedBox(height: 6),
            Text(booking.facilityName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            Text('Vehicle: ${booking.vehiclePlate}', style: const TextStyle(fontSize: 11, color: Colors.grey)),
            Text(
              '${booking.startTime.toLocal()} → ${booking.endTime.toLocal()}',
              style: const TextStyle(fontSize: 11, color: Colors.grey),
            ),
            const SizedBox(height: 4),
            Text('${booking.total} ETB total', style: TextStyle(fontWeight: FontWeight.bold, color: accent, fontSize: 13)),
            const SizedBox(height: 8),
            if (confirmed)
              const Row(
                children: [
                  Icon(Icons.check_circle, size: 16, color: Colors.green),
                  SizedBox(width: 6),
                  Text('Payment confirmed - reservation is Confirmed!', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.green)),
                ],
              )
            else
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: paying ? null : () => _payBooking(booking, 'MOBILE_MONEY'),
                      icon: const Icon(Icons.smartphone, size: 14),
                      label: const Text('Mobile Money', style: TextStyle(fontSize: 11)),
                      style: ElevatedButton.styleFrom(backgroundColor: accent, foregroundColor: Colors.white),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: paying ? null : () => _payBooking(booking, 'BANK'),
                      icon: const Icon(Icons.account_balance, size: 14),
                      label: const Text('Bank', style: TextStyle(fontSize: 11)),
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
