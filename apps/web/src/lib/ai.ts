import { apiFetch } from './api';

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
  provider?: 'gemini' | 'local_semantic_nlp';
}

export async function queryAiAssistant(
  prompt: string,
  role: 'driver' | 'provider' | 'admin' = 'driver'
): Promise<AiQueryResult> {
  // Goes through apiFetch (api.ts) so it hits the backend (NEXT_PUBLIC_API_URL,
  // defaults to localhost:4000/api) instead of resolving against this Next.js
  // origin, which has no /api/v1/ai/query route of its own. No login is required -
  // the route uses optionalAuth - so this always reaches the real backend; only a
  // genuine network failure (offline, backend down) falls through to the client parser.
  const data = await apiFetch<{ success: boolean; data: AiQueryResult }>('/v1/ai/query', {
    method: 'POST',
    body: JSON.stringify({ prompt, role }),
  });

  return data.data;
}

/**
 * Used only when the backend is genuinely unreachable (offline, network error) - apiFetch
 * throws before this module gets a chance to call it, so callers must catch and decide
 * whether to show this "offline" result or a plain error. It deliberately does NOT cover
 * MANAGER_REPORT or ADMIN_SQL: those need real database figures, and fabricating revenue
 * numbers or SQL results while offline is exactly the "Live"-badged fake data bug this was
 * rewritten to stop. Search-filter parsing is a reasonable thing to guess locally since
 * it's just pre-filling a form the driver can still edit themselves.
 */
export function offlineFallback(prompt: string, role: string): AiQueryResult {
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

  // 3. Manager report / admin queries need the real database and can't be answered
  // offline - no fabricated revenue figures or fake operator names here anymore.
  if (
    role === 'provider' ||
    role === 'admin' ||
    lower.includes('revenue') ||
    lower.includes('earnings') ||
    lower.includes('report') ||
    lower.includes('complaint') ||
    lower.includes('operator')
  ) {
    return {
      intent: 'GENERAL_CHAT',
      textResponse: "I'm offline right now, so I can't pull real financial or operator data - reconnect and try again.",
    };
  }

  return {
    intent: 'GENERAL_CHAT',
    textResponse: `I'm offline right now. Once reconnected I can help you search for parking ("Find parking near Bole under 100 birr"), set booking times ("Tomorrow 8 AM to 5 PM"), view financial reports, or query system records!`,
  };
}
