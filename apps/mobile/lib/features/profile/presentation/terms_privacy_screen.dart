import 'package:flutter/material.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Static Terms of Service / Privacy Policy text - there's no CMS or versioned legal
/// document store in this codebase, so this is fixed copy rather than fetched content.
class TermsPrivacyScreen extends StatelessWidget {
  const TermsPrivacyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.termsAndPrivacy)),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppTheme.spaceLg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(l10n.termsOfService, style: theme.textTheme.displayLarge?.copyWith(fontSize: 20)),
            const SizedBox(height: AppTheme.spaceSm),
            Text(l10n.termsOfServiceBody, style: TextStyle(height: 1.5, color: theme.textTheme.bodyMedium?.color)),
            const SizedBox(height: AppTheme.spaceXl),
            Text(l10n.privacyPolicy, style: theme.textTheme.displayLarge?.copyWith(fontSize: 20)),
            const SizedBox(height: AppTheme.spaceSm),
            Text(l10n.privacyPolicyBody, style: TextStyle(height: 1.5, color: theme.textTheme.bodyMedium?.color)),
          ],
        ),
      ),
    );
  }
}
