import { Request } from 'express';
import { searchFacilities } from '../facilities/facilities.service';
import { getFacilityPriceQuote } from '../pricing/pricing.service';
import { getFacilityCapacity } from '../capacity/capacity.service';
import { listDriverVehicles } from '../vehicles/vehicles.service';
import { createBooking } from '../bookings/bookings.service';
import { createBookingSchema } from '../bookings/bookings.schemas';

export interface DriverChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface FacilitySummary {
  id: string;
  name: string;
  address: string;
  city: string;
  landmarks: string | null;
  distanceKm: number | null;
  pricePerHour: number;
  availableSpaces: number;
  amenities: {
    isCovered: boolean;
    hasSecurityGuard: boolean;
    hasCctv: boolean;
    allowsOvernight: boolean;
    isAccessible: boolean;
  };
}

export interface BookingSummary {
  id: string;
  bookingNumber: string;
  status: string;
  facilityId: string;
  facilityName: string;
  vehiclePlate: string;
  startTime: string;
  endTime: string;
  total: string;
  holdExpiresAt: string | null;
}

export interface DriverAgentTurnResult {
  textResponse: string;
  matchedFacilities?: FacilitySummary[];
  booking?: BookingSummary;
}

const GEMINI_MODEL = 'gemini-flash-latest';
const MAX_TOOL_ITERATIONS = 6;

const VEHICLE_TYPES = ['MOTORCYCLE', 'SMALL_CAR', 'SEDAN', 'SUV', 'MINIBUS', 'DELIVERY'];

const SYSTEM_INSTRUCTION = `You are the ParkSpot Driver Assistant, the in-app AI concierge for a verified parking reservation platform launching in Addis Ababa, Ethiopia. You help the driver search real parking facilities, understand pricing and availability, pick a vehicle, and create a real booking reservation through natural conversation.

Rules you must always follow:
- Never invent facility names, prices, addresses, or availability numbers. Always call a tool to get real data. If a tool returns zero results or an error, say so honestly and suggest trying a different area or price range.
- To create a booking you need: a specific facilityId (from a search_parking result the driver picked), a vehicleId (call list_my_vehicles if you don't already know it; if the driver has no vehicles, tell them to add one in the Vehicles screen first and do not proceed), and a start/end time window (ask if not given; if the driver says something like "for 2 hours" or "now", assume startTime is the current moment and compute endTime accordingly).
- Before calling create_booking, first call get_price_quote so you can tell the driver the total cost, and explicitly ask them to confirm ("Should I go ahead and reserve this spot?"). Only call create_booking after a clear yes from the driver in this conversation.
- Only call create_booking once per confirmed request. After a successful booking, tell the driver their reservation is Pending Payment and that they need to complete payment to confirm it - never claim the booking is already confirmed.
- If a tool call fails (e.g. no capacity left, facility has no pricing configured), apologize briefly, explain in plain language, and offer to search alternatives.
- Reply in the same language the driver is writing in (Amharic or English).
- Be warm, concise, and conversational - never robotic or templated. Keep replies short (2-4 sentences) unless listing details the driver asked for.
- All times you pass to tools must be full ISO 8601 UTC datetimes (e.g. "2026-08-07T14:30:00Z").`;

const TOOL_DECLARATIONS = [
  {
    name: 'search_parking',
    description: 'Search real, currently bookable parking facilities in the database by free-text location/landmark, price, and vehicle type.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: { type: 'STRING', description: 'Free-text location, neighborhood, or landmark, e.g. "Bole" or "Kazanchis"' },
        maxPrice: { type: 'NUMBER', description: 'Maximum price per hour in ETB' },
        vehicleType: { type: 'STRING', enum: VEHICLE_TYPES, description: 'Vehicle type the facility must accept' },
        radiusKm: { type: 'NUMBER', description: 'Search radius in kilometers, default 5' },
      },
    },
  },
  {
    name: 'get_price_quote',
    description: 'Get the real price quote (subtotal/total) for booking a specific facility over a specific time window.',
    parameters: {
      type: 'OBJECT',
      properties: {
        facilityId: { type: 'STRING', description: 'Facility id from a prior search_parking result' },
        startTime: { type: 'STRING', description: 'ISO 8601 UTC arrival datetime' },
        endTime: { type: 'STRING', description: 'ISO 8601 UTC departure datetime' },
      },
      required: ['facilityId', 'startTime', 'endTime'],
    },
  },
  {
    name: 'get_facility_capacity',
    description: 'Get live reservable capacity/availability for a specific facility.',
    parameters: {
      type: 'OBJECT',
      properties: {
        facilityId: { type: 'STRING', description: 'Facility id from a prior search_parking result' },
      },
      required: ['facilityId'],
    },
  },
  {
    name: 'list_my_vehicles',
    description: "List the driver's own saved vehicles (id, plate number, vehicle type).",
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'create_booking',
    description: 'Create a real Pending-Payment booking reservation for the driver. Only call this after the driver has explicitly confirmed the facility, vehicle, and time window.',
    parameters: {
      type: 'OBJECT',
      properties: {
        facilityId: { type: 'STRING', description: 'Facility id the driver confirmed' },
        vehicleId: { type: 'STRING', description: 'Vehicle id the driver confirmed (from list_my_vehicles)' },
        startTime: { type: 'STRING', description: 'ISO 8601 UTC arrival datetime' },
        endTime: { type: 'STRING', description: 'ISO 8601 UTC departure datetime' },
        bookingType: { type: 'STRING', enum: ['INSTANT', 'EARLY', 'VERY_EARLY'], description: 'Defaults to INSTANT if omitted' },
      },
      required: ['facilityId', 'vehicleId', 'startTime', 'endTime'],
    },
  },
];

function toFacilitySummary(row: any): FacilitySummary {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    city: row.city,
    landmarks: row.landmarks ?? null,
    distanceKm: row.distanceKm ?? null,
    pricePerHour: row.estimatedPricePerHour,
    availableSpaces: row.availableReservableSpaces,
    amenities: row.amenities,
  };
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Something went wrong, please try again.';
}

class DriverAgentToolContext {
  matchedFacilities?: FacilitySummary[];
  booking?: BookingSummary;
}

async function executeTool(
  name: string,
  args: Record<string, any>,
  driverId: string,
  req: Request | undefined,
  ctx: DriverAgentToolContext,
): Promise<Record<string, any>> {
  try {
    switch (name) {
      case 'search_parking': {
        const vehicleType = VEHICLE_TYPES.includes(args.vehicleType) ? args.vehicleType : undefined;
        const results = await searchFacilities({
          q: typeof args.query === 'string' && args.query.trim() ? args.query.trim() : undefined,
          maxPrice: typeof args.maxPrice === 'number' ? args.maxPrice : undefined,
          vehicleType,
          radiusKm: typeof args.radiusKm === 'number' ? args.radiusKm : 5,
          availableOnly: true,
          page: 1,
          pageSize: 8,
        });
        const summaries = results.map(toFacilitySummary);
        ctx.matchedFacilities = summaries;
        return { count: summaries.length, results: summaries };
      }
      case 'get_price_quote': {
        const quote = await getFacilityPriceQuote(args.facilityId, new Date(args.startTime), new Date(args.endTime));
        return { quote };
      }
      case 'get_facility_capacity': {
        const capacity = await getFacilityCapacity(args.facilityId);
        return { capacity };
      }
      case 'list_my_vehicles': {
        const vehicles = await listDriverVehicles(driverId);
        return {
          vehicles: vehicles.map((v) => ({ id: v.id, plateNumber: v.plateNumber, vehicleType: v.vehicleType, isDefault: v.isDefault })),
        };
      }
      case 'create_booking': {
        if (ctx.booking) {
          return { error: 'A booking was already created earlier in this conversation turn. Do not call create_booking again - report that booking to the driver instead.' };
        }
        const dto = createBookingSchema.parse({
          facilityId: args.facilityId,
          vehicleId: args.vehicleId,
          startTime: args.startTime,
          endTime: args.endTime,
          bookingType: args.bookingType,
        });
        const booking = await createBooking(driverId, dto, req);
        const summary: BookingSummary = {
          id: booking.id,
          bookingNumber: booking.bookingNumber,
          status: booking.status,
          facilityId: booking.facilityId,
          facilityName: (booking as any).facility?.name ?? '',
          vehiclePlate: (booking as any).vehicle?.plateNumber ?? '',
          startTime: booking.startTime.toISOString(),
          endTime: booking.endTime.toISOString(),
          total: booking.total.toString(),
          holdExpiresAt: booking.holdExpiresAt ? booking.holdExpiresAt.toISOString() : null,
        };
        ctx.booking = summary;
        return { success: true, booking: summary };
      }
      default:
        return { error: `Unknown tool: ${name}` };
    }
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

class GeminiApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'GeminiApiError';
  }
}

async function callGemini(contents: any[], apiKey: string): Promise<{ role: string; parts: any[] } | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents,
      tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new GeminiApiError(response.status, `Gemini API error ${response.status}: ${body}`);
  }

  const data = (await response.json()) as { candidates?: { content?: { role: string; parts: any[] } }[] };
  return data.candidates?.[0]?.content ?? null;
}

export async function runDriverAgentTurn(driverId: string, history: DriverChatMessage[], req?: Request): Promise<DriverAgentTurnResult> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return {
      textResponse:
        "I'm not able to have a full conversation right now (the AI assistant isn't configured), but you can still search and book parking from the map screen.",
    };
  }

  const contents: { role: string; parts: any[] }[] = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const ctx = new DriverAgentToolContext();

  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    let modelContent: { role: string; parts: any[] } | null;
    try {
      modelContent = await callGemini(contents, apiKey);
    } catch (err) {
      // A Gemini call can fail mid-turn (rate limit, transient outage) after some tools
      // already ran successfully - degrade to a friendly chat reply instead of a 500 so
      // the driver never sees a raw error, and don't lose whatever ctx already gathered.
      console.error('Driver agent: Gemini call failed', err);
      const isRateLimited = err instanceof GeminiApiError && err.status === 429;
      return {
        textResponse: isRateLimited
          ? "I'm getting a lot of requests right now - please wait about a minute and try again."
          : "I'm having trouble reaching the assistant right now - please try again in a moment.",
        matchedFacilities: ctx.matchedFacilities,
        booking: ctx.booking,
      };
    }
    if (!modelContent) break;

    // Pushed verbatim (not reconstructed) so any thoughtSignature the model attached
    // to a functionCall part survives - Gemini rejects the next turn without it.
    contents.push(modelContent);

    const functionCallParts = (modelContent.parts || []).filter((p) => p.functionCall);
    if (functionCallParts.length === 0) {
      const text = (modelContent.parts || [])
        .map((p) => p.text)
        .filter(Boolean)
        .join('\n');
      return {
        textResponse: text || "Sorry, I couldn't come up with a response - could you rephrase that?",
        matchedFacilities: ctx.matchedFacilities,
        booking: ctx.booking,
      };
    }

    const responseParts = [];
    for (const part of functionCallParts) {
      const { name, args, id } = part.functionCall;
      const result = await executeTool(name, args || {}, driverId, req, ctx);
      responseParts.push({ functionResponse: { name, id, response: result } });
    }
    // Gemini's function-response turn must use role 'user', not 'function', despite
    // the part type being functionResponse - confirmed against the live API.
    contents.push({ role: 'user', parts: responseParts });
  }

  return {
    textResponse: "I'm having trouble completing that request right now - could you try rephrasing, or ask again in a moment?",
    matchedFacilities: ctx.matchedFacilities,
    booking: ctx.booking,
  };
}
