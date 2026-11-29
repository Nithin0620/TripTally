import { tool } from 'ai';
import { z } from 'zod';
import { buildItinerary } from './itinerary';
import { generateAIWithTools, isAIConfigured } from './provider';
import type { PlaceRankingContext } from './ranking';
import { TRIP_AGENT_SYSTEM_PROMPT, buildTripAgentPrompt } from './prompts';
import {
  aiCabinClassSchema,
  aiCurrencySchema,
  type AIToolResult,
  type ItineraryPlan,
  type PlanRequest,
} from './schemas';
import {
  convertCurrency,
  findHotels,
  findPlaces,
  findRentals,
  getTransportOptions,
  getWeather,
  safeToolError,
  toolFailure,
  toolResult,
} from './tools';

export type TripPlanningInput = PlanRequest & { numDays?: number };

export interface TripPlanningAgentResult {
  tools: Record<string, unknown>;
  warnings: string[];
  notes: string[];
  provider?: string;
  modelId?: string;
  deterministic: boolean;
}

export interface AgentDependencies {
  findPlaces: typeof findPlaces;
  getWeather: typeof getWeather;
  getTransportOptions: typeof getTransportOptions;
  findHotels: typeof findHotels;
  findRentals: typeof findRentals;
  convertCurrency: typeof convertCurrency;
  buildItinerary: typeof buildItinerary;
  generateWithTools: typeof generateAIWithTools;
  rankingContext?: PlaceRankingContext;
}

export const DEFAULT_AGENT_DEPENDENCIES: AgentDependencies = {
  findPlaces,
  getWeather,
  getTransportOptions,
  findHotels,
  findRentals,
  convertCurrency,
  buildItinerary,
  generateWithTools: generateAIWithTools,
};

const TOOL_NAME_MAP: Record<string, string> = {
  find_places: 'places',
  get_weather: 'weather',
  get_transport: 'transport',
  get_hotels: 'hotels',
  get_rentals: 'rentals',
  convert_currency: 'currency',
};

async function safeTool<T>(
  source: string,
  run: () => Promise<AIToolResult<T>>
): Promise<AIToolResult<T>> {
  try {
    return await run();
  } catch (error) {
    return toolFailure<T>(safeToolError(error, `${source} tool failed`), source);
  }
}

function extractError(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null;
  const error = (value as { error?: unknown }).error;
  return typeof error === 'string' && error.trim() ? error : null;
}

function toolWarnings(tools: Record<string, unknown>): string[] {
  return Object.entries(tools)
    .map(([name, value]) => {
      const error = extractError(value);
      return error ? `${name}: ${error}` : null;
    })
    .filter((warning): warning is string => warning !== null);
}

function collectToolResults(raw: unknown): Record<string, unknown> {
  const tools: Record<string, unknown> = {};
  if (!raw || typeof raw !== 'object') return tools;

  const source = raw as {
    toolResults?: unknown;
    text?: unknown;
  };
  if (!Array.isArray(source.toolResults)) return tools;

  for (const item of source.toolResults) {
    if (!item || typeof item !== 'object') continue;
    const result = item as { toolName?: unknown; output?: unknown };
    if (typeof result.toolName !== 'string') continue;
    const key = TOOL_NAME_MAP[result.toolName] ?? result.toolName;
    tools[key] = result.output ?? null;
  }

  return tools;
}

function extractNotes(raw: unknown): string[] {
  if (!raw || typeof raw !== 'object') return [];
  const text = (raw as { text?: unknown }).text;
  if (typeof text !== 'string' || !text.trim()) return [];
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function toPromptInput(input: TripPlanningInput) {
  return {
    destination: input.destination,
    country: input.country_of_residence,
    fromLocation: input.from_location,
    travelDate: input.travel_date ?? input.startDate,
    returnDate: input.return_date ?? input.endDate,
    numDays: input.numDays ?? input.num_days,
    adults: input.adults,
    cabinClass: input.cabin_class,
    currency: input.currency,
    duration: input.duration,
    budget: input.budget,
    vibe: input.vibe,
    interests: input.interests,
    includeHotels: input.include_hotels,
    includeRentals: input.include_rentals,
  };
}

export function createAgentToolSet(dependencies: AgentDependencies) {
  return {
    find_places: tool({
      description: 'Find and deduplicate places in the destination.',
      inputSchema: z.object({
        query: z.string().min(1),
        limit: z.number().int().min(1).max(30).optional(),
      }),
      execute: async ({ query, limit }) =>
        safeTool('places', () =>
          dependencies.findPlaces(query, {
            limit: limit ?? 8,
            rankingContext: dependencies.rankingContext,
          })
        ),
    }),
    get_weather: tool({
      description: 'Get current weather context for the destination.',
      inputSchema: z.object({
        destination: z.string().min(1),
        date: z.string().optional(),
      }),
      execute: async ({ destination, date }) =>
        safeTool('weather', () => dependencies.getWeather(destination, date)),
    }),
    get_transport: tool({
      description: 'Normalize train, flight, and bus options between two places.',
      inputSchema: z.object({
        from: z.string().min(1),
        to: z.string().min(1),
        currency: aiCurrencySchema.optional(),
        cabin_class: aiCabinClassSchema.optional(),
        adults: z.number().int().min(1).max(20).optional(),
      }),
      execute: async ({ from, to, currency, cabin_class, adults }) =>
        safeTool('transport', () =>
          dependencies.getTransportOptions(from, to, {
            currency,
            cabinClass: cabin_class,
            adults,
          })
        ),
    }),
    get_hotels: tool({
      description: 'Find hotel options in the destination when requested.',
      inputSchema: z.object({
        destination: z.string().min(1),
        check_in: z.string().optional(),
        check_out: z.string().optional(),
        adults: z.number().int().min(1).max(20).optional(),
        currency: aiCurrencySchema.optional(),
      }),
      execute: async ({ destination, check_in, check_out, adults, currency }) =>
        safeTool('hotels', () =>
          dependencies.findHotels(destination, check_in, check_out, { adults, currency })
        ),
    }),
    get_rentals: tool({
      description: 'Find rental vehicle options in the destination when requested.',
      inputSchema: z.object({
        destination: z.string().min(1),
        currency: aiCurrencySchema.optional(),
        pickup: z.string().optional(),
        dropoff: z.string().optional(),
        pickup_date: z.string().optional(),
        dropoff_date: z.string().optional(),
        country_of_residence: z.string().optional(),
      }),
      execute: async ({
        destination,
        currency,
        pickup,
        dropoff,
        pickup_date,
        dropoff_date,
        country_of_residence,
      }) =>
        safeTool('rentals', () =>
          dependencies.findRentals(destination, {
            currency,
            pickup,
            dropoff,
            pickupDate: pickup_date,
            dropoffDate: dropoff_date,
            countryOfResidence: country_of_residence,
          })
        ),
    }),
    convert_currency: tool({
      description: 'Convert an amount when an explicit exchange rate is available.',
      inputSchema: z.object({
        amount: z.number().min(0),
        from: aiCurrencySchema,
        to: aiCurrencySchema,
        rate: z.number().positive().optional(),
      }),
      execute: async ({ amount, from, to, rate }) =>
        safeTool('currency', () => dependencies.convertCurrency(amount, from, to, { rate })),
    }),
  };
}

export class TripPlanningAgent {
  constructor(private readonly dependencies: AgentDependencies = DEFAULT_AGENT_DEPENDENCIES) {}

  async run(input: TripPlanningInput): Promise<TripPlanningAgentResult> {
    if (!isAIConfigured()) {
      return this.runDeterministic(input);
    }

    try {
      const result = await this.dependencies.generateWithTools<unknown>({
        system: TRIP_AGENT_SYSTEM_PROMPT,
        prompt: buildTripAgentPrompt(toPromptInput(input)),
        tools: createAgentToolSet(this.dependencies),
        stopAfterSteps: 4,
        temperature: 0.1,
        maxOutputTokens: 1500,
        kind: 'ai.agent.plan',
      });

      const tools = collectToolResults(result.data);
      if (!Object.keys(tools).length) {
        const fallback = await this.runDeterministic(input);
        return {
          ...fallback,
          warnings: [
            'Agent did not call any tools; used deterministic tool calls.',
            ...fallback.warnings,
          ],
        };
      }

      return {
        tools,
        warnings: toolWarnings(tools),
        notes: extractNotes(result.data),
        provider: result.provider,
        modelId: result.modelId,
        deterministic: false,
      };
    } catch {
      const fallback = await this.runDeterministic(input);
      return {
        ...fallback,
        warnings: [
          'Agent tool planning unavailable; used deterministic tool calls.',
          ...fallback.warnings,
        ],
      };
    }
  }

  private async runDeterministic(input: TripPlanningInput): Promise<TripPlanningAgentResult> {
    const currency = input.currency ?? 'INR';
    const from = input.from_location;
    const tasks: Record<string, Promise<AIToolResult<unknown>>> = {
      places: safeTool('places', () =>
        this.dependencies.findPlaces(input.destination, {
          limit: 8,
          rankingContext: this.dependencies.rankingContext,
        })
      ),
      weather: safeTool('weather', () =>
        this.dependencies.getWeather(input.destination, input.travel_date ?? input.startDate)
      ),
      transport: from
        ? safeTool('transport', () =>
            this.dependencies.getTransportOptions(from, input.destination, {
              currency,
              cabinClass: input.cabin_class,
              adults: input.adults,
              travelDate: input.travel_date ?? input.startDate,
              countryOfResidence: input.country_of_residence,
            })
          )
        : Promise.resolve(
            toolResult([], 'none', { error: 'Origin not supplied' }) as AIToolResult<unknown>
          ),
      hotels: input.include_hotels
        ? safeTool('hotels', () =>
            this.dependencies.findHotels(
              input.destination,
              input.travel_date ?? input.startDate,
              input.return_date ?? input.endDate,
              { currency, adults: input.adults }
            )
          )
        : Promise.resolve(
            toolResult([], 'skipped', { error: 'Hotels not requested' }) as AIToolResult<unknown>
          ),
      rentals: input.include_rentals
        ? safeTool('rentals', () =>
            this.dependencies.findRentals(input.destination, {
              currency,
              pickupDate: input.travel_date ?? input.startDate,
              dropoffDate: input.return_date ?? input.endDate,
              countryOfResidence: input.country_of_residence,
            })
          )
        : Promise.resolve(
            toolResult([], 'skipped', { error: 'Rentals not requested' }) as AIToolResult<unknown>
          ),
      currency: safeTool('currency', () =>
        this.dependencies.convertCurrency(0, currency, currency)
      ),
    };

    const entries = await Promise.all(
      Object.entries(tasks).map(async ([key, promise]) => [key, await promise] as const)
    );
    const tools = Object.fromEntries(entries) as Record<string, unknown>;

    return {
      tools,
      warnings: toolWarnings(tools),
      notes: [],
      deterministic: true,
    };
  }
}

export interface ItineraryBuilderInput {
  destination: string;
  numDays: number;
  pages?: Parameters<typeof buildItinerary>[0]['pages'];
  dates?: string[];
  generator?: Parameters<typeof buildItinerary>[0]['generator'];
  findPlaces?: Parameters<typeof buildItinerary>[0]['findPlaces'];
}

export class ItineraryBuilderAgent {
  constructor(
    private readonly builder: typeof buildItinerary = DEFAULT_AGENT_DEPENDENCIES.buildItinerary
  ) {}

  async run(input: ItineraryBuilderInput): Promise<AIToolResult<ItineraryPlan>> {
    return this.builder(input);
  }
}
