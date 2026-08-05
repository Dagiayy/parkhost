// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Amharic (`am`).
class AppLocalizationsAm extends AppLocalizations {
  AppLocalizationsAm([String locale = 'am']) : super(locale);

  @override
  String get appTitle => 'ParkSpot አገልጋይ';

  @override
  String get verifyQr => 'QR አረጋግጥ';

  @override
  String get entry => 'መግቢያ';

  @override
  String get exit => 'መውጫ';

  @override
  String get walkIn => 'ያለ ቦታ ማስያዝ';

  @override
  String get tools => 'መሳሪያዎች';

  @override
  String get attendantTools => 'የአገልጋይ መሳሪያዎች';

  @override
  String get shiftAndOperations => 'ፈረቃ እና ስራዎች';

  @override
  String get shiftPortal => 'የፈረቃ መግቢያ';

  @override
  String get shiftPortalSubtitle => 'ተቋም ይምረጡ እና የዛሬውን የፈረቃ ስታትስቲክስ ይመልከቱ';

  @override
  String get realTimeCapacity => 'የወቅቱ አቅም';

  @override
  String get realTimeCapacitySubtitle => 'የተያዙ እና ያልተያዙ ቦታዎች';

  @override
  String get reportsAndLogs => 'ሪፖርቶች እና መዝገቦች';

  @override
  String get paymentLogger => 'ክፍያ መመዝገቢያ';

  @override
  String get paymentLoggerSubtitle => 'የጥሬ ገንዘብ ድምር እና POS መዝገቦች';

  @override
  String get incidentReporting => 'የአደጋ ሪፖርት ማድረጊያ';

  @override
  String get incidentReportingSubtitle => 'ቦታ የለም ወይም ጉዳት መረጃዎች';

  @override
  String get gateAlerts => 'የበር ማሳወቂያዎች';

  @override
  String get gateAlertsSubtitle => 'የአስተዳዳሪ መልእክቶች እና ማስታወሻዎች';

  @override
  String get shiftReports => 'የፈረቃ ሪፖርቶች';

  @override
  String get shiftReportsSubtitle => 'የገቡ ተሽከርካሪዎች እና የገንዘብ ድምር';

  @override
  String get settings => 'ቅንብሮች';

  @override
  String get profileAndSettings => 'መገለጫ እና ቅንብሮች';

  @override
  String get profileAndSettingsSubtitle => 'የብሉቱዝ ማተሚያ ማዋቀር እና ምርጫዎች';

  @override
  String get profileTitle => 'የአገልጋይ መገለጫ እና ቅንብሮች';

  @override
  String employeeId(String id) {
    return 'የሰራተኛ መለያ: $id';
  }

  @override
  String get activeOnShift => 'በስራ ላይ';

  @override
  String get offDuty => 'ከስራ ውጪ';

  @override
  String get performanceBenchmarks => 'የስራ አፈጻጸም መለኪያዎች';

  @override
  String get scanAccuracy => 'የቅኝት ትክክለኛነት';

  @override
  String get shiftsWorked => 'የተሰሩ ፈረቃዎች';

  @override
  String get safetyEscs => 'የደህንነት ሪፖርቶች';

  @override
  String get gateOperationalSettings => 'የበር አሰራር ቅንብሮች';

  @override
  String get appLanguage => 'የመተግበሪያ ቋንቋ';

  @override
  String get appLanguageSubtitle => 'የመተግበሪያውን የማሳያ ቋንቋ ይቀይሩ';

  @override
  String get darkThemeMode => 'ጨለማ ገጽታ';

  @override
  String get darkThemeModeSubtitle => 'ከጨለማ እና ብሩህ ገጽታዎች መካከል ይምረጡ';

  @override
  String get highContrastMode => 'የብርሃን ንፅፅር';

  @override
  String get highContrastModeSubtitle => 'ለፀሀይ ብርሃን ተስማሚ የማሳያ ንፅፅር';

  @override
  String get hapticFeedback => 'የንዝረት ምላሽ';

  @override
  String get hapticFeedbackSubtitle => 'QR ሲቃኝ እና መኪና ሲገባ ይንቀጠቀጥ';

  @override
  String get audioScanBeep => 'የድምፅ ምላሽ';

  @override
  String get audioScanBeepSubtitle => 'ቲኬት ሲረጋገጥ ድምፅ ያሰማ';

  @override
  String get hardwarePrinter => 'ማተሚያ እና ሃርድዌር';

  @override
  String get activeMobilePrinter => 'የአሁኑ ተንቀሳቃሽ ማተሚያ';

  @override
  String get supervisorSupport => 'የአስተዳዳሪ እና ድጋፍ እርምጃዎች';

  @override
  String get callManager => 'ወደ አስተዳዳሪ በቀጥታ ይደውሉ (+1 800 555-PARK)';

  @override
  String get logout => 'ከመተግበሪያው ውጣ';

  @override
  String get appVersion => 'ParkSpot አገልጋይ v1.0.0+1 • Build 2026.07';

  @override
  String get enterEmailPassword => 'እባክዎ ኢሜል እና የይለፍ ቃል ያስገቡ';

  @override
  String get attendantGatePortal => 'የአገልጋይ በር መግቢያ';

  @override
  String get signInSubtitle => 'በአገልጋይ መለያዎ ይግቡ';

  @override
  String get email => 'ኢሜል';

  @override
  String get password => 'የይለፍ ቃል';

  @override
  String get signIn => 'ይግቡ';

  @override
  String get contactManagerForAccess =>
      'የአገልጋይ መለያዎች በአስተዳዳሪ ነው የሚፈጠሩት። መዳረሻ ከፈለጉ ያነጋግሯቸው።';

  @override
  String get invalidPin => 'ልክ ያልሆነ ፒን። እባክዎ እንደገና ይሞክሩ።';

  @override
  String get startShiftClockIn => 'ፈረቃ ይጀምሩ (ይግቡ)';

  @override
  String get enterStartingFloat => 'መነሻ የጥሬ ገንዘብ መጠን ያስገቡ:';

  @override
  String get confirmClockIn => 'መግቢያውን ያረጋግጡ';

  @override
  String get startYourShift => 'ፈረቃዎን ይጀምሩ';

  @override
  String get enterGatePin => 'ለመቀጠል የዚህን በር ፒን ያስገቡ';

  @override
  String get autoDetectedFacility => 'የተገኘው ማቆሚያ:';

  @override
  String get enter4DigitPin => '4-ዲጂት የሰራተኛ ፒን ያስገቡ:';

  @override
  String get attendantShiftPortal => 'የአገልጋይ ፈረቃ መግቢያ';

  @override
  String get onDutyGateStaff => 'በስራ ላይ ያለ አገልጋይ';

  @override
  String get clockedIn => 'ገብቷል';

  @override
  String shiftStarted(String time) {
    return 'ፈረቃ የተጀመረው: $time';
  }

  @override
  String openingFloat(String amount) {
    return 'መነሻ ገንዘብ: \$$amount';
  }

  @override
  String get clockInAndStartShift => 'ይግቡ እና ፈረቃ ይጀምሩ';

  @override
  String get endShiftAndClockOut => 'ፈረቃ ያጠናቅቁ እና ይውጡ';

  @override
  String get shiftHighlights => 'የፈረቃ ዋና መረጃዎች';

  @override
  String get vehiclesProcessed => 'የገቡ/የወጡ ተሽከርካሪዎች';

  @override
  String get shiftCashTally => 'የተሰበሰበ ገንዘብ';

  @override
  String get walkInsChecked => 'ያለ ቦታ የገቡ';

  @override
  String get incidentsLogged => 'የተመዘገቡ አደጋዎች';

  @override
  String get phase2AdvancedShiftTools => 'ምዕራፍ 2 የላቁ መሳሪያዎች';

  @override
  String get phase2FeaturesList =>
      '• የፊት ቅኝት መግቢያ\n• ለአቀባባይ አገልጋይ ማስታወሻ\n• የርቀት አስተዳዳሪ ማረጋገጫ';

  @override
  String get endShiftCloseout => 'የፈረቃ ማጠቃለያ';

  @override
  String shiftCashCollected(String amount) {
    return 'በፈረቃ የተሰበሰበ: \$$amount';
  }

  @override
  String get enterClosingPhysicalCash => 'ያለውን አጠቃላይ ጥሬ ገንዘብ ያስገቡ:';

  @override
  String get confirmClockOut => 'መውጫዎን ያረጋግጡ';

  @override
  String get shiftEndedSuccessfully => 'ፈረቃው በተሳካ ሁኔታ ተጠናቋል። ማጠቃለያ ተዘጋጅቷ。';

  @override
  String get enterLicensePlate => 'እባክዎ የተሽከርካሪ ሰሌዳ ቁጥር ያስገቡ።';

  @override
  String get digitalEntryTicket => 'ዲጂታል የመግቢያ ቲኬት';

  @override
  String get garageEntrance => 'Grand Central Garage - መግቢያ በር 1';

  @override
  String ticketNumber(String bookingCode) {
    return 'ቲኬት #$bookingCode';
  }

  @override
  String get plateNumberLabel => 'የሰሌዳ ቁጥር:';

  @override
  String get assignedSpotLabel => 'የተሰጠው ቦታ:';

  @override
  String get entryTimeLabel => 'የመግቢያ ሰዓት:';

  @override
  String get printTicket => 'ቲኬት አትም';

  @override
  String get ticketSentToPrinter => 'ቲኬቱ ወደ ብሉቱዝ ማተሚያ ተልኳል!';

  @override
  String get done => 'ተጠናቋል';

  @override
  String get logVehicleEntry => 'የተሽከርካሪ መግቢያ መዝግብ';

  @override
  String get walkInCapacity => 'ያለ ቦታ ለሚመጡ አቅም';

  @override
  String spotsAvailable(int count) {
    return '$count ቦታዎች አሉ';
  }

  @override
  String get reservedInventory => 'የተያዙ ቦታዎች';

  @override
  String spotsHeld(int count) {
    return '$count ቦታዎች ተይዘዋል';
  }

  @override
  String get vehicleLicensePlateNumber => 'የተሽከርካሪ ሰሌዳ ቁጥር';

  @override
  String get plateHint => 'ምሳሌ KBC-9081';

  @override
  String get selectVehicleCategory => 'የተሽከርካሪ አይነት ይምረጡ';

  @override
  String get inventoryAllocation => 'የቦታ ምደባ';

  @override
  String get walkInInventory => 'ያለ ቦታ መግቢያ';

  @override
  String get reservedPool => 'ለተያዙ መግቢያ';

  @override
  String get vehicleDamageNotes => 'የተሽከርካሪ ላይ ጉዳት / ማስታወሻ (አማራጭ)';

  @override
  String get damageHint => 'ምሳሌ የፊት መስተዋት ስንጥቅ';

  @override
  String get photoAttached => 'ፎቶ ተያይዟል (1 ፋይል)';

  @override
  String get takeOptionalPhoto => 'የተሽከርካሪ ፎቶ አንሳ (አማራጭ)';

  @override
  String get confirmEntryAndPrint => 'መግቢያ አረጋግጥ እና ቲኬት አትም';

  @override
  String get verifyReservation => 'ማስያዣን አረጋግጥ';

  @override
  String get pointCameraAtDriver => 'ካሜራውን ወደ አሽከርካሪው QR ኮድ ያዙሩ';

  @override
  String get scanValidQr => 'ትክክለኛ QR ስካን ያድርጉ';

  @override
  String get scanExpired => 'ያለፈበትን ስካን ያድርጉ';

  @override
  String get wrongLot => 'የተሳሳተ ማቆሚያ';

  @override
  String get manualLookup => 'በእጅ መፈለጊያ (የማስያዣ ኮድ / ሰሌዳ / ስልክ)';

  @override
  String get lookupHint => 'ምሳሌ PS-8921 ወይም KBC-492A';

  @override
  String get verify => 'አረጋግጥ';

  @override
  String get quickTest => 'ፈጣን ሙከራ: ';

  @override
  String get validStatus => ' (ትክክል)';

  @override
  String get expiredStatus => ' (ያለፈበት)';

  @override
  String get wrongLotStatus => ' (የተሳሳተ ማቆሚያ)';

  @override
  String get anprCameraPhase2 => 'ምዕራፍ 2: የሰሌዳ ካሜራ እና የፊት ቅኝት በሃርድዌር ገባሪ ይሆናል።';

  @override
  String get matchVerified => 'ትክክል ነው — መግቢያ ይፍቀዱ';

  @override
  String get reservationExpired => 'የማስያዣ ጊዜ አልፏል';

  @override
  String get facilityVehicleMismatch => 'የማቆሚያ / የተሽከርካሪ አለመጣጣም';

  @override
  String get noBookingFound => 'ማስያዣ አልተገኘም';

  @override
  String codeLabel(String code) {
    return 'ኮድ: $code';
  }

  @override
  String paidLabel(String amount) {
    return 'የተከፈለ: \$$amount';
  }

  @override
  String driverLabel(String name, String phone) {
    return 'አሽከርካሪ: $name ($phone)';
  }

  @override
  String assignedLabel(String facilityName) {
    return 'የተሰጠው: $facilityName';
  }

  @override
  String get confirmEntryOpenSession => 'መግቢያ አረጋግጥ እና ፍቀድ';

  @override
  String sessionOpenedMessage(String plate) {
    return 'ለ $plate መግቢያ ተፈቅዷል። የበር መክፈቻ ትዕዛዝ ተልኳል!';
  }

  @override
  String get convertToWalkInRate => 'ወደ ያለ ቦታ ክፍያ ቀይር';

  @override
  String get redirectingWalkIn => 'ወደ ያለ ቦታ ምዝገባ እየመራ ነው...';

  @override
  String get walkInDemandQuoting => 'የእግረኛ ፍላጎት እና የዋጋ ግምት';

  @override
  String get walkInCapacityStatus => 'ያለ ቦታ የማስተናገድ አቅም';

  @override
  String availableWalkInSpots(int count) {
    return '$count ክፍት ቦታዎች';
  }

  @override
  String strictlySeparatedFromReserved(int count) {
    return 'ከተያዙት $count ቦታዎች ሙሉ በሙሉ የተለየ';
  }

  @override
  String get onTheSpotQuoting => 'በቦታው ላይ የዋጋ ግምት እና ምዝገባ';

  @override
  String get enterVehicleLicensePlateHint => 'የተሽከርካሪ ሰሌዳ ያስገቡ';

  @override
  String get estimatedStayDuration => 'የሚቆዩበት ግምታዊ ሰዓት (በሰዓታት):';

  @override
  String hrs(int h) {
    return '$h ሰዓታት';
  }

  @override
  String get calculatedWalkInQuote => 'የተሰላ የዋጋ ግምት:';

  @override
  String get collectPaymentIssueTicket => 'ክፍያ ተቀበል እና ቲኬት አትም';

  @override
  String get pleaseEnterPlateNumber => 'እባክዎ የሰሌዳ ቁጥር ያስገቡ።';

  @override
  String get convertWalkInToAppUser => 'ያለ ቦታ የገባን ወደ መተግበሪያ ተጠቃሚ ቀይር';

  @override
  String get offerCustomerDiscount => 'ለደንበኛው በቀጣይ ማስያዣ 15% ቅናሽ ይስጡ!';

  @override
  String get driverMobilePhone => 'የአሽከርካሪ ስልክ ቁጥር (+251 ...)';

  @override
  String get sendAppDownloadLink => 'የመተግበሪያ ማውረጃ እና የቅናሽ ኩፖን ላክ';

  @override
  String get smsInvitationSent => 'የአጭር መልእክት ጥሪ እና 15% ቅናሽ ተልኳል!';

  @override
  String get skipConversion => 'ይለፉ';

  @override
  String get vehicleExitCheckout => 'የተሽከርካሪ መውጫ እና ክፍያ';

  @override
  String get searchActiveSessionHint => 'በሰሌዳ ወይም ኮድ ይፈልጉ...';

  @override
  String get activeParkedSessions => 'በአሁኑ ጊዜ ያሉ መኪኖች';

  @override
  String get noActiveSessionsMatch => 'ከፍለጋዎ ጋር የሚዛመድ መኪና አልተገኘም።';

  @override
  String spotAndType(String spot, String type) {
    return 'ቦታ: $spot | $type';
  }

  @override
  String parkedMins(int mins) {
    return 'የቆየው: $mins ደቂቃዎች';
  }

  @override
  String get paidInApp => 'በመተግበሪያ የተከፈለ';

  @override
  String get dueOnExit => 'በመውጫ የሚከፈል';

  @override
  String get confirmPaymentExit => 'ክፍያ እና መውጫን አረጋግጥ';

  @override
  String get closeSessionLiberateSpot => 'አጠናቅ እና ቦታውን ክፍት አድርግ';

  @override
  String get lostTicketEscalate => 'የጠፋ ቲኬት / የክፍያ ክርክር ወደ አስተዳዳሪ ላክ';

  @override
  String get disputeEscalated => 'ክርክሩ ውሳኔ እንዲያገኝ ወደ አስተዳዳሪ ተልኳል።';

  @override
  String get exitReceiptGenerated => 'የመውጫ ደረሰኝ ተዘጋጅቷል';

  @override
  String get spaceLiberatedSessionClosed => 'ቦታው ክፍት ሆኗል እና ምዝገባው ተዘግቷል';

  @override
  String get vehiclePlate => 'የተሽከርካሪ ሰሌዳ:';

  @override
  String get durationParked => 'የቆየበት ጊዜ:';

  @override
  String hoursParked(int hours) {
    return '$hours ሰዓት(ታት)';
  }

  @override
  String get totalAmountPaid => 'አጠቃላይ የተከፈለው:';

  @override
  String get paymentMethod => 'የክፍያ መንገድ:';

  @override
  String get closeReceipt => 'ደረሰኝ ዝጋ';

  @override
  String get cash => 'ጥሬ ገንዘብ';

  @override
  String get mobileMoney => 'በስልክ ክፍያ';

  @override
  String get posCard => 'POS ካርድ';

  @override
  String get paymentRecordingCashTally => 'የክፍያ መዝገብ እና የገንዘብ ድምር';

  @override
  String get runningCashDrawerTally => 'የአሁኑ የገንዘብ መሳቢያ ድምር';

  @override
  String shiftCashPlus(String amount) {
    return 'የፈረቃ ገንዘብ: +\$$amount';
  }

  @override
  String get shiftPaymentLogs => 'የፈረቃ ክፍያ መዝገቦች';

  @override
  String get retry => 'እንደገና ሞክር';

  @override
  String get paid => 'ተከፍሏል';

  @override
  String get paymentRetriedSuccess => 'ክፍያ እንደገና ተሞክሯል! ደረጃው ወደ ተከፍሏል ተቀይሯል።';

  @override
  String get phase2BluetoothHardware =>
      'ምዕራፍ 2: የብሉቱዝ ሽቦ አልባ POS ሃርድዌር መተሳሰሪያ ገባሪ ሆኗል።';

  @override
  String get personalShiftReports => 'የግል ፈረቃ ሪፖርቶች';

  @override
  String get shiftPerformanceCloseout => 'የፈረቃ አፈጻጸም ማጠቃለያ';

  @override
  String get onDuty => 'በስራ ላይ';

  @override
  String get vehiclesIn => 'የገቡ ተሽከርካሪዎች';

  @override
  String get vehiclesOut => 'የወጡ ተሽከርካሪዎች';

  @override
  String get walkIns => 'ያለ ቦታ የገቡ';

  @override
  String get financialShiftReconciliation => 'የገንዘብ ፈረቃ ማስታረቂያ';

  @override
  String get openingCashFloatRow => 'የመነሻ ጥሬ ገንዘብ:';

  @override
  String get physicalCashCollectedRow => 'የተሰበሰበ ጥሬ ገንዘብ:';

  @override
  String get digitalAppPaymentsRow => 'በመተግበሪያ የተከፈለ:';

  @override
  String get expectedDrawerTotalRow => 'የሚጠበቀው የገንዘብ ድምር:';

  @override
  String get exportPrintShiftSummary => 'የፈረቃ ማጠቃለያ አትም';

  @override
  String get shiftSummaryPrinted => 'የፈረቃ ማጠቃለያ PDF ተዘጋጅቶ ወደ ማተሚያ ተልኳል።';

  @override
  String get shiftSpeedOpsLog => 'የፈረቃ ፍጥነት እና አሰራር መዝገብ';

  @override
  String get averageProcessingTime =>
      'አማካይ የማስተናገጃ ጊዜ: 42 ሰከንድ (ከቡድን አማካይ 18% ፈጣን)';

  @override
  String get incidentExceptionReporting => 'የአደጋ እና ልዩ ሁኔታ ሪፖርት';

  @override
  String get incidentCategory => 'የአደጋ አይነት';

  @override
  String get severityLevel => 'የአደጋ ደረጃ';

  @override
  String get low => 'ዝቅተኛ';

  @override
  String get medium => 'መካከለኛ';

  @override
  String get critical => 'ከፍተኛ';

  @override
  String get operationalNotesDetails => 'የአሰራር ማስታወሻ / ዝርዝር';

  @override
  String get provideConciseDetails => 'ስለ ችግሩ አጭር ማብራሪያ ይስጡ...';

  @override
  String get photoEvidence => 'የፎቶ ማስረጃ (1)';

  @override
  String get attachPhoto => 'ፎቶ አያይዝ';

  @override
  String get escalateDirectlyToManager => 'ቀጥታ ለአስተዳዳሪ ላክ';

  @override
  String get sendsUrgentPushAlert => 'ለአስተዳዳሪ አስቸኳይ መልእክት ይልካል';

  @override
  String get submitIncidentReport => 'ሪፖርት አቅርብ';

  @override
  String get loggedIncidentTracker => 'የተመዘገቡ አደጋዎች መከታተያ';

  @override
  String loggedTime(String time) {
    return 'የተመዘገበው: $time';
  }

  @override
  String get escalatedToManager => 'ለአስተዳዳሪ ተልኳል';

  @override
  String get pleaseDescribeIncident => 'እባክዎ አደጋውን ያብራሩ።';

  @override
  String get incidentLoggedEscalated => 'አደጋው ተመዝግቦ ለአስተዳዳሪ ተልኳል።';

  @override
  String get vehicleDamage => 'የተሽከርካሪ ላይ ጉዳት';

  @override
  String get reservedSpaceUnavailable => 'የተያዘ ቦታ ጠፍቷል';

  @override
  String get customerDispute => 'የደንበኛ ክርክር';

  @override
  String get suspiciousActivity => 'አጠራጣሪ እንቅስቃሴ';

  @override
  String get barrierHardwareFailure => 'የበር ብልሽት';

  @override
  String get notificationsGateAlerts => 'ማሳወቂያዎች እና የበር መረጃዎች';

  @override
  String get accountSecurity => 'መለያ እና ደህንነት';

  @override
  String get activeSessions => 'ንቁ ክፍለ ጊዜዎች';

  @override
  String get thisDevice => 'ይህ መሣሪያ';

  @override
  String get lastLogin => 'የመጨረሻ መግቢያ';

  @override
  String get signOutDevice => 'ይህን መሣሪያ አውጣ';

  @override
  String get noActiveSessions => 'ምንም ንቁ ክፍለ ጊዜዎች የሉም።';

  @override
  String get failedToLoadSessions => 'ክፍለ ጊዜዎችን መጫን አልተሳካም';

  @override
  String get selectFacilityTitle => 'ተቋም ይምረጡ';

  @override
  String get noFacilitiesAssigned => 'ለድርጅትዎ ምንም ተቋም አልተገኘም።';

  @override
  String get changeFacility => 'ተቋም ቀይር';

  @override
  String get somethingWentWrong => 'የሆነ ችግር ተከስቷል። እባክዎ እንደገና ይሞክሩ።';

  @override
  String get noReservationForPlate =>
      'ለዚህ ታርጋ የተረጋገጠ ማስያዣ አልተገኘም - በምትኩ እንደ ያለ ቦታ ማስያዝ ይመዝግቡ።';

  @override
  String get registerAsWalkIn => 'እንደ ያለ ቦታ ማስያዝ መዝግብ';

  @override
  String get codeOrPhoneHint => 'የማስያዣ ኮድ ወይም የአሽከርካሪውን ስልክ ቁጥር ያስገቡ።';

  @override
  String get pricingNotConfigured => 'ዋጋ አልተዘጋጀም';

  @override
  String get finalChargeAtCheckout =>
      'የመጨረሻው ክፍያ በትክክለኛው ቆይታ መሰረት በመውጫ ላይ ይሰላል።';

  @override
  String get paymentOnlyChargedIfOwed => 'የክፍያ ዘዴ የሚከፈለው ገንዘብ ካለ ብቻ ነው።';

  @override
  String get noIncidentsYet => 'እስካሁን ምንም አደጋ አልተመዘገበም።';

  @override
  String get cashTransactionCountRow => 'የጥሬ ገንዘብ ግብይቶች';

  @override
  String get markAllRead => 'ሁሉንም እንደተነበበ ምልክት አድርግ';

  @override
  String get noAlerts => 'አሁን ምንም ማንቂያ የለም።';

  @override
  String get realTimeOccupancy => 'የወቅቱ የተቋም አያያዝ';

  @override
  String get highOccupancyAlert => 'ከፍተኛ የመያዝ ማንቂያ';

  @override
  String facilityFullPercent(int percent, int available) {
    return 'ተቋሙ $percent% ሞልቷል ($available ቦታዎች ቀርተዋል)';
  }

  @override
  String get overallAvailable => 'በአጠቃላይ ያለ ቦታ';

  @override
  String get markFacilityFull => 'ተቋም እንደሞላ ምልክት አድርግ';

  @override
  String get reopenFacility => 'ተቋም እንደገና ክፈት';

  @override
  String get facilityWideNotPerSpace =>
      'ይህ የመላውን ተቋም ሁኔታ ይቀይራል - በዚህ ስርዓት ውስጥ የነጠላ ቦታ መዝጋት የለም።';

  @override
  String get cashCollectedToday => 'ዛሬ የተሰበሰበ ጥሬ ገንዘብ';

  @override
  String get noPaymentsToday => 'ዛሬ ምንም ክፍያ አልተመዘገበም።';

  @override
  String get recordCashPayment => 'የጥሬ ገንዘብ ክፍያ መዝግብ';

  @override
  String get selectSessionAndAmount => 'ተሽከርካሪ ይምረጡ እና ትክክለኛ መጠን ያስገቡ።';

  @override
  String get selectVehicle => 'ተሽከርካሪ ይምረጡ';

  @override
  String get amountEtb => 'መጠን (ብር)';

  @override
  String get confirmPayment => 'ክፍያ አረጋግጥ';

  @override
  String get offlineSyncTitle => 'ከመስመር ውጭ ማመሳሰል';

  @override
  String get offlineSyncSubtitle => 'ከመስመር ውጭ ግብይቶችን ማጠራቀም እና ማመሳሰል';

  @override
  String get simulateOfflineMode => 'ከመስመር ውጭ ሁነታ አስመስል';

  @override
  String get simulateOfflineModeSubtitle => 'ከመስመር ውጭ ወረፋ እና ማመሳሰልን ለመሞከር';

  @override
  String get offlineCacheTitle => 'ከመስመር ውጭ ማረጋገጫ መዝገብ';

  @override
  String cachedBookingsCount(int count) {
    return '$count የተረጋገጡ ማስያዣዎች ከመስመር ውጭ ፍለጋ ተቀምጠዋል';
  }

  @override
  String get notFetchedYet => 'እስካሁን አልተጫነም';

  @override
  String get refresh => 'አድስ';

  @override
  String get queueTestAction => 'ያለ ቦታ ማስያዝ ወደ ወረፋ ጨምር';

  @override
  String get queue => 'ወረፋ';

  @override
  String pendingQueue(int count) {
    return 'በመጠባበቅ ላይ ያለ ወረፋ ($count)';
  }

  @override
  String get queueEmpty => 'ምንም በወረፋ የለም።';

  @override
  String get syncNow => 'አሁን አመሳስል';

  @override
  String get lastSyncResults => 'የመጨረሻ ማመሳሰል ውጤቶች';

  @override
  String queuedWalkInLabel(String plate) {
    return 'ያለ ቦታ ማስያዝ: $plate';
  }
}
