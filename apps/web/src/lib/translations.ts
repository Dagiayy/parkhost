export type Language = 'en' | 'am';

export interface TranslationDictionary {
  nav: {
    brand: string;
    version: string;
    features: string;
    infrastructure: string;
    portals: string;
    signIn: string;
    adminConsole: string;
    providerConsole: string;
    signOut: string;
    searchPlaceholder: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    kpiSearchLatency: string;
    kpiSearchLabel: string;
    kpiUptime: string;
    kpiUptimeLabel: string;
    kpiModules: string;
    kpiModulesLabel: string;
    kpiSync: string;
    kpiSyncLabel: string;
  };
  portals: {
    title: string;
    subtitle: string;
    adminTitle: string;
    adminDesc: string;
    adminBtn: string;
    providerTitle: string;
    providerDesc: string;
    providerBtn: string;
  };
  adminNav: {
    dashboard: string;
    users: string;
    operators: string;
    facilities: string;
    bookings: string;
    financials: string;
    pricing: string;
    disputes: string;
    vehicles: string;
    notifications: string;
    analytics: string;
    roles: string;
    operatorPermissions: string;
    settings: string;
  };
  providerNav: {
    dashboard: string;
    spots: string;
    calendar: string;
    bookings: string;
    entryGate: string;
    exitGate: string;
    shiftCash: string;
    staff: string;
    pricing: string;
    reports: string;
    transactions: string;
    incidents: string;
    syncQueue: string;
    notifications: string;
    reviews: string;
    support: string;
    settings: string;
    commercialSla: string;
  };
  terminals: {
    entryTitle: string;
    entrySubtitle: string;
    plateLabel: string;
    platePlaceholder: string;
    passcodeLabel: string;
    passcodePlaceholder: string;
    verifyBtn: string;
    walkinBtn: string;
    exitTitle: string;
    exitSubtitle: string;
    overstayLabel: string;
    settleBtn: string;
    printReceiptBtn: string;
  };
  auth: {
    loginTitle: string;
    signupTitle: string;
    driverRole: string;
    operatorRole: string;
    adminRole: string;
    emailLabel: string;
    passwordLabel: string;
    submitLogin: string;
    submitSignup: string;
  };
  aiWidget: {
    title: string;
    subtitle: string;
    placeholder: string;
    chipBole: string;
    chipTime: string;
    chipRevenue: string;
    chipAdmin: string;
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  en: {
    nav: {
      brand: 'ParkHost',
      version: 'v1.2 OS',
      features: 'Features',
      infrastructure: 'Infrastructure',
      portals: 'Portals',
      signIn: 'Sign In to Portal',
      adminConsole: 'Super Admin Console',
      providerConsole: 'Provider Workspace',
      signOut: 'Sign Out',
      searchPlaceholder: 'Search facilities, users, bookings...',
    },
    hero: {
      badge: 'Next-Gen Smart Parking & Gate Operations',
      title: 'Real-Time Spatial Search, Automated Gate Verification & Settlement',
      subtitle: 'Enterprise multi-tenant platform for parking operators, attendants, and drivers. Powered by PostGIS spatial queries, dynamic pricing, and offline gate sync.',
      kpiSearchLatency: '15ms',
      kpiSearchLabel: 'Spatial Search Latency',
      kpiUptime: '99.9%',
      kpiUptimeLabel: 'Uptime SLA',
      kpiModules: '12',
      kpiModulesLabel: 'Core Modules',
      kpiSync: 'Offline',
      kpiSyncLabel: 'Gate Sync Enabled',
    },
    portals: {
      title: 'Access Management Console',
      subtitle: 'Select your access portal to log in to your specialized workspace.',
      adminTitle: 'Super Admin Console',
      adminDesc: 'Full platform governance: approve facilities, manage RBAC roles, audit Rule #9 refund requests, and calculate operator settlements.',
      adminBtn: 'Launch Admin Portal',
      providerTitle: 'Facility Operator & Attendant Gate',
      providerDesc: 'Live spot occupancy, gate check-in/check-out verification, attendant shift cash reconciliation, and transaction earnings dashboard.',
      providerBtn: 'Launch Operator Portal',
    },
    adminNav: {
      dashboard: 'Dashboard',
      users: 'Users',
      operators: 'Operators',
      facilities: 'Facilities',
      bookings: 'Bookings',
      financials: 'Financials',
      pricing: 'Pricing Queue',
      disputes: 'Disputes & Support',
      vehicles: 'Vehicle Verification',
      notifications: 'Notifications',
      analytics: 'Analytics',
      roles: 'Roles & RBAC',
      operatorPermissions: 'Operator Permissions',
      settings: 'Settings',
    },
    providerNav: {
      dashboard: 'Dashboard',
      spots: 'My Parking Spots',
      calendar: 'Availability Calendar',
      bookings: 'Bookings',
      entryGate: 'Vehicle Entry Gate',
      exitGate: 'Vehicle Exit Gate',
      shiftCash: 'Shift & Cash',
      staff: 'Staff Roster',
      pricing: 'Pricing Engine',
      reports: 'Reports',
      transactions: 'Transactions Ledger',
      incidents: 'Incidents',
      syncQueue: 'Offline Sync Queue',
      notifications: 'Notifications',
      reviews: 'Reviews',
      support: 'Support',
      settings: 'Settings',
      commercialSla: 'Commercial SLA',
    },
    terminals: {
      entryTitle: 'Vehicle Entry Terminal',
      entrySubtitle: 'Scan vehicle plate or enter 6-digit passcode',
      plateLabel: 'License Plate Number',
      platePlaceholder: 'e.g. AA 3-A12345',
      passcodeLabel: 'Reservation Passcode',
      passcodePlaceholder: '6-digit code',
      verifyBtn: 'Verify & Trigger Barrier',
      walkinBtn: 'Generate Walk-in Pass',
      exitTitle: 'Vehicle Departure Terminal',
      exitSubtitle: 'Process vehicle checkout and overstay fee settlement',
      overstayLabel: 'Overstay Duration',
      settleBtn: 'Settle Payment & Release Barrier',
      printReceiptBtn: 'Print Digital Receipt',
    },
    auth: {
      loginTitle: 'Sign In to Platform OS',
      signupTitle: 'Create New Account',
      driverRole: 'Driver / Customer',
      operatorRole: 'Facility Operator',
      adminRole: 'Super Admin',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      submitLogin: 'Sign In to Account',
      submitSignup: 'Create Account',
    },
    aiWidget: {
      title: 'Smart AI Co-Pilot',
      subtitle: 'Ask in plain language • Real-time intent parser',
      placeholder: 'Ask anything (e.g. Find parking near Bole under 100 ETB)...',
      chipBole: 'Bole Airport under 100 ETB',
      chipTime: 'Tomorrow 8 AM - 5 PM',
      chipRevenue: 'Weekly Revenue',
      chipAdmin: 'Operators with >20 Complaints',
    },
  },
  am: {
    nav: {
      brand: 'ፓርክ ሆስት',
      version: 'v1.2 ሲስተም',
      features: 'ባህሪያት',
      infrastructure: 'መሰረተ ልማት',
      portals: 'ፖርታሎች',
      signIn: 'ወደ ፖርታል ይግቡ',
      adminConsole: 'ሱፐር አድሚን ኮንሶል',
      providerConsole: 'የማቆሚያ ኦፐሬተር ቦታ',
      signOut: 'ውጣ',
      searchPlaceholder: 'ማቆሚያዎችን፣ ተጠቃሚዎችን፣ ይዞታዎችን ይፈልጉ...',
    },
    hero: {
      badge: 'የቀጣዩ ትውልድ ስማርት የመኪና ማቆሚያ እና የበር ክዋኔዎች',
      title: 'የእውነተኛ ጊዜ ቦታ ፍለጋ፣ አውቶማቲክ የበር ማረጋገጫ እና ክፍያ',
      subtitle: 'ለማቆሚያ ኦፐሬተሮች፣ ተቆጣጣሪዎች እና ሹፌሮች የተዘጋጀ ዘመናዊ የጋራ ፕላትፎርም። በፖስትጂአይኤስ የቦታ ፍለጋ፣ የተቀናጀ ዋጋ እና ኦፍላይን በር ማመሳሰል የተደገፈ።',
      kpiSearchLatency: '15 ሚሊሰከንድ',
      kpiSearchLabel: 'የቦታ ፍለጋ ፍጥነት',
      kpiUptime: '99.9%',
      kpiUptimeLabel: 'የአገልግሎት አስተማማኝነት',
      kpiModules: '12',
      kpiModulesLabel: 'ዋና ሞጁሎች',
      kpiSync: 'ኦፍላይን',
      kpiSyncLabel: 'የበር ማመሳሰል ይሰራል',
    },
    portals: {
      title: 'የመግቢያ እና አስተዳደር ኮንሶል',
      subtitle: 'ወደ ተለየ የስራ ቦታዎ ለመግባት ተ適ሚውን ፖርታል ይምረጡ።',
      adminTitle: 'ሱፐር አድሚን ኮንሶል',
      adminDesc: 'ሙሉ የፕላትፎርም አስተዳደር፡ ማቆሚያዎችን ማጽደቅ፣ የተጠቃሚ ስልጣን ማስተዳደር፣ የህግ #9 ተመላሽ ገንዘብ ኦዲት ማድረግ እና የኦፐሬተር ክፍያዎችን ማስላት።',
      adminBtn: 'ወደ አድሚን ፖርታል ይግቡ',
      providerTitle: 'የማቆሚያ ኦፐሬተር እና የበር ተቆጣጣሪ',
      providerDesc: 'የቀጥታ ቦታ አጠቃቀም፣ የመኪና መግቢያ/መውጫ ማረጋገጫ፣ የፈረቃ ገንዘብ ሚዛን ማረጋገጫ እና የገቢዎች ዳሽቦርድ።',
      providerBtn: 'ወደ ኦፐሬተር ፖርታል ይግቡ',
    },
    adminNav: {
      dashboard: 'ዳሽቦርድ',
      users: 'ተጠቃሚዎች',
      operators: 'ኦፐሬተሮች',
      facilities: 'ማቆሚያዎች',
      bookings: 'ይዞታዎች',
      financials: 'ፋይናንስ',
      pricing: 'የዋጋ ተመን',
      disputes: 'አቤቱታዎች እና ድጋፍ',
      vehicles: 'የተሽከርካሪ ማረጋገጫ',
      notifications: 'ማስታወቂያዎች',
      analytics: 'አናሊቲክስ',
      roles: 'ስልጣኖች (RBAC)',
      operatorPermissions: 'የኦፐሬተር ፍቃዶች',
      settings: 'ማስተካከያዎች',
    },
    providerNav: {
      dashboard: 'ዳሽቦርድ',
      spots: 'የእኔ ማቆሚያ ቦታዎች',
      calendar: 'የቀን መቁጠሪያ',
      bookings: 'ይዞታዎች',
      entryGate: 'የመኪና መግቢያ በር',
      exitGate: 'የመኪና መውጫ በር',
      shiftCash: 'ፈረቃ እና ገንዘብ',
      staff: 'የሰራተኞች መርሃ ግብር',
      pricing: 'የዋጋ ተመን',
      reports: 'ሪፖርቶች',
      transactions: 'የክፍያ መዝገብ',
      incidents: 'ችግሮች',
      syncQueue: 'የኦፍላይን ማመሳሰል',
      notifications: 'ማስታወቂያዎች',
      reviews: 'አስተያየቶች',
      support: 'እርዳታ',
      settings: 'ማስተካከያዎች',
      commercialSla: 'ንግድ SLA',
    },
    terminals: {
      entryTitle: 'የመኪና መግቢያ በር',
      entrySubtitle: 'የታርጋ ቁጥር ያንብቡ ወይም ባለ 6-አሃዝ የፈቃድ ኮድ ያስገቡ',
      plateLabel: 'የመኪና የታርጋ ቁጥር',
      platePlaceholder: 'ምሳሌ፡ አአ 3-ሀ12345',
      passcodeLabel: 'የይዞታ ፈቃድ ኮድ',
      passcodePlaceholder: 'ባለ 6-አሃዝ ኮድ',
      verifyBtn: 'አረጋግጥ እና በሩን ክፈት',
      walkinBtn: 'አዲስ የበር ትኬት አውጣ',
      exitTitle: 'የመኪና መውጫ በር',
      exitSubtitle: 'የመኪና መውጫ እና ተጨማሪ ሰዓት ክፍያ ማረጋገጫ',
      overstayLabel: 'ተጨማሪ የቆይታ ሰዓት',
      settleBtn: 'ክፍያ ተቀበል እና በሩን ክፈት',
      printReceiptBtn: 'ዲጂታል ደረሰኝ አትም',
    },
    auth: {
      loginTitle: 'ወደ ፕላትፎርም መለያዎ ይግቡ',
      signupTitle: 'አዲስ መለያ ይፍጠሩ',
      driverRole: 'ሹፌር / ደንበኛ',
      operatorRole: 'ማቆሚያ ኦፐሬተር',
      adminRole: 'ሱፐር አድሚን',
      emailLabel: 'ኢሜይል አድራሻ',
      passwordLabel: 'የይለፍ ቃል',
      submitLogin: 'ወደ መለያ ይግቡ',
      submitSignup: 'መለያ ፍጠር',
    },
    aiWidget: {
      title: 'ስማርት ኤአይ ረዳት',
      subtitle: 'በማንኛውም ቋንቋ ይጠይቁ • የቀጥታ ፍላጎት ተንታኝ',
      placeholder: 'በማንኛውም አገላለጽ ይጠይቁ (ምሳሌ፡ ቦሌ አየር መንገድ አቅራቢያ ከ100 ብር በታች)...',
      chipBole: 'ቦሌ አየር መንገድ ከ100 ብር በታች',
      chipTime: 'ነገ ከጠዋቱ 2 እስከ 11 ሰዓት',
      chipRevenue: 'የሳምንቱ ገቢ',
      chipAdmin: 'ከ20 በላይ አቤቱታ ያላቸው ኦፐሬተሮች',
    },
  },
};
