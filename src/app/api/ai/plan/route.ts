import { NextRequest, NextResponse } from 'next/server';
import {
  DEFAULT_AGENT_DEPENDENCIES,
  ItineraryBuilderAgent,
  TripPlanningAgent,
} from '@/lib/ai/agent';
import { createAICacheKey, getCachedGeneration, setCachedGeneration } from '@/lib/ai/cache';
import { getTravelStyleProfile } from '@/lib/ai/persistence';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { generateAIObject, isAIConfigured, safeErrorMessage } from '@/lib/ai/provider';
import { PLANNER_SYSTEM_PROMPT, PROMPT_VERSION, buildPlannerPrompt } from '@/lib/ai/prompts';
import {
  planRequestSchema,
  planSchema,
  weatherSnapshotSchema,
  type AIToolResult,
  type HotelStay,
  type ItineraryPlan,
  type Plan,
  type RentalOption,
  type TransportOption,
  type WeatherSnapshot,
} from '@/lib/ai/schemas';
import { getTransportOptions, getWeather, toolFailure, toolResult } from '@/lib/ai/tools';
import { authenticateUser } from '@/middleware/auth';
import type { TravelStyleProfile } from '@/types';

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 8,
  message: 'Too many plan generation requests. Please try again in a moment.',
  keyPrefix: 'ai.plan',
});

const AGENT_TIMEOUT_MS = 20_000;
const ITINERARY_TIMEOUT_MS = 20_000;
const TRANSPORT_TIMEOUT_MS = 12_000;
const WEATHER_TIMEOUT_MS = 12_000;

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function calculateNumDays(startDate?: string, endDate?: string): number | undefined {
  if (!startDate || !endDate) return undefined;
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return undefined;
  return Math.min(30, Math.floor((end - start) / 86_400_000) + 1);
}

function buildDates(startDate: string | undefined, numDays: number): string[] | undefined {
  if (!startDate) return undefined;
  const start = Date.parse(startDate);
  if (!Number.isFinite(start)) return undefined;
  return Array.from({ length: numDays }, (_, index) =>
    new Date(start + index * 86_400_000).toISOString().slice(0, 10)
  );
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: () => T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback()), ms)),
  ]);
}

function settledValue<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === 'fulfilled' ? result.value : fallback;
}

function settledError(result: PromiseSettledResult<unknown>): string | null {
  return result.status === 'rejected' ? safeErrorMessage(result.reason) : null;
}

function isInformationalError(error: string): boolean {
  return /not supplied|not requested/i.test(error);
}

function toolError(result: AIToolResult<unknown> | undefined, label: string): string | null {
  const error = result?.error;
  if (!error || isInformationalError(error)) return null;
  return `${label}: ${error}`;
}

function buildNotes(
  currency: string,
  notes: string[],
  weather: AIToolResult<WeatherSnapshot>,
  transport: AIToolResult<TransportOption[]>,
  itinerary: AIToolResult<ItineraryPlan>
): string[] {
  const result = [...notes, `Display currency: ${currency}.`];
  const weatherError = toolError(weather, 'Weather');
  const transportError = toolError(transport, 'Transport');
  const itineraryError = toolError(itinerary, 'Itinerary');

  if (weatherError) result.push(`${weatherError}. Do not present weather details as confirmed.`);
  if (transportError) result.push(`${transportError}. Do not invent fares or schedules.`);
  if (itineraryError) result.push(`${itineraryError}. Keep the itinerary clearly marked as partial.`);

  return result.slice(0, 12);
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const parsed = planRequestSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { status: 'partial', success: false, error: 'Please provide a valid destination' },
        { status: 400 }
      );
    }

    if (!isAIConfigured()) {
      return NextResponse.json(
        { status: 'partial', success: false, error: 'No AI provider configured' },
        { status: 500 }
      );
    }

    const input = parsed.data;
    const travelDate = input.travel_date ?? input.startDate;
    const returnDate = input.return_date ?? input.endDate;
    const numDays = input.num_days ?? calculateNumDays(travelDate, returnDate) ?? 3;
    const currency = input.currency ?? 'INR';

    let travelStyleProfile: TravelStyleProfile | null = null;
    const auth = await authenticateUser(request);
    if (auth.authenticated && auth.user) {
      try {
        travelStyleProfile = await getTravelStyleProfile(auth.user.userId);
      } catch (error) {
        console.error('[AI] Could not load travel style profile:', error);
      }
    }

    const rankingContext = {
      userId: auth.user?.userId,
      travelDate: travelDate ?? new Date().toISOString().slice(0, 10),
    };
    const agent = new TripPlanningAgent({
      ...DEFAULT_AGENT_DEPENDENCIES,
      rankingContext,
    });
    const itineraryBuilder = new ItineraryBuilderAgent();

    const [agentSettled, itinerarySettled, transportSettled, weatherSettled] =
      await Promise.allSettled([
        withTimeout(
          agent.run({ ...input, numDays }),
          readPositiveInt(process.env.AI_AGENT_TIMEOUT, AGENT_TIMEOUT_MS),
          () => ({
            tools: {},
            warnings: ['Agent timed out'],
            notes: [],
            deterministic: true,
          })
        ),
        withTimeout(
          itineraryBuilder.run({
            destination: input.destination,
            numDays,
            dates: buildDates(travelDate, numDays),
          }),
          readPositiveInt(process.env.AI_ITINERARY_TIMEOUT, ITINERARY_TIMEOUT_MS),
          () => toolFailure<ItineraryPlan>('Itinerary timed out', 'itinerary')
        ),
        withTimeout(
          input.from_location
            ? getTransportOptions(input.from_location, input.destination, {
                currency,
                cabinClass: input.cabin_class,
                adults: input.adults,
                travelDate,
                countryOfResidence: input.country_of_residence,
              })
            : Promise.resolve(
                toolResult([], 'none', { error: 'Origin not supplied' }) as AIToolResult<
                  TransportOption[]
                >
              ),
          readPositiveInt(process.env.AI_TRANSPORT_TIMEOUT, TRANSPORT_TIMEOUT_MS),
          () => toolResult([], 'none', { error: 'Transport lookup timed out' })
        ),
        withTimeout(
          getWeather(input.destination, travelDate),
          readPositiveInt(process.env.AI_WEATHER_TIMEOUT, WEATHER_TIMEOUT_MS),
          () =>
            toolResult(
              weatherSnapshotSchema.parse({
                location: input.destination,
                date: travelDate,
                temperature_celsius: null,
                condition: 'Unavailable',
                humidity: null,
                wind_kph: null,
              }),
              'none',
              { error: 'Weather lookup timed out' }
            )
        ),
      ]);

    const agentResult = settledValue(agentSettled, {
      tools: {},
      warnings: ['Agent unavailable'],
      notes: [],
      deterministic: true,
    });
    const itinerary = settledValue(
      itinerarySettled,
      toolFailure<ItineraryPlan>('Itinerary unavailable', 'itinerary')
    );
    const transport = settledValue(
      transportSettled,
      toolResult([], 'none', { error: 'Transport unavailable' })
    );
    const weather = settledValue(
      weatherSettled,
      toolResult(
        weatherSnapshotSchema.parse({
          location: input.destination,
          date: travelDate,
          temperature_celsius: null,
          condition: 'Unavailable',
          humidity: null,
          wind_kph: null,
        }),
        'none',
        { error: 'Weather unavailable' }
      )
    );

    const hotels = (agentResult.tools.hotels as AIToolResult<HotelStay[]> | undefined)?.data ?? [];
    const rentals =
      (agentResult.tools.rentals as AIToolResult<RentalOption[]> | undefined)?.data ?? [];
    const notes = buildNotes(currency, agentResult.notes, weather, transport, itinerary);
    const cacheKey =
      input.planId || input.refinement
        ? null
        : createAICacheKey('ai.plan.v3', {
          ...input,
          numDays,
          currency,
          travelStyleProfile: travelStyleProfile
            ? {
                vibes: travelStyleProfile.vibes,
                interests: travelStyleProfile.interests,
                budget: travelStyleProfile.budget,
                notes: travelStyleProfile.notes,
              }
            : null,
        });

    let cached = false;
    let plan: Plan | null = null;
    let provider: string | undefined;
    let modelId: string | undefined;

    if (cacheKey) {
      const cachedPlan = await getCachedGeneration<Plan>(cacheKey);
      const parsedCached = cachedPlan ? planSchema.safeParse(cachedPlan) : null;
      if (parsedCached?.success) {
        plan = parsedCached.data;
        cached = true;
      }
    }

    if (!plan) {
      const generated = await generateAIObject({
        schema: planSchema,
        name: 'trip_plan',
        system: PLANNER_SYSTEM_PROMPT,
        prompt: buildPlannerPrompt({
          destination: input.destination,
          country: input.country_of_residence,
          fromLocation: input.from_location,
          travelDate,
          returnDate,
          numDays,
          adults: input.adults,
          cabinClass: input.cabin_class,
          currency,
          duration: input.duration,
          budget: input.budget,
          vibe: input.vibe,
          interests: input.interests,
          includeHotels: input.include_hotels,
          includeRentals: input.include_rentals,
          notes,
          travelStyleProfile: travelStyleProfile
            ? {
                vibes: travelStyleProfile.vibes,
                interests: travelStyleProfile.interests,
                budget: travelStyleProfile.budget,
                notes: travelStyleProfile.notes,
              }
            : undefined,
        }),
        temperature: 0.7,
        maxOutputTokens: 4000,
        kind: 'ai.plan',
      });
      plan = generated.data;
      provider = generated.provider;
      modelId = generated.modelId;
      if (cacheKey) {
        await setCachedGeneration(cacheKey, plan, 3600);
      }
    }

    const errors = Array.from(
      new Set([
        ...agentResult.warnings.filter((warning) => !isInformationalError(warning)),
        toolError(itinerary, 'Itinerary'),
        toolError(transport, 'Transport'),
        toolError(weather, 'Weather'),
        settledError(agentSettled),
        settledError(itinerarySettled),
        settledError(transportSettled),
        settledError(weatherSettled),
      ].filter((error): error is string => Boolean(error)))
    );
    const status = errors.length ? 'partial' : 'success';

    return NextResponse.json({
      status,
      success: true,
      plan,
      itinerary: itinerary.data,
      transport: transport.data,
      weather: weather.data,
      hotels,
      rentals,
      meta: {
        promptVersion: PROMPT_VERSION,
        planId: input.planId ?? null,
        numDays,
        currency,
        provider,
        modelId,
        cached,
        deterministicAgent: agentResult.deterministic,
        toolSources: Object.fromEntries(
          Object.entries(agentResult.tools).map(([name, value]) => [
            name,
            (value as { source?: string } | null)?.source ?? 'unknown',
          ])
        ),
        cachedTools: Object.fromEntries(
          Object.entries(agentResult.tools).map(([name, value]) => [
            name,
            Boolean((value as { cached?: boolean } | null)?.cached),
          ])
        ),
      },
      ...(errors.length ? { error: errors.join(' | ') } : {}),
    });
  } catch (error) {
    console.error('AI plan generation error:', error);
    return NextResponse.json(
      {
        status: 'partial',
        success: false,
        plan: null,
        itinerary: null,
        transport: null,
        weather: null,
        hotels: [],
        rentals: [],
        meta: {},
        error: safeErrorMessage(error),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST instead.', success: false },
    { status: 405 }
  );
}
