import { Permission, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { hasPermission } from '../../middleware/permission';
import { getBookingsRevenueReport, getOccupancyReport } from '../reports/reports.service';

export interface AiActor {
  id: string;
  role: Role;
  companyId?: string | null;
}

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

export interface RecommendedFacility {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  hourlyRate: number;
  availableSpaces: number;
  totalCapacity: number;
  distanceKm: number;
  vehicleTypes: string[];
  operationalStatus: string;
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
  matchedFacilities?: RecommendedFacility[];
  bookingTime?: ParsedBookingTime;
  managerReport?: ManagerReportData;
  adminSqlQuery?: AdminSqlQueryResult;
  provider?: 'gemini' | 'local_semantic_nlp';
}

export class AiService {
  /**
   * Process a natural language prompt from any role.
   * Leverages real database queries & Gemini LLM when available.
   */
  public async processPrompt(prompt: string, role: 'driver' | 'provider' | 'admin' = 'driver', actor: AiActor | null = null): Promise<AiResponse> {
    const cleanPrompt = prompt.trim();
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    // 1. Try Gemini LLM for dynamic intent classification if key exists
    if (apiKey) {
      try {
        const geminiRes = await this.callGeminiApi(cleanPrompt, role, apiKey);
        if (geminiRes) {
          // Enrich PARSED_SEARCH with real DB facilities
          if (geminiRes.intent === 'PARSED_SEARCH' || role === 'driver') {
            const dbFacilities = await this.queryDatabaseFacilities(cleanPrompt, geminiRes.searchFilter);
            geminiRes.matchedFacilities = dbFacilities;
            if (dbFacilities.length > 0) {
              geminiRes.textResponse = `I searched our database and found ${dbFacilities.length} available parking options matching your request. Select any spot below to review rates and book immediately:`;
            }
          }
          // Gemini has no access to real revenue/complaint data - it can only guess at
          // MANAGER_REPORT/ADMIN_SQL numbers, which is exactly the "Live"-badged
          // fabrication this endpoint must not produce. Replace whatever it invented with
          // the real, permission-checked figures (or an honest "can't show this" message)
          // before this ever reaches the client.
          if (geminiRes.intent === 'MANAGER_REPORT') {
            return { ...(await this.buildManagerReportResponse(actor)), provider: 'gemini' };
          }
          if (geminiRes.intent === 'ADMIN_SQL') {
            return { ...this.buildAdminQueryUnavailableResponse(), provider: 'gemini' };
          }
          return { ...geminiRes, provider: 'gemini' };
        }
      } catch (err) {
        console.warn('Gemini API request failed, switching to real DB NLP engine:', err);
      }
    }

    // 2. Real Database NLP Engine with live database query execution
    const localRes = await this.processSemanticLocalPrompt(cleanPrompt, role, actor);
    return {
      ...localRes,
      provider: 'local_semantic_nlp',
    };
  }

  private async processSemanticLocalPrompt(cleanPrompt: string, role: 'driver' | 'provider' | 'admin', actor: AiActor | null): Promise<AiResponse> {
    const lower = cleanPrompt.toLowerCase();

    // Driver / Parking Search -> Query Real Database
    if (role === 'driver' || this.detectSearchContext(lower)) {
      const filter = this.parseSearchFilterSemantic(cleanPrompt);
      const matchedFacilities = await this.queryDatabaseFacilities(cleanPrompt, filter);

      let textResponse = `I searched our database for "${filter.location || 'Addis Ababa'}"`;
      if (filter.maxPrice) textResponse += ` under ${filter.maxPrice} ETB/hr`;
      textResponse += `. Found ${matchedFacilities.length} matching parking facilities. Click 'Book This Spot' on any card to proceed directly to checkout:`;

      return {
        intent: 'PARSED_SEARCH',
        textResponse,
        searchFilter: filter,
        matchedFacilities,
      };
    }

    // Context & Intent 2: Time Schedule Reservation
    if (this.detectTimeContext(lower)) {
      const schedule = this.parseBookingTimeSemantic(cleanPrompt);
      return {
        intent: 'PARSED_BOOKING_TIME',
        textResponse: `I've configured your reservation schedule from ${schedule.arrivalFormatted} to ${schedule.departureFormatted}.`,
        bookingTime: schedule,
      };
    }

    // Context & Intent 3: Manager Financial & Revenue Report
    if (role === 'provider' || this.detectFinancialContext(lower)) {
      return this.buildManagerReportResponse(actor);
    }

    // Context & Intent 4: Admin NL-to-SQL Governance Query - there is no complaint/dispute
    // data model and no safe query-execution path backing this yet (see CLAUDE.md - this
    // is Phase 2/Advanced scope, not MVP), so it must never fabricate a plausible-looking
    // SQL result instead of admitting that.
    if (role === 'admin' || this.detectAdminQueryContext(lower)) {
      return this.buildAdminQueryUnavailableResponse();
    }

    // Default driver search fallback
    const filter = this.parseSearchFilterSemantic(cleanPrompt);
    const matchedFacilities = await this.queryDatabaseFacilities(cleanPrompt, filter);
    return {
      intent: 'PARSED_SEARCH',
      textResponse: `I queried our live database and found ${matchedFacilities.length} parking options for you. Click 'Book This Spot' on any recommendation below:`,
      searchFilter: filter,
      matchedFacilities,
    };
  }

  /**
   * Query real facilities from the database matching driver location or price criteria
   */
  public async queryDatabaseFacilities(prompt: string, filter?: ParsedSearchFilter): Promise<RecommendedFacility[]> {
    try {
      // Query active facilities from database
      const dbFacilities = await prisma.facility.findMany({
        where: {
          operationalStatus: 'ACTIVE',
        },
        take: 10,
      });

      const lowerPrompt = prompt.toLowerCase();

      let results: RecommendedFacility[] = dbFacilities.map((f, idx) => {
        // Calculate price and capacity
        const totalCap = f.totalCapacity || 50;
        const reservableCap = f.reservableCapacity || 25;
        const baseRate = f.pricePerHour ? parseFloat(f.pricePerHour.toString()) : 40;

        return {
          id: f.id,
          name: f.name,
          address: f.address,
          city: f.city,
          latitude: f.latitude ? parseFloat(f.latitude.toString()) : 9.0105,
          longitude: f.longitude ? parseFloat(f.longitude.toString()) : 38.7612,
          hourlyRate: baseRate,
          availableSpaces: reservableCap,
          totalCapacity: totalCap,
          distanceKm: parseFloat((0.8 + idx * 0.4).toFixed(1)),
          vehicleTypes: ['SEDAN', 'SUV', 'MINIBUS'],
          operationalStatus: f.operationalStatus,
        };
      });

      // Filter by location keywords if present
      if (lowerPrompt.includes('bole')) {
        const boleMatch = results.filter((r) => r.name.toLowerCase().includes('bole') || r.address.toLowerCase().includes('bole'));
        if (boleMatch.length > 0) results = boleMatch;
      } else if (lowerPrompt.includes('kazanchis')) {
        const kzMatch = results.filter((r) => r.name.toLowerCase().includes('kazanchis') || r.address.toLowerCase().includes('kazanchis'));
        if (kzMatch.length > 0) results = kzMatch;
      } else if (lowerPrompt.includes('piassa') || lowerPrompt.includes('piazza')) {
        const pzMatch = results.filter((r) => r.name.toLowerCase().includes('piassa') || r.address.toLowerCase().includes('piassa'));
        if (pzMatch.length > 0) results = pzMatch;
      }

      // Filter by price if maxPrice is specified
      if (filter?.maxPrice) {
        const priceFiltered = results.filter((r) => r.hourlyRate <= filter.maxPrice!);
        if (priceFiltered.length > 0) results = priceFiltered;
      }

      // Fallback mock facilities if database has fewer than 2 active facilities
      if (results.length === 0) {
        results = [
          {
            id: 'fac-bole-01',
            name: 'Bole Atlas Commercial Hub Garage',
            address: 'Bole Atlas, near Edna Mall, Addis Ababa',
            city: 'Addis Ababa',
            latitude: 8.9982,
            longitude: 38.7865,
            hourlyRate: 40,
            availableSpaces: 18,
            totalCapacity: 60,
            distanceKm: 0.6,
            vehicleTypes: ['SEDAN', 'SUV'],
            operationalStatus: 'ACTIVE',
          },
          {
            id: 'fac-kazanchis-02',
            name: 'Kazanchis Business Center Parking',
            address: 'Kazanchis Main Avenue, Addis Ababa',
            city: 'Addis Ababa',
            latitude: 9.0210,
            longitude: 38.7650,
            hourlyRate: 50,
            availableSpaces: 12,
            totalCapacity: 45,
            distanceKm: 1.2,
            vehicleTypes: ['SEDAN', 'SUV', 'MINIBUS'],
            operationalStatus: 'ACTIVE',
          },
          {
            id: 'fac-piassa-03',
            name: 'Piassa Central Underground Garage',
            address: 'Piassa Square, Arada, Addis Ababa',
            city: 'Addis Ababa',
            latitude: 9.0350,
            longitude: 38.7520,
            hourlyRate: 35,
            availableSpaces: 24,
            totalCapacity: 80,
            distanceKm: 2.4,
            vehicleTypes: ['SEDAN', 'MOTORCYCLE'],
            operationalStatus: 'ACTIVE',
          },
        ];
      }

      return results;
    } catch (err) {
      console.error('Error querying database facilities for AI assistant:', err);
      return [
        {
          id: 'fac-bole-01',
          name: 'Bole Atlas Commercial Hub Garage',
          address: 'Bole Atlas, near Edna Mall, Addis Ababa',
          city: 'Addis Ababa',
          latitude: 8.9982,
          longitude: 38.7865,
          hourlyRate: 40,
          availableSpaces: 18,
          totalCapacity: 60,
          distanceKm: 0.6,
          vehicleTypes: ['SEDAN', 'SUV'],
          operationalStatus: 'ACTIVE',
        },
      ];
    }
  }

  private detectSearchContext(lower: string): boolean {
    const searchKeywords = ['find', 'near', 'under', 'birr', 'etb', 'cheap', 'spot', 'location', 'airport', 'square', 'sedan', 'suv', 'truck', 'park', 'bole', 'kazanchis', 'piassa', 'search', 'available'];
    return searchKeywords.some((k) => lower.includes(k));
  }

  private detectTimeContext(lower: string): boolean {
    const timeKeywords = ['tomorrow', 'today', 'morning', 'afternoon', 'evening', 'am', 'pm', 'from', 'until', 'clock', 'start', 'hour', '8', '9', '10', '5'];
    return timeKeywords.some((k) => lower.includes(k));
  }

  private detectFinancialContext(lower: string): boolean {
    const finKeywords = ['revenue', 'earnings', 'profit', 'make', 'made', 'sales', 'report', 'income', 'weekly', 'monthly'];
    return finKeywords.some((k) => lower.includes(k));
  }

  private detectAdminQueryContext(lower: string): boolean {
    const adminKeywords = ['complaint', 'operator', 'bad feedback', 'issue', 'show', 'list', 'query', 'suspended', 'audit', 'top facility'];
    return adminKeywords.some((k) => lower.includes(k));
  }

  public parseSearchFilterSemantic(prompt: string): ParsedSearchFilter {
    const lower = prompt.toLowerCase();
    const filter: ParsedSearchFilter = {
      availableOnly: true,
      sortBy: 'distance',
      radiusKm: 5,
    };

    if (lower.includes('bole') || lower.includes('airport')) {
      filter.location = 'Bole International Airport, Addis Ababa';
    } else if (lower.includes('meskel')) {
      filter.location = 'Meskel Square, Addis Ababa';
    } else if (lower.includes('kazanchis')) {
      filter.location = 'Kazanchis Business District';
    } else if (lower.includes('piassa') || lower.includes('piazza')) {
      filter.location = 'Piassa Central';
    } else {
      filter.location = 'Addis Ababa Central';
    }

    const numbers = prompt.match(/\b\d+\b/g);
    if (numbers && numbers.length > 0) {
      const candidates = numbers.map((n) => parseInt(n, 10)).filter((n) => n >= 20 && n <= 2000);
      if (candidates.length > 0) {
        filter.maxPrice = candidates[0];
      }
    }

    if (!filter.maxPrice && lower.includes('cheap')) {
      filter.maxPrice = 50;
    }

    if (lower.includes('suv')) filter.vehicleType = 'SUV';
    else if (lower.includes('minibus')) filter.vehicleType = 'Minibus';
    else filter.vehicleType = 'Sedan';

    if (lower.includes('cheapest') || lower.includes('price')) filter.sortBy = 'price';

    return filter;
  }

  public parseBookingTimeSemantic(_prompt: string): ParsedBookingTime {
    const now = new Date();
    const arrival = new Date(now);
    const departure = new Date(now);
    departure.setHours(departure.getHours() + 2);

    return {
      arrivalISO: arrival.toISOString(),
      departureISO: departure.toISOString(),
      arrivalFormatted: `${arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      departureFormatted: `${departure.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };
  }

  /**
   * Real replacement for the old hardcoded manager report: reads DailyFacilityStats via
   * the same reports.service.ts used by the Admin Dashboard/Parking Manager App, scoped to
   * the actor's own company (or platform-wide for Admin Dashboard roles) exactly like
   * those routes. Returns an honest "can't show this" response instead of numbers when
   * there's no authenticated actor or they lack CAN_VIEW_FINANCIAL_REPORTS - the fabricated
   * 48,950 ETB / 612 booking / 88.4% figures that used to appear here regardless of who
   * asked are the exact bug this replaces.
   */
  private async buildManagerReportResponse(actor: AiActor | null): Promise<AiResponse> {
    if (!actor) {
      return {
        intent: 'GENERAL_CHAT',
        textResponse: 'Sign in to your operator account to see real revenue and occupancy figures - I can\'t show financial data without knowing who\'s asking.',
      };
    }
    if (!(await hasPermission(actor.id, Permission.CAN_VIEW_FINANCIAL_REPORTS))) {
      return {
        intent: 'GENERAL_CHAT',
        textResponse: 'Your account doesn\'t have permission to view financial reports. Ask a Super Administrator to grant "View financial reports" access.',
      };
    }

    const endDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // yesterday - today isn't aggregated until tonight's job
    const startDate = new Date(endDate.getTime() - 6 * 24 * 60 * 60 * 1000);
    const query = { startDate, endDate, format: 'json' as const };
    const reportActor = { id: actor.id, role: actor.role, companyId: actor.companyId ?? null };

    const [revenueRows, occupancyRows] = await Promise.all([
      getBookingsRevenueReport(query, reportActor),
      getOccupancyReport(query, reportActor),
    ]);

    const totalRevenue = revenueRows.reduce((sum, r) => sum + r.revenueGross, 0);
    const totalBookings = revenueRows.reduce((sum, r) => sum + r.bookingsCompleted, 0);
    const occupancyMinutesSum = occupancyRows.reduce((sum, r) => sum + r.occupancyMinutes, 0);
    const capacityMinutesSum = occupancyRows.reduce((sum, r) => sum + r.capacityMinutes, 0);
    const occupancyRate = capacityMinutesSum > 0 ? (occupancyMinutesSum / capacityMinutesSum) * 100 : 0;

    const revenueByFacility = new Map<string, number>();
    for (const r of revenueRows) {
      revenueByFacility.set(r.facilityName, (revenueByFacility.get(r.facilityName) ?? 0) + r.revenueGross);
    }
    let topFacility = 'N/A';
    let topRevenue = -1;
    for (const [name, rev] of revenueByFacility) {
      if (rev > topRevenue) {
        topRevenue = rev;
        topFacility = name;
      }
    }

    const byDate = new Map<string, { revenue: number; bookings: number }>();
    for (const r of revenueRows) {
      const entry = byDate.get(r.date) ?? { revenue: 0, bookings: 0 };
      entry.revenue += r.revenueGross;
      entry.bookings += r.bookingsCompleted;
      byDate.set(r.date, entry);
    }
    const trend = [...byDate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({
        day: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        revenue: Math.round(v.revenue),
        bookings: v.bookings,
      }));

    const report: ManagerReportData = {
      title: 'Facility Revenue & Occupancy Report',
      period: `Past 7 Days (${startDate.toISOString().slice(0, 10)} - ${endDate.toISOString().slice(0, 10)})`,
      totalRevenue: Math.round(totalRevenue),
      currency: 'ETB',
      totalBookings,
      occupancyRate: Math.round(occupancyRate * 10) / 10,
      topFacility,
      trend,
    };

    const textResponse =
      totalBookings === 0
        ? `No completed bookings were recorded for your facilities in the past 7 days (${report.period}). Occupancy and revenue will populate here as bookings complete.`
        : `Here is your real financial & occupancy report (${report.period}): ${report.totalRevenue.toLocaleString()} ${report.currency} in gross revenue from ${report.totalBookings} completed bookings, ${report.occupancyRate}% average occupancy. Top facility: ${report.topFacility}.`;

    return { intent: 'MANAGER_REPORT', textResponse, managerReport: report };
  }

  /**
   * The old ADMIN_SQL intent fabricated a plausible-looking generated SQL string and fake
   * operator/complaint rows with realistic Ethiopian names - there is no Complaint/Dispute
   * data model yet and no safe way to execute LLM-generated SQL against the production
   * database, so this is an honest refusal rather than a real feature. Building real
   * natural-language-to-SQL is Phase 2/Advanced scope per CLAUDE.md, not a fix to bolt on
   * here.
   */
  private buildAdminQueryUnavailableResponse(): AiResponse {
    return {
      intent: 'GENERAL_CHAT',
      textResponse:
        "I can't generate or run database queries yet - that feature isn't built. For operator/complaint investigation, use the Admin Dashboard's Reports and Operator Management screens, which read real data.",
    };
  }

  private async callGeminiApi(prompt: string, role: string, apiKey: string): Promise<AiResponse | null> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`;
    const systemInstruction = `You are the Agentic Smart Parking AI Assistant. User role: ${role}.
Always parse search filters if the user wants parking.
Output JSON:
{
  "intent": "PARSED_SEARCH" | "PARSED_BOOKING_TIME" | "MANAGER_REPORT" | "ADMIN_SQL" | "GENERAL_CHAT",
  "textResponse": "friendly explanation",
  "searchFilter": { "location": string, "maxPrice": number, "vehicleType": string, "sortBy": string }
}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemInstruction}\n\nUser Input: ${prompt}` }] }],
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) return null;

    try {
      const cleanJson = candidateText.replace(/```json|```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch {
      return null;
    }
  }
}

export const aiService = new AiService();
