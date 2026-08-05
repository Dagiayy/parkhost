import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/features/auth/application/auth_controller.dart';
import 'package:park_spot_attendant/features/auth/application/auth_state.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _submit() {
    final email = _emailController.text.trim();
    final password = _passwordController.text;
    if (email.isEmpty || password.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLocalizations.of(context)!.enterEmailPassword)),
      );
      return;
    }
    FocusScope.of(context).unfocus();
    ref.read(authControllerProvider.notifier).login(email, password);
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    final isLoading = authState.status == AuthStatus.loading;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: EdgeInsets.symmetric(horizontal: 28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  width: 72,
                  height: 72,
                  decoration: BoxDecoration(
                    color: Theme.of(context).primaryColor.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  alignment: Alignment.center,
                  child: Icon(LucideIcons.shieldCheck, color: Theme.of(context).primaryColor, size: 36),
                ),
                SizedBox(height: 32),
                Text(
                  AppLocalizations.of(context)!.attendantGatePortal,
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800, letterSpacing: 1),
                ),
                SizedBox(height: 8),
                Text(
                  AppLocalizations.of(context)!.signInSubtitle,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                SizedBox(height: 32),

                if (authState.error != null) ...[
                  Card(
                    margin: EdgeInsets.zero,
                    color: Theme.of(context).colorScheme.error.withOpacity(0.1),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: BorderSide(color: Theme.of(context).colorScheme.error.withOpacity(0.3)),
                    ),
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Row(
                        children: [
                          Icon(LucideIcons.alertCircle, color: Theme.of(context).colorScheme.error, size: 20),
                          SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              authState.error!,
                              style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.error),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  SizedBox(height: 24),
                ],

                TextField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  style: Theme.of(context).textTheme.titleMedium,
                  decoration: InputDecoration(
                    labelText: AppLocalizations.of(context)!.email,
                    prefixIcon: Icon(LucideIcons.mail, color: Theme.of(context).primaryColor),
                    filled: true,
                    fillColor: Theme.of(context).cardColor,
                    contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                  ),
                ),
                SizedBox(height: 16),
                TextField(
                  controller: _passwordController,
                  obscureText: _obscurePassword,
                  style: Theme.of(context).textTheme.titleMedium,
                  decoration: InputDecoration(
                    labelText: AppLocalizations.of(context)!.password,
                    prefixIcon: Icon(LucideIcons.lock, color: Theme.of(context).primaryColor),
                    suffixIcon: IconButton(
                      icon: Icon(_obscurePassword ? LucideIcons.eye : LucideIcons.eyeOff, color: Theme.of(context).iconTheme.color),
                      onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                    ),
                    filled: true,
                    fillColor: Theme.of(context).cardColor,
                    contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                  ),
                  onSubmitted: (_) => _submit(),
                ),
                SizedBox(height: 32),
                SizedBox(
                  height: 60,
                  child: AttendantButton(
                    label: AppLocalizations.of(context)!.signIn,
                    icon: LucideIcons.logIn,
                    isLoading: isLoading,
                    backgroundColor: Theme.of(context).primaryColor,
                    onPressed: _submit,
                  ),
                ),
                SizedBox(height: 24),
                Text(
                  AppLocalizations.of(context)!.contactManagerForAccess,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(color: AttendantTheme.textDim),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
