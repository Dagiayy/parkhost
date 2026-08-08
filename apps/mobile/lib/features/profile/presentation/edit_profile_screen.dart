import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/auth/data/account_api.dart';
import 'package:park_spot/features/profile/presentation/change_password_screen.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real PATCH /auth/me + POST/DELETE /auth/me/avatar + POST /auth/phone/otp/request +
/// /verify - was a dead pencil icon on the Profile screen with no destination at all, and
/// had no avatar upload, emergency contact, or password-change path at all.
class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  late final TextEditingController _nameController;
  late final TextEditingController _phoneController;
  late final TextEditingController _emergencyNameController;
  late final TextEditingController _emergencyPhoneController;
  final _otpController = TextEditingController();
  final _picker = ImagePicker();

  bool _saving = false;
  bool _avatarUpdating = false;
  bool _otpSent = false;
  bool _verifyingOtp = false;
  String? _error;
  String? _otpError;
  String? _avatarError;
  String? _successMessage;

  @override
  void initState() {
    super.initState();
    final user = ref.read(authControllerProvider).user;
    _nameController = TextEditingController(text: user?.name ?? '');
    _phoneController = TextEditingController(text: user?.phone ?? '');
    _emergencyNameController = TextEditingController(text: user?.emergencyContactName ?? '');
    _emergencyPhoneController = TextEditingController(text: user?.emergencyContactPhone ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _emergencyNameController.dispose();
    _emergencyPhoneController.dispose();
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
            // Empty string clears the field server-side rather than being omitted, so
            // "delete my emergency contact" is a real, reachable action from this form.
            emergencyContactName: _emergencyNameController.text.trim(),
            emergencyContactPhone: _emergencyPhoneController.text.trim(),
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

  Future<void> _showAvatarOptions() async {
    final user = ref.read(authControllerProvider).user;
    final choice = await showModalBottomSheet<String>(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(AppTheme.radiusLg))),
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(LucideIcons.image),
              title: const Text('Choose from Gallery'),
              onTap: () => Navigator.pop(context, 'gallery'),
            ),
            ListTile(
              leading: const Icon(LucideIcons.camera),
              title: const Text('Take Photo'),
              onTap: () => Navigator.pop(context, 'camera'),
            ),
            if (user?.avatarUrl != null)
              ListTile(
                leading: Icon(LucideIcons.trash2, color: Theme.of(context).colorScheme.error),
                title: Text('Remove Photo', style: TextStyle(color: Theme.of(context).colorScheme.error)),
                onTap: () => Navigator.pop(context, 'remove'),
              ),
          ],
        ),
      ),
    );

    if (choice == 'gallery') {
      await _pickAndUpload(ImageSource.gallery);
    } else if (choice == 'camera') {
      await _pickAndUpload(ImageSource.camera);
    } else if (choice == 'remove') {
      await _removeAvatar();
    }
  }

  Future<void> _pickAndUpload(ImageSource source) async {
    final XFile? picked;
    try {
      picked = await _picker.pickImage(source: source, imageQuality: 85, maxWidth: 1024);
    } catch (err) {
      if (!mounted) return;
      setState(() => _avatarError = 'Could not access ${source == ImageSource.camera ? 'camera' : 'gallery'}.');
      return;
    }
    if (picked == null) return;

    setState(() {
      _avatarUpdating = true;
      _avatarError = null;
    });
    try {
      final bytes = await picked.readAsBytes();
      final updated = await ref.read(accountApiProvider).uploadAvatar(bytes, picked.name);
      ref.read(authControllerProvider.notifier).setUser(updated);
      if (!mounted) return;
      setState(() => _avatarUpdating = false);
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _avatarUpdating = false;
        _avatarError = err is ApiException ? err.message : 'Failed to upload photo';
      });
    }
  }

  Future<void> _removeAvatar() async {
    setState(() {
      _avatarUpdating = true;
      _avatarError = null;
    });
    try {
      final updated = await ref.read(accountApiProvider).removeAvatar();
      ref.read(authControllerProvider.notifier).setUser(updated);
      if (!mounted) return;
      setState(() => _avatarUpdating = false);
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _avatarUpdating = false;
        _avatarError = err is ApiException ? err.message : 'Failed to remove photo';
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
        padding: const EdgeInsets.all(AppTheme.spaceLg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Container(
                    width: 96,
                    height: 96,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: theme.brightness == Brightness.dark ? const Color(0xFF26262B) : const Color(0xFF111111),
                      border: Border.all(color: theme.dividerColor, width: 1),
                    ),
                    child: _avatarUpdating
                        ? const Center(child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white70))
                        : user?.avatarUrl != null
                            ? Image.network(
                                user!.avatarUrl!,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) => const Icon(LucideIcons.user, size: 40, color: Colors.white70),
                              )
                            : const Icon(LucideIcons.user, size: 40, color: Colors.white70),
                  ),
                  Positioned(
                    right: -4,
                    bottom: -4,
                    child: GestureDetector(
                      onTap: _avatarUpdating ? null : _showAvatarOptions,
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: theme.colorScheme.secondary,
                          border: Border.all(color: theme.scaffoldBackgroundColor, width: 2),
                        ),
                        child: const Icon(LucideIcons.camera, size: 16, color: Colors.white),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            if (_avatarError != null) ...[
              const SizedBox(height: 8),
              Center(child: Text(_avatarError!, style: TextStyle(color: theme.colorScheme.error, fontSize: 13))),
            ],
            const SizedBox(height: AppTheme.spaceLg),
            PremiumCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    controller: _nameController,
                    decoration: const InputDecoration(labelText: 'Full Name', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                  ),
                  const SizedBox(height: AppTheme.spaceMd),
                  TextField(
                    controller: _phoneController,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(labelText: 'Phone Number', hintText: '+2519XXXXXXXX', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppTheme.spaceMd),
            Text('Emergency Contact', style: theme.textTheme.labelLarge),
            const SizedBox(height: 8),
            PremiumCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    controller: _emergencyNameController,
                    decoration: const InputDecoration(labelText: 'Contact Name', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                  ),
                  const SizedBox(height: AppTheme.spaceMd),
                  TextField(
                    controller: _emergencyPhoneController,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(labelText: 'Contact Phone', hintText: '+2519XXXXXXXX', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                  ),
                ],
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              Text(_error!, style: TextStyle(color: theme.colorScheme.error)),
            ],
            if (_successMessage != null) ...[
              const SizedBox(height: 12),
              Text(_successMessage!, style: const TextStyle(color: Colors.green)),
            ],
            const SizedBox(height: AppTheme.spaceLg),
            PrimaryButton(
              text: 'Save Changes',
              isLoading: _saving,
              onPressed: _saving ? null : _save,
            ),
            const SizedBox(height: AppTheme.spaceMd),
            OutlinedButton.icon(
              onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ChangePasswordScreen())),
              icon: const Icon(LucideIcons.lock),
              label: const Text('Change Password'),
              style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl))),
            ),
            if (user?.phone != null) ...[
              const SizedBox(height: AppTheme.spaceXl),
              const Divider(),
              const SizedBox(height: AppTheme.spaceMd),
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
                    style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl))),
                    child: const Text('Send Verification Code'),
                  )
                else ...[
                  TextField(
                    controller: _otpController,
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                    decoration: const InputDecoration(labelText: '6-digit code', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                  ),
                  PrimaryButton(
                    text: 'Verify',
                    isLoading: _verifyingOtp,
                    onPressed: _verifyingOtp ? null : _verifyOtp,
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
