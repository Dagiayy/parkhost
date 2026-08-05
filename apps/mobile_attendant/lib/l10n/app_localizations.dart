import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_am.dart';
import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
      : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
    delegate,
    GlobalMaterialLocalizations.delegate,
    GlobalCupertinoLocalizations.delegate,
    GlobalWidgetsLocalizations.delegate,
  ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('am'),
    Locale('en')
  ];

  /// The title of the application
  ///
  /// In en, this message translates to:
  /// **'ParkSpot Attendant'**
  String get appTitle;

  /// No description provided for @verifyQr.
  ///
  /// In en, this message translates to:
  /// **'Verify QR'**
  String get verifyQr;

  /// No description provided for @entry.
  ///
  /// In en, this message translates to:
  /// **'Entry'**
  String get entry;

  /// No description provided for @exit.
  ///
  /// In en, this message translates to:
  /// **'Exit'**
  String get exit;

  /// No description provided for @walkIn.
  ///
  /// In en, this message translates to:
  /// **'Walk-In'**
  String get walkIn;

  /// No description provided for @tools.
  ///
  /// In en, this message translates to:
  /// **'Tools'**
  String get tools;

  /// No description provided for @attendantTools.
  ///
  /// In en, this message translates to:
  /// **'Attendant Tools'**
  String get attendantTools;

  /// No description provided for @shiftAndOperations.
  ///
  /// In en, this message translates to:
  /// **'SHIFT & OPERATIONS'**
  String get shiftAndOperations;

  /// No description provided for @shiftPortal.
  ///
  /// In en, this message translates to:
  /// **'Shift Portal'**
  String get shiftPortal;

  /// No description provided for @shiftPortalSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Select facility and view today\'s shift stats'**
  String get shiftPortalSubtitle;

  /// No description provided for @realTimeCapacity.
  ///
  /// In en, this message translates to:
  /// **'Real-Time Capacity'**
  String get realTimeCapacity;

  /// No description provided for @realTimeCapacitySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Reserved vs Walk-in availability'**
  String get realTimeCapacitySubtitle;

  /// No description provided for @reportsAndLogs.
  ///
  /// In en, this message translates to:
  /// **'REPORTS & LOGS'**
  String get reportsAndLogs;

  /// No description provided for @paymentLogger.
  ///
  /// In en, this message translates to:
  /// **'Payment Logger'**
  String get paymentLogger;

  /// No description provided for @paymentLoggerSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Cash drawer tally & POS logs'**
  String get paymentLoggerSubtitle;

  /// No description provided for @incidentReporting.
  ///
  /// In en, this message translates to:
  /// **'Incident Reporting'**
  String get incidentReporting;

  /// No description provided for @incidentReportingSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Space unavailable or damage notes'**
  String get incidentReportingSubtitle;

  /// No description provided for @gateAlerts.
  ///
  /// In en, this message translates to:
  /// **'Gate Alerts'**
  String get gateAlerts;

  /// No description provided for @gateAlertsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Manager broadcasts & reminders'**
  String get gateAlertsSubtitle;

  /// No description provided for @shiftReports.
  ///
  /// In en, this message translates to:
  /// **'Shift Reports'**
  String get shiftReports;

  /// No description provided for @shiftReportsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Vehicles processed & cash tally'**
  String get shiftReportsSubtitle;

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'SETTINGS'**
  String get settings;

  /// No description provided for @profileAndSettings.
  ///
  /// In en, this message translates to:
  /// **'Profile & Settings'**
  String get profileAndSettings;

  /// No description provided for @profileAndSettingsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Bluetooth printer setup and preferences'**
  String get profileAndSettingsSubtitle;

  /// No description provided for @profileTitle.
  ///
  /// In en, this message translates to:
  /// **'Attendant Profile & Settings'**
  String get profileTitle;

  /// No description provided for @employeeId.
  ///
  /// In en, this message translates to:
  /// **'Employee ID: {id}'**
  String employeeId(String id);

  /// No description provided for @activeOnShift.
  ///
  /// In en, this message translates to:
  /// **'ACTIVE ON SHIFT'**
  String get activeOnShift;

  /// No description provided for @offDuty.
  ///
  /// In en, this message translates to:
  /// **'OFF DUTY'**
  String get offDuty;

  /// No description provided for @performanceBenchmarks.
  ///
  /// In en, this message translates to:
  /// **'Performance Benchmarks'**
  String get performanceBenchmarks;

  /// No description provided for @scanAccuracy.
  ///
  /// In en, this message translates to:
  /// **'Scan Accuracy'**
  String get scanAccuracy;

  /// No description provided for @shiftsWorked.
  ///
  /// In en, this message translates to:
  /// **'Shifts Worked'**
  String get shiftsWorked;

  /// No description provided for @safetyEscs.
  ///
  /// In en, this message translates to:
  /// **'Safety Escs'**
  String get safetyEscs;

  /// No description provided for @gateOperationalSettings.
  ///
  /// In en, this message translates to:
  /// **'Gate Operational Settings'**
  String get gateOperationalSettings;

  /// No description provided for @appLanguage.
  ///
  /// In en, this message translates to:
  /// **'App Language'**
  String get appLanguage;

  /// No description provided for @appLanguageSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Change application display language'**
  String get appLanguageSubtitle;

  /// No description provided for @darkThemeMode.
  ///
  /// In en, this message translates to:
  /// **'Dark Theme Mode'**
  String get darkThemeMode;

  /// No description provided for @darkThemeModeSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Toggle between dark cockpit theme and light outdoor UI'**
  String get darkThemeModeSubtitle;

  /// No description provided for @highContrastMode.
  ///
  /// In en, this message translates to:
  /// **'High Contrast Sunlight Mode'**
  String get highContrastMode;

  /// No description provided for @highContrastModeSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Enhance screen contrast for bright outdoor usage'**
  String get highContrastModeSubtitle;

  /// No description provided for @hapticFeedback.
  ///
  /// In en, this message translates to:
  /// **'Haptic Vibration Feedback'**
  String get hapticFeedback;

  /// No description provided for @hapticFeedbackSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Vibrate on successful QR scan and vehicle check-in'**
  String get hapticFeedbackSubtitle;

  /// No description provided for @audioScanBeep.
  ///
  /// In en, this message translates to:
  /// **'Audio Scan Beep'**
  String get audioScanBeep;

  /// No description provided for @audioScanBeepSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Play confirmation tone on ticket validation'**
  String get audioScanBeepSubtitle;

  /// No description provided for @hardwarePrinter.
  ///
  /// In en, this message translates to:
  /// **'Hardware & POS Printer'**
  String get hardwarePrinter;

  /// No description provided for @activeMobilePrinter.
  ///
  /// In en, this message translates to:
  /// **'Active Mobile Printer'**
  String get activeMobilePrinter;

  /// No description provided for @supervisorSupport.
  ///
  /// In en, this message translates to:
  /// **'Supervisor & Support Actions'**
  String get supervisorSupport;

  /// No description provided for @callManager.
  ///
  /// In en, this message translates to:
  /// **'CALL LOT MANAGER DIRECTLY (+1 800 555-PARK)'**
  String get callManager;

  /// No description provided for @logout.
  ///
  /// In en, this message translates to:
  /// **'LOGOUT OF GATE APP'**
  String get logout;

  /// No description provided for @appVersion.
  ///
  /// In en, this message translates to:
  /// **'ParkSpot Attendant v1.0.0+1 • Build 2026.07'**
  String get appVersion;

  /// No description provided for @enterEmailPassword.
  ///
  /// In en, this message translates to:
  /// **'Please enter your email and password'**
  String get enterEmailPassword;

  /// No description provided for @attendantGatePortal.
  ///
  /// In en, this message translates to:
  /// **'ATTENDANT GATE PORTAL'**
  String get attendantGatePortal;

  /// No description provided for @signInSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Sign in with your gate attendant account'**
  String get signInSubtitle;

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get email;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get password;

  /// No description provided for @signIn.
  ///
  /// In en, this message translates to:
  /// **'SIGN IN'**
  String get signIn;

  /// No description provided for @contactManagerForAccess.
  ///
  /// In en, this message translates to:
  /// **'Attendant accounts are created by your parking manager. Contact them if you need access.'**
  String get contactManagerForAccess;

  /// No description provided for @invalidPin.
  ///
  /// In en, this message translates to:
  /// **'Invalid PIN. Please try again.'**
  String get invalidPin;

  /// No description provided for @startShiftClockIn.
  ///
  /// In en, this message translates to:
  /// **'Start Shift (Clock In)'**
  String get startShiftClockIn;

  /// No description provided for @enterStartingFloat.
  ///
  /// In en, this message translates to:
  /// **'Enter starting physical cash float in drawer:'**
  String get enterStartingFloat;

  /// No description provided for @confirmClockIn.
  ///
  /// In en, this message translates to:
  /// **'CONFIRM CLOCK IN'**
  String get confirmClockIn;

  /// No description provided for @startYourShift.
  ///
  /// In en, this message translates to:
  /// **'START YOUR SHIFT'**
  String get startYourShift;

  /// No description provided for @enterGatePin.
  ///
  /// In en, this message translates to:
  /// **'Enter the gate PIN for this terminal to continue'**
  String get enterGatePin;

  /// No description provided for @autoDetectedFacility.
  ///
  /// In en, this message translates to:
  /// **'Auto-Detected Facility:'**
  String get autoDetectedFacility;

  /// No description provided for @enter4DigitPin.
  ///
  /// In en, this message translates to:
  /// **'Enter 4-Digit Employee PIN:'**
  String get enter4DigitPin;

  /// No description provided for @attendantShiftPortal.
  ///
  /// In en, this message translates to:
  /// **'Attendant Shift Portal'**
  String get attendantShiftPortal;

  /// No description provided for @onDutyGateStaff.
  ///
  /// In en, this message translates to:
  /// **'On-Duty Gate Staff'**
  String get onDutyGateStaff;

  /// No description provided for @clockedIn.
  ///
  /// In en, this message translates to:
  /// **'CLOCKED IN'**
  String get clockedIn;

  /// No description provided for @shiftStarted.
  ///
  /// In en, this message translates to:
  /// **'Shift Started: {time}'**
  String shiftStarted(String time);

  /// No description provided for @openingFloat.
  ///
  /// In en, this message translates to:
  /// **'Opening Float: \${amount}'**
  String openingFloat(String amount);

  /// No description provided for @clockInAndStartShift.
  ///
  /// In en, this message translates to:
  /// **'CLOCK IN & START SHIFT'**
  String get clockInAndStartShift;

  /// No description provided for @endShiftAndClockOut.
  ///
  /// In en, this message translates to:
  /// **'END SHIFT & CLOCK OUT'**
  String get endShiftAndClockOut;

  /// No description provided for @shiftHighlights.
  ///
  /// In en, this message translates to:
  /// **'Shift Highlights'**
  String get shiftHighlights;

  /// No description provided for @vehiclesProcessed.
  ///
  /// In en, this message translates to:
  /// **'Vehicles Processed'**
  String get vehiclesProcessed;

  /// No description provided for @shiftCashTally.
  ///
  /// In en, this message translates to:
  /// **'Shift Cash Tally'**
  String get shiftCashTally;

  /// No description provided for @walkInsChecked.
  ///
  /// In en, this message translates to:
  /// **'Walk-Ins Checked'**
  String get walkInsChecked;

  /// No description provided for @incidentsLogged.
  ///
  /// In en, this message translates to:
  /// **'Incidents Logged'**
  String get incidentsLogged;

  /// No description provided for @phase2AdvancedShiftTools.
  ///
  /// In en, this message translates to:
  /// **'Phase 2 Advanced Shift Tools'**
  String get phase2AdvancedShiftTools;

  /// No description provided for @phase2FeaturesList.
  ///
  /// In en, this message translates to:
  /// **'• Biometric Face ID Shift Check-in\n• Handover Notes to Next Attendant\n• Supervisor Remote Approval'**
  String get phase2FeaturesList;

  /// No description provided for @endShiftCloseout.
  ///
  /// In en, this message translates to:
  /// **'End Shift Closeout'**
  String get endShiftCloseout;

  /// No description provided for @shiftCashCollected.
  ///
  /// In en, this message translates to:
  /// **'Shift Cash Collected: \${amount}'**
  String shiftCashCollected(String amount);

  /// No description provided for @enterClosingPhysicalCash.
  ///
  /// In en, this message translates to:
  /// **'Enter Total Closing Physical Cash in Drawer:'**
  String get enterClosingPhysicalCash;

  /// No description provided for @confirmClockOut.
  ///
  /// In en, this message translates to:
  /// **'CONFIRM CLOCK OUT'**
  String get confirmClockOut;

  /// No description provided for @shiftEndedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Shift ended successfully. Summary generated.'**
  String get shiftEndedSuccessfully;

  /// No description provided for @enterLicensePlate.
  ///
  /// In en, this message translates to:
  /// **'Please enter a vehicle license plate.'**
  String get enterLicensePlate;

  /// No description provided for @digitalEntryTicket.
  ///
  /// In en, this message translates to:
  /// **'DIGITAL ENTRY TICKET'**
  String get digitalEntryTicket;

  /// No description provided for @garageEntrance.
  ///
  /// In en, this message translates to:
  /// **'Grand Central Garage - Entrance Gate 1'**
  String get garageEntrance;

  /// No description provided for @ticketNumber.
  ///
  /// In en, this message translates to:
  /// **'TICKET #{bookingCode}'**
  String ticketNumber(String bookingCode);

  /// No description provided for @plateNumberLabel.
  ///
  /// In en, this message translates to:
  /// **'Plate Number:'**
  String get plateNumberLabel;

  /// No description provided for @assignedSpotLabel.
  ///
  /// In en, this message translates to:
  /// **'Assigned Spot:'**
  String get assignedSpotLabel;

  /// No description provided for @entryTimeLabel.
  ///
  /// In en, this message translates to:
  /// **'Entry Time:'**
  String get entryTimeLabel;

  /// No description provided for @printTicket.
  ///
  /// In en, this message translates to:
  /// **'PRINT TICKET'**
  String get printTicket;

  /// No description provided for @ticketSentToPrinter.
  ///
  /// In en, this message translates to:
  /// **'Ticket sent to Bluetooth POS printer!'**
  String get ticketSentToPrinter;

  /// No description provided for @done.
  ///
  /// In en, this message translates to:
  /// **'DONE'**
  String get done;

  /// No description provided for @logVehicleEntry.
  ///
  /// In en, this message translates to:
  /// **'Log Vehicle Entry'**
  String get logVehicleEntry;

  /// No description provided for @walkInCapacity.
  ///
  /// In en, this message translates to:
  /// **'Walk-in Capacity'**
  String get walkInCapacity;

  /// No description provided for @spotsAvailable.
  ///
  /// In en, this message translates to:
  /// **'{count} Spots Available'**
  String spotsAvailable(int count);

  /// No description provided for @reservedInventory.
  ///
  /// In en, this message translates to:
  /// **'Reserved Inventory'**
  String get reservedInventory;

  /// No description provided for @spotsHeld.
  ///
  /// In en, this message translates to:
  /// **'{count} Spots Held'**
  String spotsHeld(int count);

  /// No description provided for @vehicleLicensePlateNumber.
  ///
  /// In en, this message translates to:
  /// **'Vehicle License Plate Number'**
  String get vehicleLicensePlateNumber;

  /// No description provided for @plateHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. KBC-9081'**
  String get plateHint;

  /// No description provided for @selectVehicleCategory.
  ///
  /// In en, this message translates to:
  /// **'Select Vehicle Category'**
  String get selectVehicleCategory;

  /// No description provided for @inventoryAllocation.
  ///
  /// In en, this message translates to:
  /// **'Inventory Allocation'**
  String get inventoryAllocation;

  /// No description provided for @walkInInventory.
  ///
  /// In en, this message translates to:
  /// **'Walk-In Inventory'**
  String get walkInInventory;

  /// No description provided for @reservedPool.
  ///
  /// In en, this message translates to:
  /// **'Reserved Pool'**
  String get reservedPool;

  /// No description provided for @vehicleDamageNotes.
  ///
  /// In en, this message translates to:
  /// **'Existing Vehicle Damage / Notes (Optional)'**
  String get vehicleDamageNotes;

  /// No description provided for @damageHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Dent on rear fender, cracked windshield'**
  String get damageHint;

  /// No description provided for @photoAttached.
  ///
  /// In en, this message translates to:
  /// **'Photo Attached (1 file)'**
  String get photoAttached;

  /// No description provided for @takeOptionalPhoto.
  ///
  /// In en, this message translates to:
  /// **'Take Optional Vehicle Photo'**
  String get takeOptionalPhoto;

  /// No description provided for @confirmEntryAndPrint.
  ///
  /// In en, this message translates to:
  /// **'CONFIRM ENTRY & PRINT TICKET'**
  String get confirmEntryAndPrint;

  /// No description provided for @verifyReservation.
  ///
  /// In en, this message translates to:
  /// **'Verify Reservation'**
  String get verifyReservation;

  /// No description provided for @pointCameraAtDriver.
  ///
  /// In en, this message translates to:
  /// **'Point Camera at Driver QR Code'**
  String get pointCameraAtDriver;

  /// No description provided for @scanValidQr.
  ///
  /// In en, this message translates to:
  /// **'Scan Valid QR'**
  String get scanValidQr;

  /// No description provided for @scanExpired.
  ///
  /// In en, this message translates to:
  /// **'Scan Expired'**
  String get scanExpired;

  /// No description provided for @wrongLot.
  ///
  /// In en, this message translates to:
  /// **'Wrong Lot'**
  String get wrongLot;

  /// No description provided for @manualLookup.
  ///
  /// In en, this message translates to:
  /// **'Manual Lookup (Booking Code / Plate / Phone)'**
  String get manualLookup;

  /// No description provided for @lookupHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. PS-8921 or KBC-492A'**
  String get lookupHint;

  /// No description provided for @verify.
  ///
  /// In en, this message translates to:
  /// **'VERIFY'**
  String get verify;

  /// No description provided for @quickTest.
  ///
  /// In en, this message translates to:
  /// **'Quick Test: '**
  String get quickTest;

  /// No description provided for @validStatus.
  ///
  /// In en, this message translates to:
  /// **' (Valid)'**
  String get validStatus;

  /// No description provided for @expiredStatus.
  ///
  /// In en, this message translates to:
  /// **' (Expired)'**
  String get expiredStatus;

  /// No description provided for @wrongLotStatus.
  ///
  /// In en, this message translates to:
  /// **' (Wrong Lot)'**
  String get wrongLotStatus;

  /// No description provided for @anprCameraPhase2.
  ///
  /// In en, this message translates to:
  /// **'Phase 2: ANPR Camera Automatic Plate Match & Facial ID Verification enabled in hardware mode.'**
  String get anprCameraPhase2;

  /// No description provided for @matchVerified.
  ///
  /// In en, this message translates to:
  /// **'MATCH VERIFIED — PERMIT ENTRY'**
  String get matchVerified;

  /// No description provided for @reservationExpired.
  ///
  /// In en, this message translates to:
  /// **'RESERVATION EXPIRED'**
  String get reservationExpired;

  /// No description provided for @facilityVehicleMismatch.
  ///
  /// In en, this message translates to:
  /// **'FACILITY / VEHICLE MISMATCH'**
  String get facilityVehicleMismatch;

  /// No description provided for @noBookingFound.
  ///
  /// In en, this message translates to:
  /// **'NO BOOKING FOUND'**
  String get noBookingFound;

  /// No description provided for @codeLabel.
  ///
  /// In en, this message translates to:
  /// **'Code: {code}'**
  String codeLabel(String code);

  /// No description provided for @paidLabel.
  ///
  /// In en, this message translates to:
  /// **'Paid: \${amount}'**
  String paidLabel(String amount);

  /// No description provided for @driverLabel.
  ///
  /// In en, this message translates to:
  /// **'Driver: {name} ({phone})'**
  String driverLabel(String name, String phone);

  /// No description provided for @assignedLabel.
  ///
  /// In en, this message translates to:
  /// **'Assigned: {facilityName}'**
  String assignedLabel(String facilityName);

  /// No description provided for @confirmEntryOpenSession.
  ///
  /// In en, this message translates to:
  /// **'CONFIRM ENTRY & OPEN SESSION'**
  String get confirmEntryOpenSession;

  /// No description provided for @sessionOpenedMessage.
  ///
  /// In en, this message translates to:
  /// **'Session opened for {plate}. Barrier trigger signal sent!'**
  String sessionOpenedMessage(String plate);

  /// No description provided for @convertToWalkInRate.
  ///
  /// In en, this message translates to:
  /// **'CONVERT TO WALK-IN RATE'**
  String get convertToWalkInRate;

  /// No description provided for @redirectingWalkIn.
  ///
  /// In en, this message translates to:
  /// **'Redirecting to Walk-in registration...'**
  String get redirectingWalkIn;

  /// No description provided for @walkInDemandQuoting.
  ///
  /// In en, this message translates to:
  /// **'Walk-In Demand & Quoting'**
  String get walkInDemandQuoting;

  /// No description provided for @walkInCapacityStatus.
  ///
  /// In en, this message translates to:
  /// **'Walk-in Capacity Status'**
  String get walkInCapacityStatus;

  /// No description provided for @availableWalkInSpots.
  ///
  /// In en, this message translates to:
  /// **'{count} Available Walk-in Spots'**
  String availableWalkInSpots(int count);

  /// No description provided for @strictlySeparatedFromReserved.
  ///
  /// In en, this message translates to:
  /// **'Strictly separated from {count} reserved spots'**
  String strictlySeparatedFromReserved(int count);

  /// No description provided for @onTheSpotQuoting.
  ///
  /// In en, this message translates to:
  /// **'On-the-Spot Quoting & Registration'**
  String get onTheSpotQuoting;

  /// No description provided for @enterVehicleLicensePlateHint.
  ///
  /// In en, this message translates to:
  /// **'Enter Vehicle License Plate'**
  String get enterVehicleLicensePlateHint;

  /// No description provided for @estimatedStayDuration.
  ///
  /// In en, this message translates to:
  /// **'Estimated Stay Duration (Hours):'**
  String get estimatedStayDuration;

  /// No description provided for @hrs.
  ///
  /// In en, this message translates to:
  /// **'{h} hrs'**
  String hrs(int h);

  /// No description provided for @calculatedWalkInQuote.
  ///
  /// In en, this message translates to:
  /// **'Calculated Walk-In Quote:'**
  String get calculatedWalkInQuote;

  /// No description provided for @collectPaymentIssueTicket.
  ///
  /// In en, this message translates to:
  /// **'COLLECT PAYMENT & ISSUE TICKET'**
  String get collectPaymentIssueTicket;

  /// No description provided for @pleaseEnterPlateNumber.
  ///
  /// In en, this message translates to:
  /// **'Please enter plate number.'**
  String get pleaseEnterPlateNumber;

  /// No description provided for @convertWalkInToAppUser.
  ///
  /// In en, this message translates to:
  /// **'CONVERT WALK-IN TO APP USER'**
  String get convertWalkInToAppUser;

  /// No description provided for @offerCustomerDiscount.
  ///
  /// In en, this message translates to:
  /// **'Offer customer 15% discount on next parking reservation!'**
  String get offerCustomerDiscount;

  /// No description provided for @driverMobilePhone.
  ///
  /// In en, this message translates to:
  /// **'Driver Mobile Phone (+1 ...)'**
  String get driverMobilePhone;

  /// No description provided for @sendAppDownloadLink.
  ///
  /// In en, this message translates to:
  /// **'SEND APP DOWNLOAD LINK & VOUCHER'**
  String get sendAppDownloadLink;

  /// No description provided for @smsInvitationSent.
  ///
  /// In en, this message translates to:
  /// **'SMS Invitation & 15% Discount Voucher sent!'**
  String get smsInvitationSent;

  /// No description provided for @skipConversion.
  ///
  /// In en, this message translates to:
  /// **'SKIP CONVERSION'**
  String get skipConversion;

  /// No description provided for @vehicleExitCheckout.
  ///
  /// In en, this message translates to:
  /// **'Vehicle Exit & Checkout'**
  String get vehicleExitCheckout;

  /// No description provided for @searchActiveSessionHint.
  ///
  /// In en, this message translates to:
  /// **'Search active session by plate or code...'**
  String get searchActiveSessionHint;

  /// No description provided for @activeParkedSessions.
  ///
  /// In en, this message translates to:
  /// **'Active Parked Sessions'**
  String get activeParkedSessions;

  /// No description provided for @noActiveSessionsMatch.
  ///
  /// In en, this message translates to:
  /// **'No active parked sessions match search.'**
  String get noActiveSessionsMatch;

  /// No description provided for @spotAndType.
  ///
  /// In en, this message translates to:
  /// **'Spot: {spot} | {type}'**
  String spotAndType(String spot, String type);

  /// No description provided for @parkedMins.
  ///
  /// In en, this message translates to:
  /// **'Parked: {mins} mins'**
  String parkedMins(int mins);

  /// No description provided for @paidInApp.
  ///
  /// In en, this message translates to:
  /// **'PAID IN APP'**
  String get paidInApp;

  /// No description provided for @dueOnExit.
  ///
  /// In en, this message translates to:
  /// **'DUE ON EXIT'**
  String get dueOnExit;

  /// No description provided for @confirmPaymentExit.
  ///
  /// In en, this message translates to:
  /// **'Confirm Payment & Exit'**
  String get confirmPaymentExit;

  /// No description provided for @closeSessionLiberateSpot.
  ///
  /// In en, this message translates to:
  /// **'CLOSE SESSION & LIBERATE SPOT'**
  String get closeSessionLiberateSpot;

  /// No description provided for @lostTicketEscalate.
  ///
  /// In en, this message translates to:
  /// **'Lost Ticket / Escalate Fee Dispute to Manager'**
  String get lostTicketEscalate;

  /// No description provided for @disputeEscalated.
  ///
  /// In en, this message translates to:
  /// **'Dispute escalated to Parking Lot Manager for override.'**
  String get disputeEscalated;

  /// No description provided for @exitReceiptGenerated.
  ///
  /// In en, this message translates to:
  /// **'EXIT RECEIPT GENERATED'**
  String get exitReceiptGenerated;

  /// No description provided for @spaceLiberatedSessionClosed.
  ///
  /// In en, this message translates to:
  /// **'Space Liberated & Session Closed'**
  String get spaceLiberatedSessionClosed;

  /// No description provided for @vehiclePlate.
  ///
  /// In en, this message translates to:
  /// **'Vehicle Plate:'**
  String get vehiclePlate;

  /// No description provided for @durationParked.
  ///
  /// In en, this message translates to:
  /// **'Duration Parked:'**
  String get durationParked;

  /// No description provided for @hoursParked.
  ///
  /// In en, this message translates to:
  /// **'{hours} hour(s)'**
  String hoursParked(int hours);

  /// No description provided for @totalAmountPaid.
  ///
  /// In en, this message translates to:
  /// **'Total Amount Paid:'**
  String get totalAmountPaid;

  /// No description provided for @paymentMethod.
  ///
  /// In en, this message translates to:
  /// **'Payment Method:'**
  String get paymentMethod;

  /// No description provided for @closeReceipt.
  ///
  /// In en, this message translates to:
  /// **'CLOSE RECEIPT'**
  String get closeReceipt;

  /// No description provided for @cash.
  ///
  /// In en, this message translates to:
  /// **'Cash'**
  String get cash;

  /// No description provided for @mobileMoney.
  ///
  /// In en, this message translates to:
  /// **'Mobile Money'**
  String get mobileMoney;

  /// No description provided for @posCard.
  ///
  /// In en, this message translates to:
  /// **'POS Card'**
  String get posCard;

  /// No description provided for @paymentRecordingCashTally.
  ///
  /// In en, this message translates to:
  /// **'Payment Recording & Cash Tally'**
  String get paymentRecordingCashTally;

  /// No description provided for @runningCashDrawerTally.
  ///
  /// In en, this message translates to:
  /// **'RUNNING CASH DRAWER TALLY'**
  String get runningCashDrawerTally;

  /// No description provided for @shiftCashPlus.
  ///
  /// In en, this message translates to:
  /// **'Shift Cash: +\${amount}'**
  String shiftCashPlus(String amount);

  /// No description provided for @shiftPaymentLogs.
  ///
  /// In en, this message translates to:
  /// **'Shift Payment Logs'**
  String get shiftPaymentLogs;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'RETRY'**
  String get retry;

  /// No description provided for @paid.
  ///
  /// In en, this message translates to:
  /// **'PAID'**
  String get paid;

  /// No description provided for @paymentRetriedSuccess.
  ///
  /// In en, this message translates to:
  /// **'Payment retried successfully! Status updated to PAID.'**
  String get paymentRetriedSuccess;

  /// No description provided for @phase2BluetoothHardware.
  ///
  /// In en, this message translates to:
  /// **'Phase 2: Bluetooth Wireless POS Hardware auto-reconciliation enabled.'**
  String get phase2BluetoothHardware;

  /// No description provided for @personalShiftReports.
  ///
  /// In en, this message translates to:
  /// **'Personal Shift Reports'**
  String get personalShiftReports;

  /// No description provided for @shiftPerformanceCloseout.
  ///
  /// In en, this message translates to:
  /// **'SHIFT PERFORMANCE CLOSEOUT'**
  String get shiftPerformanceCloseout;

  /// No description provided for @onDuty.
  ///
  /// In en, this message translates to:
  /// **'ON DUTY'**
  String get onDuty;

  /// No description provided for @vehiclesIn.
  ///
  /// In en, this message translates to:
  /// **'Vehicles In'**
  String get vehiclesIn;

  /// No description provided for @vehiclesOut.
  ///
  /// In en, this message translates to:
  /// **'Vehicles Out'**
  String get vehiclesOut;

  /// No description provided for @walkIns.
  ///
  /// In en, this message translates to:
  /// **'Walk-Ins'**
  String get walkIns;

  /// No description provided for @financialShiftReconciliation.
  ///
  /// In en, this message translates to:
  /// **'Financial Shift Reconciliation'**
  String get financialShiftReconciliation;

  /// No description provided for @openingCashFloatRow.
  ///
  /// In en, this message translates to:
  /// **'Opening Cash Float:'**
  String get openingCashFloatRow;

  /// No description provided for @physicalCashCollectedRow.
  ///
  /// In en, this message translates to:
  /// **'Physical Cash Collected:'**
  String get physicalCashCollectedRow;

  /// No description provided for @digitalAppPaymentsRow.
  ///
  /// In en, this message translates to:
  /// **'Digital App Payments:'**
  String get digitalAppPaymentsRow;

  /// No description provided for @expectedDrawerTotalRow.
  ///
  /// In en, this message translates to:
  /// **'Expected Drawer Total:'**
  String get expectedDrawerTotalRow;

  /// No description provided for @exportPrintShiftSummary.
  ///
  /// In en, this message translates to:
  /// **'EXPORT / PRINT SHIFT SUMMARY'**
  String get exportPrintShiftSummary;

  /// No description provided for @shiftSummaryPrinted.
  ///
  /// In en, this message translates to:
  /// **'Shift summary PDF generated and sent to printer.'**
  String get shiftSummaryPrinted;

  /// No description provided for @shiftSpeedOpsLog.
  ///
  /// In en, this message translates to:
  /// **'Shift Speed & Operations Log'**
  String get shiftSpeedOpsLog;

  /// No description provided for @averageProcessingTime.
  ///
  /// In en, this message translates to:
  /// **'Average processing time: 42s per vehicle (18% faster than team benchmark)'**
  String get averageProcessingTime;

  /// No description provided for @incidentExceptionReporting.
  ///
  /// In en, this message translates to:
  /// **'Incident & Exception Reporting'**
  String get incidentExceptionReporting;

  /// No description provided for @incidentCategory.
  ///
  /// In en, this message translates to:
  /// **'Incident Category'**
  String get incidentCategory;

  /// No description provided for @severityLevel.
  ///
  /// In en, this message translates to:
  /// **'Severity Level'**
  String get severityLevel;

  /// No description provided for @low.
  ///
  /// In en, this message translates to:
  /// **'Low'**
  String get low;

  /// No description provided for @medium.
  ///
  /// In en, this message translates to:
  /// **'Medium'**
  String get medium;

  /// No description provided for @critical.
  ///
  /// In en, this message translates to:
  /// **'Critical'**
  String get critical;

  /// No description provided for @operationalNotesDetails.
  ///
  /// In en, this message translates to:
  /// **'Operational Notes / Details'**
  String get operationalNotesDetails;

  /// No description provided for @provideConciseDetails.
  ///
  /// In en, this message translates to:
  /// **'Provide concise details about the issue...'**
  String get provideConciseDetails;

  /// No description provided for @photoEvidence.
  ///
  /// In en, this message translates to:
  /// **'Photo Evidence (1)'**
  String get photoEvidence;

  /// No description provided for @attachPhoto.
  ///
  /// In en, this message translates to:
  /// **'Attach Photo'**
  String get attachPhoto;

  /// No description provided for @escalateDirectlyToManager.
  ///
  /// In en, this message translates to:
  /// **'Escalate Directly to Manager'**
  String get escalateDirectlyToManager;

  /// No description provided for @sendsUrgentPushAlert.
  ///
  /// In en, this message translates to:
  /// **'Sends urgent push alert to lot supervisor'**
  String get sendsUrgentPushAlert;

  /// No description provided for @submitIncidentReport.
  ///
  /// In en, this message translates to:
  /// **'SUBMIT INCIDENT REPORT'**
  String get submitIncidentReport;

  /// No description provided for @loggedIncidentTracker.
  ///
  /// In en, this message translates to:
  /// **'Logged Incident Tracker'**
  String get loggedIncidentTracker;

  /// No description provided for @loggedTime.
  ///
  /// In en, this message translates to:
  /// **'Logged: {time}'**
  String loggedTime(String time);

  /// No description provided for @escalatedToManager.
  ///
  /// In en, this message translates to:
  /// **'ESCALATED TO MANAGER'**
  String get escalatedToManager;

  /// No description provided for @pleaseDescribeIncident.
  ///
  /// In en, this message translates to:
  /// **'Please describe the incident.'**
  String get pleaseDescribeIncident;

  /// No description provided for @incidentLoggedEscalated.
  ///
  /// In en, this message translates to:
  /// **'Incident logged and escalated to Lot Manager.'**
  String get incidentLoggedEscalated;

  /// No description provided for @vehicleDamage.
  ///
  /// In en, this message translates to:
  /// **'Vehicle Damage'**
  String get vehicleDamage;

  /// No description provided for @reservedSpaceUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Reserved Space Unavailable'**
  String get reservedSpaceUnavailable;

  /// No description provided for @customerDispute.
  ///
  /// In en, this message translates to:
  /// **'Customer Dispute'**
  String get customerDispute;

  /// No description provided for @suspiciousActivity.
  ///
  /// In en, this message translates to:
  /// **'Suspicious Activity'**
  String get suspiciousActivity;

  /// No description provided for @barrierHardwareFailure.
  ///
  /// In en, this message translates to:
  /// **'Barrier Hardware Failure'**
  String get barrierHardwareFailure;

  /// No description provided for @notificationsGateAlerts.
  ///
  /// In en, this message translates to:
  /// **'Notifications & Gate Alerts'**
  String get notificationsGateAlerts;

  /// No description provided for @accountSecurity.
  ///
  /// In en, this message translates to:
  /// **'Account & Security'**
  String get accountSecurity;

  /// No description provided for @activeSessions.
  ///
  /// In en, this message translates to:
  /// **'Active Sessions'**
  String get activeSessions;

  /// No description provided for @thisDevice.
  ///
  /// In en, this message translates to:
  /// **'This device'**
  String get thisDevice;

  /// No description provided for @lastLogin.
  ///
  /// In en, this message translates to:
  /// **'Last login'**
  String get lastLogin;

  /// No description provided for @signOutDevice.
  ///
  /// In en, this message translates to:
  /// **'Sign out this device'**
  String get signOutDevice;

  /// No description provided for @noActiveSessions.
  ///
  /// In en, this message translates to:
  /// **'No active sessions.'**
  String get noActiveSessions;

  /// No description provided for @failedToLoadSessions.
  ///
  /// In en, this message translates to:
  /// **'Failed to load sessions'**
  String get failedToLoadSessions;

  /// No description provided for @selectFacilityTitle.
  ///
  /// In en, this message translates to:
  /// **'Select Facility'**
  String get selectFacilityTitle;

  /// No description provided for @noFacilitiesAssigned.
  ///
  /// In en, this message translates to:
  /// **'No facilities found for your company.'**
  String get noFacilitiesAssigned;

  /// No description provided for @changeFacility.
  ///
  /// In en, this message translates to:
  /// **'Change Facility'**
  String get changeFacility;

  /// No description provided for @somethingWentWrong.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong. Please try again.'**
  String get somethingWentWrong;

  /// No description provided for @noReservationForPlate.
  ///
  /// In en, this message translates to:
  /// **'No confirmed reservation found for this plate - register as a walk-in instead.'**
  String get noReservationForPlate;

  /// No description provided for @registerAsWalkIn.
  ///
  /// In en, this message translates to:
  /// **'Register as Walk-In'**
  String get registerAsWalkIn;

  /// No description provided for @codeOrPhoneHint.
  ///
  /// In en, this message translates to:
  /// **'Enter a booking code or the driver\'s phone number.'**
  String get codeOrPhoneHint;

  /// No description provided for @pricingNotConfigured.
  ///
  /// In en, this message translates to:
  /// **'Pricing not set'**
  String get pricingNotConfigured;

  /// No description provided for @finalChargeAtCheckout.
  ///
  /// In en, this message translates to:
  /// **'Final charge is calculated at checkout based on actual duration.'**
  String get finalChargeAtCheckout;

  /// No description provided for @paymentOnlyChargedIfOwed.
  ///
  /// In en, this message translates to:
  /// **'Payment method is only charged if there\'s an amount owed.'**
  String get paymentOnlyChargedIfOwed;

  /// No description provided for @noIncidentsYet.
  ///
  /// In en, this message translates to:
  /// **'No incidents reported yet.'**
  String get noIncidentsYet;

  /// No description provided for @cashTransactionCountRow.
  ///
  /// In en, this message translates to:
  /// **'Cash Transactions'**
  String get cashTransactionCountRow;

  /// No description provided for @markAllRead.
  ///
  /// In en, this message translates to:
  /// **'Mark all read'**
  String get markAllRead;

  /// No description provided for @noAlerts.
  ///
  /// In en, this message translates to:
  /// **'No alerts right now.'**
  String get noAlerts;

  /// No description provided for @realTimeOccupancy.
  ///
  /// In en, this message translates to:
  /// **'Real-Time Facility Occupancy'**
  String get realTimeOccupancy;

  /// No description provided for @highOccupancyAlert.
  ///
  /// In en, this message translates to:
  /// **'HIGH OCCUPANCY ALERT'**
  String get highOccupancyAlert;

  /// No description provided for @facilityFullPercent.
  ///
  /// In en, this message translates to:
  /// **'Facility is {percent}% full ({available} spots remaining)'**
  String facilityFullPercent(int percent, int available);

  /// No description provided for @overallAvailable.
  ///
  /// In en, this message translates to:
  /// **'Overall Available'**
  String get overallAvailable;

  /// No description provided for @markFacilityFull.
  ///
  /// In en, this message translates to:
  /// **'Mark Facility Full'**
  String get markFacilityFull;

  /// No description provided for @reopenFacility.
  ///
  /// In en, this message translates to:
  /// **'Reopen Facility'**
  String get reopenFacility;

  /// No description provided for @facilityWideNotPerSpace.
  ///
  /// In en, this message translates to:
  /// **'This changes the whole facility\'s status - there is no per-space blocking in this system.'**
  String get facilityWideNotPerSpace;

  /// No description provided for @cashCollectedToday.
  ///
  /// In en, this message translates to:
  /// **'CASH COLLECTED TODAY'**
  String get cashCollectedToday;

  /// No description provided for @noPaymentsToday.
  ///
  /// In en, this message translates to:
  /// **'No payments recorded today.'**
  String get noPaymentsToday;

  /// No description provided for @recordCashPayment.
  ///
  /// In en, this message translates to:
  /// **'Record Cash Payment'**
  String get recordCashPayment;

  /// No description provided for @selectSessionAndAmount.
  ///
  /// In en, this message translates to:
  /// **'Select a vehicle and enter a valid amount.'**
  String get selectSessionAndAmount;

  /// No description provided for @selectVehicle.
  ///
  /// In en, this message translates to:
  /// **'Select vehicle'**
  String get selectVehicle;

  /// No description provided for @amountEtb.
  ///
  /// In en, this message translates to:
  /// **'Amount (ETB)'**
  String get amountEtb;

  /// No description provided for @confirmPayment.
  ///
  /// In en, this message translates to:
  /// **'Confirm Payment'**
  String get confirmPayment;

  /// No description provided for @offlineSyncTitle.
  ///
  /// In en, this message translates to:
  /// **'Offline Sync'**
  String get offlineSyncTitle;

  /// No description provided for @offlineSyncSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Queue and sync offline transactions'**
  String get offlineSyncSubtitle;

  /// No description provided for @simulateOfflineMode.
  ///
  /// In en, this message translates to:
  /// **'Simulate Offline Mode'**
  String get simulateOfflineMode;

  /// No description provided for @simulateOfflineModeSubtitle.
  ///
  /// In en, this message translates to:
  /// **'For testing the offline queue and sync'**
  String get simulateOfflineModeSubtitle;

  /// No description provided for @offlineCacheTitle.
  ///
  /// In en, this message translates to:
  /// **'Offline Verification Cache'**
  String get offlineCacheTitle;

  /// No description provided for @cachedBookingsCount.
  ///
  /// In en, this message translates to:
  /// **'{count} confirmed bookings cached for offline lookup'**
  String cachedBookingsCount(int count);

  /// No description provided for @notFetchedYet.
  ///
  /// In en, this message translates to:
  /// **'Not fetched yet'**
  String get notFetchedYet;

  /// No description provided for @refresh.
  ///
  /// In en, this message translates to:
  /// **'Refresh'**
  String get refresh;

  /// No description provided for @queueTestAction.
  ///
  /// In en, this message translates to:
  /// **'Queue a Walk-In Action'**
  String get queueTestAction;

  /// No description provided for @queue.
  ///
  /// In en, this message translates to:
  /// **'Queue'**
  String get queue;

  /// No description provided for @pendingQueue.
  ///
  /// In en, this message translates to:
  /// **'Pending Queue ({count})'**
  String pendingQueue(int count);

  /// No description provided for @queueEmpty.
  ///
  /// In en, this message translates to:
  /// **'Nothing queued.'**
  String get queueEmpty;

  /// No description provided for @syncNow.
  ///
  /// In en, this message translates to:
  /// **'Sync Now'**
  String get syncNow;

  /// No description provided for @lastSyncResults.
  ///
  /// In en, this message translates to:
  /// **'Last Sync Results'**
  String get lastSyncResults;

  /// No description provided for @queuedWalkInLabel.
  ///
  /// In en, this message translates to:
  /// **'Walk-in: {plate}'**
  String queuedWalkInLabel(String plate);
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['am', 'en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'am':
      return AppLocalizationsAm();
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
      'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
      'an issue with the localizations generation tool. Please file an issue '
      'on GitHub with a reproducible sample app and the gen-l10n configuration '
      'that was used.');
}
