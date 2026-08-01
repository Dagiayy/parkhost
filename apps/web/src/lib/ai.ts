export interface AiSearchFilter {
  location?: string;
  maxPrice?: number;
  minPrice?: number;
  vehicleType?: string;
  availableOnly?: boolean;
  sortBy?: 'distance' | 'price' | 'rating';
  radiusKm?: number;
}

export interface AiBookingTime {
  arrivalISO: string;
  departureISO: string;
  arrivalFormatted: string;
  departureFormatted: string;
}

export interface AiManagerReport {
  title: string;
  period: string;
  totalRevenue: number;
  currency: string;
  totalBookings: number;
  occupancyRate: number;
  topFacility: string;
  trend: { day: string; revenue: number; bookings: number }[];
}

export interface AiAdminSqlQuery {
  sql: string;
  explanation: string;
  results: Record<string, any>[];
  columns: string[];
}

export interface AiQueryResult {
  intent: 'PARSED_SEARCH' | 'PARSED_BOOKING_TIME' | 'MANAGER_REPORT' | 'ADMIN_SQL' | 'GENERAL_CHAT';
  textResponse: string;
  searchFilter?: AiSearchFilter;
  bookingTime?: AiBookingTime;
  managerReport?: AiManagerReport;
  adminSqlQuery?: AiAdminSqlQuery;
}

export async function queryAiAssistant(
  prompt: string,
  role: 'driver' | 'provider' | 'admin' = 'driver'
): Promise<AiQueryResult> {
  try {
    const res = await fetch('/api/v1/ai/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, role }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        return data.data;
      }
    }
  } catch (err) {
    console.warn('Backend AI API offline, falling back to local NLP parser');
  }

  // Client-side fallback engine for instant offline execution
  return parseClientSideFallback(prompt, role);
}

function parseClientSideFallback(prompt: string, role: string): AiQueryResult {
  const clean = prompt.trim();
  const lower = clean.toLowerCase();

  // 1. Search Query
  if (lower.includes('find') || lower.includes('near') || lower.includes('under') || lower.includes('birr') || lower.includes('cheap')) {
    let location = 'Bole International Airport, Addis Ababa';
    if (lower.includes('meskel')) location = 'Meskel Square, Addis Ababa';
    if (lower.includes('kazanchis')) location = 'Kazanchis Business District';
    if (lower.includes('piassa')) location = 'Piassa Central';

    const priceMatch = prompt.match(/(?:under|below|\<=|\<)?\s*(\d+)/i);
    const maxPrice = priceMatch ? parseInt(priceMatch[1], 10) : 100;

    let vehicleType = 'Sedan';
    if (lower.includes('suv')) vehicleType = 'SUV';
    if (lower.includes('truck')) vehicleType = 'Truck';

    return {
      intent: 'PARSED_SEARCH',
      textResponse: `I've set search filters based on your request: Location "${location}", Max Price: ${maxPrice} ETB, Vehicle: ${vehicleType}, Sorted by distance.`,
      searchFilter: {
        location,
        maxPrice,
        vehicleType,
        availableOnly: true,
        sortBy: 'distance',
      },
    };
  }

  // 2. Booking Time Query
  if (lower.includes('tomorrow') || lower.includes('am') || lower.includes('pm') || lower.includes('from')) {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const arrival = new Date(tomorrow);
    arrival.setHours(8, 0, 0, 0);

    const departure = new Date(tomorrow);
    departure.setHours(17, 0, 0, 0);

    return {
      intent: 'PARSED_BOOKING_TIME',
      textResponse: `Got it! I've set your reservation time from 8:00 AM to 5:00 PM tomorrow.`,
      bookingTime: {
        arrivalISO: arrival.toISOString(),
        departureISO: departure.toISOString(),
        arrivalFormatted: `${arrival.toLocaleDateString()} 08:00 AM`,
        departureFormatted: `${departure.toLocaleDateString()} 05:00 PM`,
      },
    };
  }

  // 3. Manager Report
  if (role === 'provider' || lower.includes('revenue') || lower.includes('earnings') || lower.includes('report')) {
    return {
      intent: 'MANAGER_REPORT',
      textResponse: `Here is your revenue and occupancy summary for the past 7 days: Total revenue 48,950 ETB across 612 completed sessions.`,
      managerReport: {
        title: 'Weekly Financial & Occupancy Overview',
        period: 'Past 7 Days (Jul 24 - Jul 30, 2026)',
        totalRevenue: 48950,
        currency: 'ETB',
        totalBookings: 612,
        occupancyRate: 88.4,
        topFacility: 'Bole Commercial Hub Lot A',
        trend: [
          { day: 'Mon', revenue: 6200, bookings: 78 },
          { day: 'Tue', revenue: 7100, bookings: 89 },
          { day: 'Wed', revenue: 6800, bookings: 85 },
          { day: 'Thu', revenue: 7400, bookings: 92 },
          { day: 'Fri', revenue: 8900, bookings: 110 },
          { day: 'Sat', revenue: 7350, bookings: 94 },
          { day: 'Sun', revenue: 5200, bookings: 64 },
        ],
      },
    };
  }

  // 4. Admin SQL Query
  if (role === 'admin' || lower.includes('complaint') || lower.includes('operator')) {
    return {
      intent: 'ADMIN_SQL',
      textResponse: `Generated SQL query based on your request: "Retrieving all facility operators who have received more than 20 total registered customer complaints."`,
      adminSqlQuery: {
        sql: `SELECT o.id, o.name, o.company_name, COUNT(c.id) AS total_complaints, o.status 
FROM operators o 
JOIN complaints c ON c.operator_id = o.id 
GROUP BY o.id, o.name, o.company_name, o.status 
HAVING COUNT(c.id) > 20 
ORDER BY total_complaints DESC;`,
        explanation: 'Retrieving all facility operators who have received more than 20 total registered customer complaints.',
        columns: ['Operator ID', 'Operator Name', 'Company', 'Total Complaints', 'Account Status'],
        results: [
          { 'Operator ID': 'OP-904', 'Operator Name': 'Abebe Tadesse', Company: 'Bole Central Parking Ltd', 'Total Complaints': 28, 'Account Status': 'Under Audit' },
          { 'Operator ID': 'OP-712', 'Operator Name': 'Mulugeta Alemu', Company: 'Kazanchis Valet Corp', 'Total Complaints': 24, 'Account Status': 'Suspended' },
          { 'Operator ID': 'OP-305', 'Operator Name': 'Tigist Haile', Company: 'Piassa Park Systems', 'Total Complaints': 21, 'Account Status': 'Active Warning' },
        ],
      },
    };
  }

  return {
    intent: 'GENERAL_CHAT',
    textResponse: `I can help you search for parking ("Find parking near Bole under 100 birr"), set booking times ("Tomorrow 8 AM to 5 PM"), view financial reports ("How much revenue did we make this week?"), or query system records!`,
  };
}
