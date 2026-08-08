import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/auth/data/account_api.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/shared/widgets/primary_button.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real POST /auth/change-password - changeOwnPassword revokes every OTHER session
/// server-side once this succeeds (see auth.service.ts), so this screen tells the driver
/// that up front rather than leaving it a silent side effect.
class ChangePasswordScreen extends ConsumerStatefulWidget {
  const ChangePasswordScreen({super.key});

  @override
  ConsumerState<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends ConsumerState<ChangePasswordScreen> {
  final _currentController = TextEditingController();
  final _newController = TextEditingController();
  final _confirmController = TextEditingController();

  bool _obscureCurrent = true;
  bool _obscureNew = true;
  bool _saving = false;
  String? _error;
  bool _done = false;

  @override
  void dispose() {
    _currentController.dispose();
    _newController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final current = _currentController.text;
    final next = _newController.text;
    final confirm = _confirmController.text;

    if (current.isEmpty) {
      setState(() => _error = 'Enter your current password.');
      return;
    }
    if (next.length < 8) {
      setState(() => _error = 'New password must be at least 8 characters.');
      return;
    }
    if (next != confirm) {
      setState(() => _error = 'New password and confirmation do not match.');
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await ref.read(accountApiProvider).changePassword(current, next);
      if (!mounted) return;
      setState(() {
        _saving = false;
        _done = true;
      });
    } catch (err) {
      setState(() {
        _saving = false;
        _error = err is ApiException ? err.message : 'Failed to change password';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Change Password')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppTheme.spaceLg),
        child: _done
            ? Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SizedBox(height: AppTheme.spaceXl),
                  const Icon(Icons.check_circle, color: Colors.green, size: 56),
                  const SizedBox(height: AppTheme.spaceMd),
                  const Text('Password changed', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 18)),
                  const SizedBox(height: 8),
                  const Text(
                    'You have been signed out of your other devices for security. This device stays signed in.',
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: AppTheme.spaceLg),
                  PrimaryButton(text: 'Done', onPressed: () => Navigator.pop(context)),
                ],
              )
            : Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Changing your password will sign you out of every other device signed into your account.',
                    style: theme.textTheme.bodySmall?.copyWith(color: theme.textTheme.bodySmall?.color?.withValues(alpha: 0.7)),
                  ),
                  const SizedBox(height: AppTheme.spaceLg),
                  PremiumCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        TextField(
                          controller: _currentController,
                          obscureText: _obscureCurrent,
                          decoration: InputDecoration(
                            labelText: 'Current Password',
                            border: const OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm))),
                            suffixIcon: IconButton(
                              icon: Icon(_obscureCurrent ? Icons.visibility_off : Icons.visibility),
                              onPressed: () => setState(() => _obscureCurrent = !_obscureCurrent),
                            ),
                          ),
                        ),
                        const SizedBox(height: AppTheme.spaceMd),
                        TextField(
                          controller: _newController,
                          obscureText: _obscureNew,
                          decoration: InputDecoration(
                            labelText: 'New Password',
                            helperText: 'At least 8 characters',
                            border: const OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm))),
                            suffixIcon: IconButton(
                              icon: Icon(_obscureNew ? Icons.visibility_off : Icons.visibility),
                              onPressed: () => setState(() => _obscureNew = !_obscureNew),
                            ),
                          ),
                        ),
                        const SizedBox(height: AppTheme.spaceMd),
                        TextField(
                          controller: _confirmController,
                          obscureText: _obscureNew,
                          decoration: const InputDecoration(labelText: 'Confirm New Password', border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(AppTheme.radiusSm)))),
                        ),
                      ],
                    ),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 12),
                    Text(_error!, style: TextStyle(color: theme.colorScheme.error)),
                  ],
                  const SizedBox(height: AppTheme.spaceLg),
                  PrimaryButton(
                    text: 'Update Password',
                    isLoading: _saving,
                    onPressed: _saving ? null : _submit,
                  ),
                ],
              ),
      ),
    );
  }
}
