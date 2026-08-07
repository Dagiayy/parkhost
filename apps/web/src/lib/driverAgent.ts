import { apiFetch } from './api';

export interface DriverChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AgentFacility {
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

export interface AgentBooking {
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
  matchedFacilities?: AgentFacility[];
  booking?: AgentBooking;
}

// Multi-turn: caller sends the full running history (including the new user message
// as the last entry) every call - the backend agent has no server-side session state.
export function sendDriverAgentMessage(messages: DriverChatMessage[]) {
  return apiFetch<{ success: boolean; data: DriverAgentTurnResult }>('/v1/ai/driver/chat', {
    method: 'POST',
    body: JSON.stringify({ messages }),
  }).then((res) => res.data);
}
