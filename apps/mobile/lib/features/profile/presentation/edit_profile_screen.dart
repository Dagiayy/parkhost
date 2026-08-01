import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/auth/data/account_api.dart';

/// Real PATCH /auth/me + POST /auth/phone/otp/request + /verify - was a dead pencil
/// icon on the Profile screen with no destination at all.
class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  late final TextEditingController _nameController;
  late final TextEditingController _phoneController;
  final _otpController = TextEditingController();

  bool _saving = false;
  bool _otpSent = false;
  bool _verifyingOtp = false;
  String? _error;
  String? _otpError;
  String? _successMessage;

  @override
  void initState() {
    super.initState();
    final user = ref.read(authControllerProvider).user;
    _nameController = TextEditingController(text: user?.name ?? '');
    _phoneController = TextEditingController(text: user?.phone ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _otpController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_nameController.text.trim().isEmpty) {
      setState(() => _error = 'Name cannot be empty.');
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
      _successMessage = null;
    });
    try {
      final updated = await ref.read(accountApiProvider).updateProfile(
            name: _nameController.text.trim(),
            phone: _phoneController.text.trim().isEmpty ? null : _phoneController.text.trim(),
          );
      ref.read(authControllerProvider.notifier).setUser(updated);
      if (!mounted) return;
      setState(() {
        _saving = false;
        _successMessage = 'Profile updated.';
        _otpSent = false;
      });
    } catch (err) {
      setState(() {
        _saving = false;
        _error = err is ApiException ? err.message : 'Failed to update profile';
      });
    }
  }

  Future<void> _sendOtp() async {
    setState(() {
      _otpError = null;
    });
    try {
      await ref.read(accountApiProvider).requestPhoneOtp();
      if (!mounted) return;
      setState(() => _otpSent = true);
    } catch (err) {
      setState(() => _otpError = err is ApiException ? err.message : 'Failed to send code');
    }
  }

  Future<void> _verifyOtp() async {
    if (_otpController.text.trim().isEmpty) return;
    setState(() {
      _verifyingOtp = true;
      _otpError = null;
    });
    try {
      await ref.read(accountApiProvider).verifyPhoneOtp(_otpController.text.trim());
      final refreshed = await ref.read(accountApiProvider).me();
      ref.read(authControllerProvider.notifier).setUser(refreshed);
      if (!mounted) return;
      setState(() {
        _verifyingOtp = false;
        _otpSent = false;
        _otpController.clear();
        _successMessage = 'Phone number verified.';
      });
    } catch (err) {
      setState(() {
        _verifyingOtp = false;
        _otpError = err is ApiException ? err.message : 'Invalid or expired code';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider).user;
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Edit Profile')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(
              controller: _nameController,
              decoration: const InputDecoration(labelText: 'Full Name', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12)))),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(labelText: 'Phone Number', hintText: '+2519XXXXXXXX', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12)))),
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              Text(_error!, style: TextStyle(color: theme.colorScheme.error)),
            ],
            if (_successMessage != null) ...[
              const SizedBox(height: 12),
              Text(_successMessage!, style: const TextStyle(color: Colors.green)),
            ],
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _saving ? null : _save,
              style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              child: _saving
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Text('Save Changes', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ),
            if (user?.phone != null) ...[
              const SizedBox(height: 32),
              const Divider(),
              const SizedBox(height: 16),
              Row(
                children: [
                  Icon(user!.phoneVerified ? LucideIcons.shieldCheck : LucideIcons.shieldAlert, color: user.phoneVerified ? Colors.green : Colors.orange, size: 20),
                  const SizedBox(width: 8),
                  Text(
                    user.phoneVerified ? 'Phone number verified' : 'Phone number not verified',
                    style: TextStyle(fontWeight: FontWeight.bold, color: user.phoneVerified ? Colors.green : Colors.orange),
                  ),
                ],
              ),
              if (!user.phoneVerified) ...[
                const SizedBox(height: 12),
                if (!_otpSent)
                  OutlinedButton(
                    onPressed: _sendOtp,
                    style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                    child: const Text('Send Verification Code'),
                  )
                else ...[
                  TextField(
                    controller: _otpController,
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                    decoration: const InputDecoration(labelText: '6-digit code', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12)))),
                  ),
                  FilledButton(
                    onPressed: _verifyingOtp ? null : _verifyOtp,
                    style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                    child: _verifyingOtp
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : const Text('Verify'),
                  ),
                  TextButton(onPressed: _sendOtp, child: const Text('Resend Code')),
                ],
                if (_otpError != null) ...[
                  const SizedBox(height: 8),
                  Text(_otpError!, style: TextStyle(color: theme.colorScheme.error)),
                ],
              ],
            ],
          ],
        ),
      ),
    );
  }
}
