// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'ParkSpot Attendant';

  @override
  String get verifyQr => 'Verify QR';

  @override
  String get entry => 'Entry';

  @override
  String get exit => 'Exit';

  @override
  String get walkIn => 'Walk-In';

  @override
  String get tools => 'Tools';

  @override
  String get attendantTools => 'Attendant Tools';

  @override
  String get shiftAndOperations => 'SHIFT & OPERATIONS';

  @override
  String get shiftPortal => 'Shift Portal';

  @override
  String get shiftPortalSubtitle =>
      'Select facility and view today\'s shift stats';

  @override
  String get realTimeCapacity => 'Real-Time Capacity';

  @override
  String get realTimeCapacitySubtitle => 'Reserved vs Walk-in availability';

  @override
  String get reportsAndLogs => 'REPORTS & LOGS';

  @override
  String get paymentLogger => 'Payment Logger';

  @override
  String get paymentLoggerSubtitle => 'Cash drawer tally & POS logs';

  @override
  String get incidentReporting => 'Incident Reporting';

  @override
  String get incidentReportingSubtitle => 'Space unavailable or damage notes';

  @override
  String get gateAlerts => 'Gate Alerts';

  @override
  String get gateAlertsSubtitle => 'Manager broadcasts & reminders';

  @override
  String get shiftReports => 'Shift Reports';

  @override
  String get shiftReportsSubtitle => 'Vehicles processed & cash tally';

  @override
  String get settings => 'SETTINGS';

  @override
  String get profileAndSettings => 'Profile & Settings';

  @override
  String get profileAndSettingsSubtitle =>
      'Bluetooth printer setup and preferences';

  @override
  String get profileTitle => 'Attendant Profile & Settings';

  @override
  String employeeId(String id) {
    return 'Employee ID: $id';
  }

  @override
  String get activeOnShift => 'ACTIVE ON SHIFT';

  @override
  String get offDuty => 'OFF DUTY';

  @override
  String get performanceBenchmarks => 'Performance Benchmarks';

  @override
  String get scanAccuracy => 'Scan Accuracy';

  @override
  String get shiftsWorked => 'Shifts Worked';

  @override
  String get safetyEscs => 'Safety Escs';

  @override
  String get gateOperationalSettings => 'Gate Operational Settings';

  @override
  String get appLanguage => 'App Language';

  @override
  String get appLanguageSubtitle => 'Change application display language';

  @override
  String get darkThemeMode => 'Dark Theme Mode';

  @override
  String get darkThemeModeSubtitle =>
      'Toggle between dark cockpit theme and light outdoor UI';

  @override
  String get highContrastMode => 'High Contrast Sunlight Mode';

  @override
  String get highContrastModeSubtitle =>
      'Enhance screen contrast for bright outdoor usage';

  @override
  String get hapticFeedback => 'Haptic Vibration Feedback';

  @override
  String get hapticFeedbackSubtitle =>
      'Vibrate on successful QR scan and vehicle check-in';

  @override
  String get audioScanBeep => 'Audio Scan Beep';

  @override
  String get audioScanBeepSubtitle =>
      'Play confirmation tone on ticket validation';

  @override
  String get hardwarePrinter => 'Hardware & POS Printer';

  @override
  String get activeMobilePrinter => 'Active Mobile Printer';

  @override
  String get supervisorSupport => 'Supervisor & Support Actions';

  @override
  String get callManager => 'CALL LOT MANAGER DIRECTLY (+1 800 555-PARK)';

  @override
  String get logout => 'LOGOUT OF GATE APP';

  @override
  String get appVersion => 'ParkSpot Attendant v1.0.0+1 • Build 2026.07';

  @override
  String get enterEmailPassword => 'Please enter your email and password';

  @override
  String get attendantGatePortal => 'ATTENDANT GATE PORTAL';

  @override
  String get signInSubtitle => 'Sign in with your gate attendant account';

  @override
  String get email => 'Email';

  @override
  String get password => 'Password';

  @override
  String get signIn => 'SIGN IN';

  @override
  String get contactManagerForAccess =>
      'Attendant accounts are created by your parking manager. Contact them if you need access.';

  @override
  String get invalidPin => 'Invalid PIN. Please try again.';

  @override
  String get startShiftClockIn => 'Start Shift (Clock In)';

  @override
  String get enterStartingFloat =>
      'Enter starting physical cash float in drawer:';

  @override
  String get confirmClockIn => 'CONFIRM CLOCK IN';

  @override
  String get startYourShift => 'START YOUR SHIFT';

  @override
  String get enterGatePin => 'Enter the gate PIN for this terminal to continue';

  @override
  String get autoDetectedFacility => 'Auto-Detected Facility:';

  @override
  String get enter4DigitPin => 'Enter 4-Digit Employee PIN:';

  @override
  String get attendantShiftPortal => 'Attendant Shift Portal';

  @override
  String get onDutyGateStaff => 'On-Duty Gate Staff';

  @override
  String get clockedIn => 'CLOCKED IN';

  @override
  String shiftStarted(String time) {
    return 'Shift Started: $time';
  }

  @override
  String openingFloat(String amount) {
    return 'Opening Float: \$$amount';
  }

  @override
  String get clockInAndStartShift => 'CLOCK IN & START SHIFT';

  @override
  String get endShiftAndClockOut => 'END SHIFT & CLOCK OUT';

  @override
  String get shiftHighlights => 'Shift Highlights';

  @override
  String get vehiclesProcessed => 'Vehicles Processed';

  @override
  String get shiftCashTally => 'Shift Cash Tally';

  @override
  String get walkInsChecked => 'Walk-Ins Checked';

  @override
  String get incidentsLogged => 'Incidents Logged';

  @override
  String get phase2AdvancedShiftTools => 'Phase 2 Advanced Shift Tools';

  @override
  String get phase2FeaturesList =>
      '• Biometric Face ID Shift Check-in\n• Handover Notes to Next Attendant\n• Supervisor Remote Approval';

  @override
  String get endShiftCloseout => 'End Shift Closeout';

  @override
  String shiftCashCollected(String amount) {
    return 'Shift Cash Collected: \$$amount';
  }

  @override
  String get enterClosingPhysicalCash =>
      'Enter Total Closing Physical Cash in Drawer:';

  @override
  String get confirmClockOut => 'CONFIRM CLOCK OUT';

  @override
  String get shiftEndedSuccessfully =>
      'Shift ended successfully. Summary generated.';

  @override
  String get enterLicensePlate => 'Please enter a vehicle license plate.';

  @override
  String get digitalEntryTicket => 'DIGITAL ENTRY TICKET';

  @override
  String get garageEntrance => 'Grand Central Garage - Entrance Gate 1';

  @override
  String ticketNumber(String bookingCode) {
    return 'TICKET #$bookingCode';
  }

  @override
  String get plateNumberLabel => 'Plate Number:';

  @override
  String get assignedSpotLabel => 'Assigned Spot:';

  @override
  String get entryTimeLabel => 'Entry Time:';

  @override
  String get printTicket => 'PRINT TICKET';

  @override
  String get ticketSentToPrinter => 'Ticket sent to Bluetooth POS printer!';

  @override
  String get done => 'DONE';

  @override
  String get logVehicleEntry => 'Log Vehicle Entry';

  @override
  String get walkInCapacity => 'Walk-in Capacity';

  @override
  String spotsAvailable(int count) {
    return '$count Spots Available';
  }

  @override
  String get reservedInventory => 'Reserved Inventory';

  @override
  String spotsHeld(int count) {
    return '$count Spots Held';
  }

  @override
  String get vehicleLicensePlateNumber => 'Vehicle License Plate Number';

  @override
  String get plateHint => 'e.g. KBC-9081';

  @override
  String get selectVehicleCategory => 'Select Vehicle Category';

  @override
  String get inventoryAllocation => 'Inventory Allocation';

  @override
  String get walkInInventory => 'Walk-In Inventory';

  @override
  String get reservedPool => 'Reserved Pool';

  @override
  String get vehicleDamageNotes => 'Existing Vehicle Damage / Notes (Optional)';

  @override
  String get damageHint => 'e.g. Dent on rear fender, cracked windshield';

  @override
  String get photoAttached => 'Photo Attached (1 file)';

  @override
  String get takeOptionalPhoto => 'Take Optional Vehicle Photo';

  @override
  String get confirmEntryAndPrint => 'CONFIRM ENTRY & PRINT TICKET';

  @override
  String get verifyReservation => 'Verify Reservation';

  @override
  String get pointCameraAtDriver => 'Point Camera at Driver QR Code';

  @override
  String get scanValidQr => 'Scan Valid QR';

  @override
  String get scanExpired => 'Scan Expired';

  @override
  String get wrongLot => 'Wrong Lot';

  @override
  String get manualLookup => 'Manual Lookup (Booking Code / Plate / Phone)';

  @override
  String get lookupHint => 'e.g. PS-8921 or KBC-492A';

  @override
  String get verify => 'VERIFY';

  @override
  String get quickTest => 'Quick Test: ';

  @override
  String get validStatus => ' (Valid)';

  @override
  String get expiredStatus => ' (Expired)';

  @override
  String get wrongLotStatus => ' (Wrong Lot)';

  @override
  String get anprCameraPhase2 =>
      'Phase 2: ANPR Camera Automatic Plate Match & Facial ID Verification enabled in hardware mode.';

  @override
  String get matchVerified => 'MATCH VERIFIED — PERMIT ENTRY';

  @override
  String get reservationExpired => 'RESERVATION EXPIRED';

  @override
  String get facilityVehicleMismatch => 'FACILITY / VEHICLE MISMATCH';

  @override
  String get noBookingFound => 'NO BOOKING FOUND';

  @override
  String codeLabel(String code) {
    return 'Code: $code';
  }

  @override
  String paidLabel(String amount) {
    return 'Paid: \$$amount';
  }

  @override
  String driverLabel(String name, String phone) {
    return 'Driver: $name ($phone)';
  }

  @override
  String assignedLabel(String facilityName) {
    return 'Assigned: $facilityName';
  }

  @override
  String get confirmEntryOpenSession => 'CONFIRM ENTRY & OPEN SESSION';

  @override
  String sessionOpenedMessage(String plate) {
    return 'Session opened for $plate. Barrier trigger signal sent!';
  }

  @override
  String get convertToWalkInRate => 'CONVERT TO WALK-IN RATE';

  @override
  String get redirectingWalkIn => 'Redirecting to Walk-in registration...';

  @override
  String get walkInDemandQuoting => 'Walk-In Demand & Quoting';

  @override
  String get walkInCapacityStatus => 'Walk-in Capacity Status';

  @override
  String availableWalkInSpots(int count) {
    return '$count Available Walk-in Spots';
  }

  @override
  String strictlySeparatedFromReserved(int count) {
    return 'Strictly separated from $count reserved spots';
  }

  @override
  String get onTheSpotQuoting => 'On-the-Spot Quoting & Registration';

  @override
  String get enterVehicleLicensePlateHint => 'Enter Vehicle License Plate';

  @override
  String get estimatedStayDuration => 'Estimated Stay Duration (Hours):';

  @override
  String hrs(int h) {
    return '$h hrs';
  }

  @override
  String get calculatedWalkInQuote => 'Calculated Walk-In Quote:';

  @override
  String get collectPaymentIssueTicket => 'COLLECT PAYMENT & ISSUE TICKET';

  @override
  String get pleaseEnterPlateNumber => 'Please enter plate number.';

  @override
  String get convertWalkInToAppUser => 'CONVERT WALK-IN TO APP USER';

  @override
  String get offerCustomerDiscount =>
      'Offer customer 15% discount on next parking reservation!';

  @override
  String get driverMobilePhone => 'Driver Mobile Phone (+1 ...)';

  @override
  String get sendAppDownloadLink => 'SEND APP DOWNLOAD LINK & VOUCHER';

  @override
  String get smsInvitationSent => 'SMS Invitation & 15% Discount Voucher sent!';

  @override
  String get skipConversion => 'SKIP CONVERSION';

  @override
  String get vehicleExitCheckout => 'Vehicle Exit & Checkout';

  @override
  String get searchActiveSessionHint =>
      'Search active session by plate or code...';

  @override
  String get activeParkedSessions => 'Active Parked Sessions';

  @override
  String get noActiveSessionsMatch => 'No active parked sessions match search.';

  @override
  String spotAndType(String spot, String type) {
    return 'Spot: $spot | $type';
  }

  @override
  String parkedMins(int mins) {
    return 'Parked: $mins mins';
  }

  @override
  String get paidInApp => 'PAID IN APP';

  @override
  String get dueOnExit => 'DUE ON EXIT';

  @override
  String get confirmPaymentExit => 'Confirm Payment & Exit';

  @override
  String get closeSessionLiberateSpot => 'CLOSE SESSION & LIBERATE SPOT';

  @override
  String get lostTicketEscalate =>
      'Lost Ticket / Escalate Fee Dispute to Manager';

  @override
  String get disputeEscalated =>
      'Dispute escalated to Parking Lot Manager for override.';

  @override
  String get exitReceiptGenerated => 'EXIT RECEIPT GENERATED';

  @override
  String get spaceLiberatedSessionClosed => 'Space Liberated & Session Closed';

  @override
  String get vehiclePlate => 'Vehicle Plate:';

  @override
  String get durationParked => 'Duration Parked:';

  @override
  String hoursParked(int hours) {
    return '$hours hour(s)';
  }

  @override
  String get totalAmountPaid => 'Total Amount Paid:';

  @override
  String get paymentMethod => 'Payment Method:';

  @override
  String get closeReceipt => 'CLOSE RECEIPT';

  @override
  String get cash => 'Cash';

  @override
  String get mobileMoney => 'Mobile Money';

  @override
  String get posCard => 'POS Card';

  @override
  String get paymentRecordingCashTally => 'Payment Recording & Cash Tally';

  @override
  String get runningCashDrawerTally => 'RUNNING CASH DRAWER TALLY';

  @override
  String shiftCashPlus(String amount) {
    return 'Shift Cash: +\$$amount';
  }

  @override
  String get shiftPaymentLogs => 'Shift Payment Logs';

  @override
  String get retry => 'RETRY';

  @override
  String get paid => 'PAID';

  @override
  String get paymentRetriedSuccess =>
      'Payment retried successfully! Status updated to PAID.';

  @override
  String get phase2BluetoothHardware =>
      'Phase 2: Bluetooth Wireless POS Hardware auto-reconciliation enabled.';

  @override
  String get personalShiftReports => 'Personal Shift Reports';

  @override
  String get shiftPerformanceCloseout => 'SHIFT PERFORMANCE CLOSEOUT';

  @override
  String get onDuty => 'ON DUTY';

  @override
  String get vehiclesIn => 'Vehicles In';

  @override
  String get vehiclesOut => 'Vehicles Out';

  @override
  String get walkIns => 'Walk-Ins';

  @override
  String get financialShiftReconciliation => 'Financial Shift Reconciliation';

  @override
  String get openingCashFloatRow => 'Opening Cash Float:';

  @override
  String get physicalCashCollectedRow => 'Physical Cash Collected:';

  @override
  String get digitalAppPaymentsRow => 'Digital App Payments:';

  @override
  String get expectedDrawerTotalRow => 'Expected Drawer Total:';

  @override
  String get exportPrintShiftSummary => 'EXPORT / PRINT SHIFT SUMMARY';

  @override
  String get shiftSummaryPrinted =>
      'Shift summary PDF generated and sent to printer.';

  @override
  String get shiftSpeedOpsLog => 'Shift Speed & Operations Log';

  @override
  String get averageProcessingTime =>
      'Average processing time: 42s per vehicle (18% faster than team benchmark)';

  @override
  String get incidentExceptionReporting => 'Incident & Exception Reporting';

  @override
  String get incidentCategory => 'Incident Category';

  @override
  String get severityLevel => 'Severity Level';

  @override
  String get low => 'Low';

  @override
  String get medium => 'Medium';

  @override
  String get critical => 'Critical';

  @override
  String get operationalNotesDetails => 'Operational Notes / Details';

  @override
  String get provideConciseDetails =>
      'Provide concise details about the issue...';

  @override
  String get photoEvidence => 'Photo Evidence (1)';

  @override
  String get attachPhoto => 'Attach Photo';

  @override
  String get escalateDirectlyToManager => 'Escalate Directly to Manager';

  @override
  String get sendsUrgentPushAlert =>
      'Sends urgent push alert to lot supervisor';

  @override
  String get submitIncidentReport => 'SUBMIT INCIDENT REPORT';

  @override
  String get loggedIncidentTracker => 'Logged Incident Tracker';

  @override
  String loggedTime(String time) {
    return 'Logged: $time';
  }

  @override
  String get escalatedToManager => 'ESCALATED TO MANAGER';

  @override
  String get pleaseDescribeIncident => 'Please describe the incident.';

  @override
  String get incidentLoggedEscalated =>
      'Incident logged and escalated to Lot Manager.';

  @override
  String get vehicleDamage => 'Vehicle Damage';

  @override
  String get reservedSpaceUnavailable => 'Reserved Space Unavailable';

  @override
  String get customerDispute => 'Customer Dispute';

  @override
  String get suspiciousActivity => 'Suspicious Activity';

  @override
  String get barrierHardwareFailure => 'Barrier Hardware Failure';

  @override
  String get notificationsGateAlerts => 'Notifications & Gate Alerts';

  @override
  String get accountSecurity => 'Account & Security';

  @override
  String get activeSessions => 'Active Sessions';

  @override
  String get thisDevice => 'This device';

  @override
  String get lastLogin => 'Last login';

  @override
  String get signOutDevice => 'Sign out this device';

  @override
  String get noActiveSessions => 'No active sessions.';

  @override
  String get failedToLoadSessions => 'Failed to load sessions';

  @override
  String get selectFacilityTitle => 'Select Facility';

  @override
  String get noFacilitiesAssigned => 'No facilities found for your company.';

  @override
  String get changeFacility => 'Change Facility';

  @override
  String get somethingWentWrong => 'Something went wrong. Please try again.';

  @override
  String get noReservationForPlate =>
      'No confirmed reservation found for this plate - register as a walk-in instead.';

  @override
  String get registerAsWalkIn => 'Register as Walk-In';

  @override
  String get codeOrPhoneHint =>
      'Enter a booking code or the driver\'s phone number.';

  @override
  String get pricingNotConfigured => 'Pricing not set';

  @override
  String get finalChargeAtCheckout =>
      'Final charge is calculated at checkout based on actual duration.';

  @override
  String get paymentOnlyChargedIfOwed =>
      'Payment method is only charged if there\'s an amount owed.';

  @override
  String get noIncidentsYet => 'No incidents reported yet.';

  @override
  String get cashTransactionCountRow => 'Cash Transactions';

  @override
  String get markAllRead => 'Mark all read';

  @override
  String get noAlerts => 'No alerts right now.';

  @override
  String get realTimeOccupancy => 'Real-Time Facility Occupancy';

  @override
  String get highOccupancyAlert => 'HIGH OCCUPANCY ALERT';

  @override
  String facilityFullPercent(int percent, int available) {
    return 'Facility is $percent% full ($available spots remaining)';
  }

  @override
  String get overallAvailable => 'Overall Available';

  @override
  String get markFacilityFull => 'Mark Facility Full';

  @override
  String get reopenFacility => 'Reopen Facility';

  @override
  String get facilityWideNotPerSpace =>
      'This changes the whole facility\'s status - there is no per-space blocking in this system.';

  @override
  String get cashCollectedToday => 'CASH COLLECTED TODAY';

  @override
  String get noPaymentsToday => 'No payments recorded today.';

  @override
  String get recordCashPayment => 'Record Cash Payment';

  @override
  String get selectSessionAndAmount =>
      'Select a vehicle and enter a valid amount.';

  @override
  String get selectVehicle => 'Select vehicle';

  @override
  String get amountEtb => 'Amount (ETB)';

  @override
  String get confirmPayment => 'Confirm Payment';

  @override
  String get offlineSyncTitle => 'Offline Sync';

  @override
  String get offlineSyncSubtitle => 'Queue and sync offline transactions';

  @override
  String get simulateOfflineMode => 'Simulate Offline Mode';

  @override
  String get simulateOfflineModeSubtitle =>
      'For testing the offline queue and sync';

  @override
  String get offlineCacheTitle => 'Offline Verification Cache';

  @override
  String cachedBookingsCount(int count) {
    return '$count confirmed bookings cached for offline lookup';
  }

  @override
  String get notFetchedYet => 'Not fetched yet';

  @override
  String get refresh => 'Refresh';

  @override
  String get queueTestAction => 'Queue a Walk-In Action';

  @override
  String get queue => 'Queue';

  @override
  String pendingQueue(int count) {
    return 'Pending Queue ($count)';
  }

  @override
  String get queueEmpty => 'Nothing queued.';

  @override
  String get syncNow => 'Sync Now';

  @override
  String get lastSyncResults => 'Last Sync Results';

  @override
  String queuedWalkInLabel(String plate) {
    return 'Walk-in: $plate';
  }
}
