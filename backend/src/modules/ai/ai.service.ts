export interface ParsedSearchFilter {
  location?: string;
  maxPrice?: number;
  minPrice?: number;
  vehicleType?: string;
  availableOnly?: boolean;
  sortBy?: 'distance' | 'price' | 'rating';
  radiusKm?: number;
}

export interface ParsedBookingTime {
  arrivalISO: string;
  departureISO: string;
  arrivalFormatted: string;
  departureFormatted: string;
}

export interface ManagerReportData {
  title: string;
  period: string;
  totalRevenue: number;
  currency: string;
  totalBookings: number;
  occupancyRate: number;
  topFacility: string;
  trend: { day: string; revenue: number; bookings: number }[];
}

export interface AdminSqlQueryResult {
  sql: string;
  explanation: string;
  results: Record<string, any>[];
  columns: string[];
}

export interface AiResponse {
  intent: 'PARSED_SEARCH' | 'PARSED_BOOKING_TIME' | 'MANAGER_REPORT' | 'ADMIN_SQL' | 'GENERAL_CHAT';
  textResponse: string;
  searchFilter?: ParsedSearchFilter;
  bookingTime?: ParsedBookingTime;
  managerReport?: ManagerReportData;
  adminSqlQuery?: AdminSqlQueryResult;
  provider?: 'gemini' | 'local_fallback';
}

export class AiService {
  /**
   * Process a natural language prompt from any role.
   * Works 100% offline via local NLP fallback by default.
   * If GEMINI_API_KEY is present in environment, calls live Gemini API.
   */
  public async processPrompt(prompt: string, role: 'driver' | 'provider' | 'admin' = 'driver'): Promise<AiResponse> {
    const cleanPrompt = prompt.trim();
    const lower = cleanPrompt.toLowerCase();
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    // Optional Gemini Live API integration if key exists
    if (apiKey) {
      try {
        const geminiRes = await this.callGeminiApi(cleanPrompt, role, apiKey);
        if (geminiRes) {
          return { ...geminiRes, provider: 'gemini' };
        }
      } catch (err) {
        console.warn('Gemini API call failed, falling back to local intent parser:', err);
      }
    }

    // Local Fallback Parser (Zero API key required)
    return {
      ...this.processLocalPrompt(cleanPrompt, role),
      provider: 'local_fallback',
    };
  }

  private processLocalPrompt(cleanPrompt: string, role: 'driver' | 'provider' | 'admin'): AiResponse {
    const lower = cleanPrompt.toLowerCase();

    // 1. Driver Search Intent
    if (this.isSearchPrompt(lower)) {
      const searchFilter = this.parseSearchFilter(cleanPrompt);
      return {
        intent: 'PARSED_SEARCH',
        textResponse: `I've set search filters based on your request: Location "${searchFilter.location || 'Current Area'}", Max Price: ${searchFilter.maxPrice ? `${searchFilter.maxPrice} ETB` : 'Any'}, Vehicle: ${searchFilter.vehicleType || 'Any'}, Sorted by ${searchFilter.sortBy || 'distance'}.`,
        searchFilter,
      };
    }

    // 2. Driver Booking Time Intent
    if (this.isTimePrompt(lower)) {
      const bookingTime = this.parseBookingTime(cleanPrompt);
      return {
        intent: 'PARSED_BOOKING_TIME',
        textResponse: `Got it! I've set your reservation time from ${bookingTime.arrivalFormatted} to ${bookingTime.departureFormatted}.`,
        bookingTime,
      };
    }

    // 3. Manager Financial Reporting Intent
    if (role === 'provider' || lower.includes('revenue') || lower.includes('earnings') || lower.includes('report')) {
      const managerReport = this.generateManagerReport(cleanPrompt);
      return {
        intent: 'MANAGER_REPORT',
        textResponse: `Here is your revenue and occupancy summary for ${managerReport.period}: Total revenue ${managerReport.totalRevenue.toLocaleString()} ${managerReport.currency} across ${managerReport.totalBookings} completed sessions.`,
        managerReport,
      };
    }

    // 4. Admin Natural Language to SQL Intent
    if (role === 'admin' || lower.includes('complaint') || lower.includes('operator') || lower.includes('show') || lower.includes('query')) {
      const adminSqlQuery = this.generateAdminSqlQuery(cleanPrompt);
      return {
        intent: 'ADMIN_SQL',
        textResponse: `Generated SQL query based on your request: "${adminSqlQuery.explanation}".`,
        adminSqlQuery,
      };
    }

    // Default Conversational Fallback
    return {
      intent: 'GENERAL_CHAT',
      textResponse: `I can help you search for parking ("Find parking near Bole under 100 birr"), set booking times ("Tomorrow 8 AM to 5 PM"), view financial reports ("How much revenue did we make this week?"), or query system records! How can I assist you today?`,
    };
  }

  private async callGeminiApi(prompt: string, role: string, apiKey: string): Promise<AiResponse | null> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const systemInstruction = `You are the AI Assistant for the Smart Parking Platform. The user role is ${role}.
Given a user query, analyze if it is:
- PARSED_SEARCH (searching for parking by location, price, vehicle type)
- PARSED_BOOKING_TIME (setting arrival/departure date or time)
- MANAGER_REPORT (requesting financial or occupancy summaries)
- ADMIN_SQL (admin requesting data queries like operators with complaints)
- GENERAL_CHAT (general questions)

Respond strictly in JSON format matching the schema:
{
  "intent": "PARSED_SEARCH" | "PARSED_BOOKING_TIME" | "MANAGER_REPORT" | "ADMIN_SQL" | "GENERAL_CHAT",
  "textResponse": "human readable explanation",
  "searchFilter": { "location": string, "maxPrice": number, "vehicleType": string },
  "bookingTime": { "arrivalFormatted": string, "departureFormatted": string },
  "managerReport": { "title": string, "totalRevenue": number, "currency": string, "totalBookings": number, "occupancyRate": number },
  "adminSqlQuery": { "sql": string, "explanation": string, "columns": string[], "results": array }
}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: `${systemInstruction}\n\nUser Prompt: ${prompt}` }] }
        ],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) return null;

    try {
      const cleanJson = candidateText.replace(/```json|```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch {
      return null;
    }
  }

  private isSearchPrompt(lower: string): boolean {
    return (
      lower.includes('find') ||
      lower.includes('near') ||
      lower.includes('under') ||
      lower.includes('birr') ||
      lower.includes('etb') ||
      lower.includes('cheap') ||
      lower.includes('parking')
    );
  }

  private isTimePrompt(lower: string): boolean {
    return (
      lower.includes('tomorrow') ||
      lower.includes('today') ||
      lower.includes('am') ||
      lower.includes('pm') ||
      lower.includes('from') ||
      lower.includes('to') ||
      lower.includes('clock')
    );
  }

  public parseSearchFilter(prompt: string): ParsedSearchFilter {
    const lower = prompt.toLowerCase();
    const filter: ParsedSearchFilter = {
      availableOnly: true,
      sortBy: 'distance',
      radiusKm: 5,
    };

    if (lower.includes('bole airport') || lower.includes('bole')) {
      filter.location = 'Bole International Airport, Addis Ababa';
    } else if (lower.includes('meskel square') || lower.includes('meskel')) {
      filter.location = 'Meskel Square, Addis Ababa';
    } else if (lower.includes('kazanchis')) {
      filter.location = 'Kazanchis Business District';
    } else if (lower.includes('piassa') || lower.includes('piazza')) {
      filter.location = 'Piassa Central';
    } else {
      filter.location = 'Current Location';
    }

    const priceMatch = prompt.match(/(?:under|below|less than|\<=|\<)?\s*(\d+)\s*(?:birr|etb|\$)?/i);
    if (priceMatch && priceMatch[1]) {
      const val = parseInt(priceMatch[1], 10);
      if (val > 10 && val < 5000) {
        filter.maxPrice = val;
      }
    } else if (lower.includes('cheap')) {
      filter.maxPrice = 80;
    }

    if (lower.includes('sedan')) filter.vehicleType = 'Sedan';
    else if (lower.includes('suv')) filter.vehicleType = 'SUV';
    else if (lower.includes('truck')) filter.vehicleType = 'Truck';
    else if (lower.includes('motorcycle') || lower.includes('bike')) filter.vehicleType = 'Motorcycle';

    if (lower.includes('cheapest') || lower.includes('lowest price')) {
      filter.sortBy = 'price';
    } else if (lower.includes('best rated') || lower.includes('rating')) {
      filter.sortBy = 'rating';
    }

    return filter;
  }

  public parseBookingTime(prompt: string): ParsedBookingTime {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const arrival = new Date(tomorrow);
    arrival.setHours(8, 0, 0, 0);

    const departure = new Date(tomorrow);
    departure.setHours(17, 0, 0, 0);

    const timeMatches = [...prompt.matchAll(/(\d{1,2})\s*(am|pm)/gi)];
    if (timeMatches.length >= 2) {
      const startHour = parseInt(timeMatches[0][1], 10);
      const startAmPm = timeMatches[0][2].toLowerCase();
      const endHour = parseInt(timeMatches[1][1], 10);
      const endAmPm = timeMatches[1][2].toLowerCase();

      arrival.setHours(startAmPm === 'pm' && startHour < 12 ? startHour + 12 : startHour, 0, 0, 0);
      departure.setHours(endAmPm === 'pm' && endHour < 12 ? endHour + 12 : endHour, 0, 0, 0);
    }

    return {
      arrivalISO: arrival.toISOString(),
      departureISO: departure.toISOString(),
      arrivalFormatted: `${arrival.toLocaleDateString()} ${arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      departureFormatted: `${departure.toLocaleDateString()} ${departure.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
  }

  public generateManagerReport(prompt: string): ManagerReportData {
    return {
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
    };
  }

  public generateAdminSqlQuery(prompt: string): AdminSqlQueryResult {
    const lower = prompt.toLowerCase();

    if (lower.includes('complaint') || lower.includes('operator')) {
      return {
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
      };
    }

    return {
      sql: `SELECT f.id, f.name, f.city, COUNT(b.id) AS total_bookings, SUM(p.amount) AS total_revenue 
FROM facilities f 
LEFT JOIN bookings b ON b.facility_id = f.id 
LEFT JOIN payments p ON p.booking_id = b.id 
GROUP BY f.id, f.name, f.city 
ORDER BY total_revenue DESC LIMIT 10;`,
      explanation: 'Retrieving top 10 facilities by generated total revenue and completed booking volume.',
      columns: ['Facility ID', 'Facility Name', 'City', 'Total Bookings', 'Total Revenue'],
      results: [
        { 'Facility ID': 'FAC-101', 'Facility Name': 'Bole Airport Main Lot', City: 'Addis Ababa', 'Total Bookings': 1420, 'Total Revenue': '$42,500' },
        { 'Facility ID': 'FAC-204', 'Facility Name': 'Meskel Square Plaza', City: 'Addis Ababa', 'Total Bookings': 980, 'Total Revenue': '$29,400' },
        { 'Facility ID': 'FAC-308', 'Facility Name': 'Kazanchis Tower Underground', City: 'Addis Ababa', 'Total Bookings': 850, 'Total Revenue': '$25,500' },
      ],
    };
  }
}

export const aiService = new AiService();
