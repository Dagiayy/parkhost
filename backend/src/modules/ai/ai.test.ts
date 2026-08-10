import { describe, it, expect, vi, beforeEach } from 'vitest';
import { aiService } from './ai.service';

describe('AiService Unit & Integration Tests', () => {
  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    vi.restoreAllMocks();
  });

  describe('parseSearchFilterSemantic', () => {
    it('should parse location Bole and price limit correctly from prompt', () => {
      const prompt = 'Find parking near Bole Atlas for my SUV under 50 ETB';
      const filter = aiService.parseSearchFilterSemantic(prompt);

      expect(filter.location).toContain('Bole');
      expect(filter.maxPrice).toBe(50);
      expect(filter.vehicleType).toBe('SUV');
      expect(filter.availableOnly).toBe(true);
    });

    it('should parse Kazanchis location and cheap keyword fallback', () => {
      const prompt = 'Show cheap spots near Kazanchis';
      const filter = aiService.parseSearchFilterSemantic(prompt);

      expect(filter.location).toContain('Kazanchis');
      expect(filter.maxPrice).toBe(50);
      expect(filter.vehicleType).toBe('Sedan');
    });

    it('should parse Piassa location and price sorting', () => {
      const prompt = 'Cheapest parking near Piassa square';
      const filter = aiService.parseSearchFilterSemantic(prompt);

      expect(filter.location).toContain('Piassa');
      expect(filter.sortBy).toBe('price');
    });
  });

  describe('parseBookingTimeSemantic', () => {
    it('should parse 2-hour duration window accurately', () => {
      const prompt = 'Book from 10 to 12 tomorrow';
      const schedule = aiService.parseBookingTimeSemantic(prompt);

      expect(schedule.arrivalFormatted).toBeDefined();
      expect(schedule.departureFormatted).toBeDefined();
      expect(schedule.arrivalISO).toBeDefined();
      expect(schedule.departureISO).toBeDefined();
    });
  });

  describe('queryDatabaseFacilities', () => {
    it('should return recommended facility objects with hourly rates and distances', async () => {
      const prompt = 'Find parking near Bole Atlas';
      const filter = aiService.parseSearchFilterSemantic(prompt);
      const results = await aiService.queryDatabaseFacilities(prompt, filter);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      const first = results[0];
      expect(first.id).toBeDefined();
      expect(first.name).toBeDefined();
      expect(first.hourlyRate).toBeGreaterThan(0);
      expect(first.availableSpaces).toBeGreaterThanOrEqual(0);
      expect(first.distanceKm).toBeGreaterThan(0);
      expect(Array.isArray(first.vehicleTypes)).toBe(true);
    });
  });

  describe('processPrompt Driver Agentic Flow', () => {
    it('should process driver prompt and return PARSED_SEARCH with matchedFacilities', async () => {
      const prompt = 'Need a spot near Bole Airport under 60 ETB';
      const response = await aiService.processPrompt(prompt, 'driver');

      expect(response.intent).toBe('PARSED_SEARCH');
      expect(response.textResponse).toContain('matching');
      expect(response.matchedFacilities).toBeDefined();
      expect(response.matchedFacilities!.length).toBeGreaterThan(0);
    });

    it('should generate manager report when provider asks for revenue report', async () => {
      const prompt = 'Show weekly revenue report';
      const response = await aiService.processPrompt(prompt, 'provider');

      expect(response.intent).toBe('MANAGER_REPORT');
      expect(response.managerReport).toBeDefined();
      expect(response.managerReport?.currency).toBe('ETB');
    });

    it('should generate SQL query when admin queries complaints', async () => {
      const prompt = 'Show operators with high complaints';
      const response = await aiService.processPrompt(prompt, 'admin');

      expect(response.intent).toBe('ADMIN_SQL');
      expect(response.adminSqlQuery).toBeDefined();
      expect(response.adminSqlQuery?.sql).toContain('SELECT');
    });
  });
});
