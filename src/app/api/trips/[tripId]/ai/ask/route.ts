import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  badRequestResponse,
  forbiddenResponse,
  serverErrorResponse,
  unauthorizedResponse,
} from '@/middleware/auth';
import { checkTripViewAccess } from '@/middleware/role';
import { createAICacheKey, getCachedGeneration, setCachedGeneration } from '@/lib/ai/cache';
import { PROMPT_VERSION, TRIP_ASSISTANT_SYSTEM_PROMPT, buildTripAssistantPrompt } from '@/lib/ai/prompts';
import { generateAIObject, isAIConfigured, safeErrorMessage } from '@/lib/ai/provider';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import {
  aiCurrencySchema,
  tripAssistantRequestSchema,
  tripAssistantResponseSchema,
  type AICurrency,
} from '@/lib/ai/schemas';
import { findPlaces, findHotels, findRentals, getWeather } from '@/lib/ai/tools';
import { getTripAssistantContext } from '@/lib/ai/trip-context';
import type { UserContext } from '@/types';

const rateLimit = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
  keyPrefix: 'trip-ai-ask',
  message: 'Too many AI questions. Please try again in a minute.',
});

const TOOL_TIMEOUT_MS = 12_000;
const CACHE_TTL_SECONDS = 600;

type AccessResult =
  | { error: NextResponse; user?: undefined }
  | { error?: undefined; user: UserContext };

async function requireTripMember(
  request: NextRequest,
  tripId: string
): Promise<AccessResult> {
  const auth = await authenticateUser(request);
  if (!auth.authenticated || !auth.user) {
    return { error: unauthorizedResponse('Unauthorized') };
  }

  const { hasAccess } = await checkTripViewAccess(auth.user.userId, tripId);
  if (!hasAccess) {
    return { error: forbiddenResponse('You are not a member of this trip') };
  }

  return { user: auth.user };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error('Tool request timed out')), timeoutMs);
    }),
  ]);
}

function warningFor(label: string, error: unknown): string {
  return `${label} unavailable: ${safeErrorMessage(error)}`;
}

export async function POST(
  request: NextRequest,
  context: { params: { tripId: string } }
) {
  try {
    const rateLimitResponse = rateLimit(request);
    if (rateLimitResponse) return rateLimitResponse;

    const { tripId } = context.params;
    const access = await requireTripMember(request, tripId);
    if (access.error) return access.error;

    const body = await request.json().catch(() => null);
    const parsed = tripAssistantRequestSchema.safeParse(body);
    if (!parsed.success) {
      return badRequestResponse('Ask a question between 3 and 1000 characters');
    }

    if (!isAIConfigured()) {
      return NextResponse.json(
        { success: false, error: 'AI service is not configured' },
        { status: 503 }
      );
    }

    const tripContext = await getTripAssistantContext(tripId);
    if (!tripContext) {
      return NextResponse.json(
        { success: false, error: 'Trip not found' },
        { status: 404 }
      );
    }

    const { question } = parsed.data;
    const currency = aiCurrencySchema.safeParse(tripContext.currency).success
      ? (tripContext.currency as AICurrency)
      : 'INR';
    const cacheKey = createAICacheKey('ai.trip-assistant', {
      version: PROMPT_VERSION,
      tripId,
      question,
      tripContext,
    });
    const cached = await getCachedGeneration<Record<string, unknown>>(cacheKey);
    if (cached) {
      return NextResponse.json({ ...cached, cached: true });
    }

    const normalizedQuestion = question.toLowerCase();
    const wantsWeather = /\b(weather|rain|rainy|temperature|hot|cold|pack|packing|climate|season|monsoon|snow|forecast)\b/.test(
      normalizedQuestion
    );
    const wantsHotels = /\b(hotel|stay|accommodation|room|resort|hostel)\b/.test(normalizedQuestion);
    const wantsRentals = /\b(car|rental|rent|cab|taxi|vehicle|scooter|bike|drive)\b/.test(
      normalizedQuestion
    );

    const warnings: string[] = [];
    const toolSources: string[] = [];
    const cachedTools: string[] = [];

    const placesResult = await withTimeout(
      findPlaces(tripContext.destination, {
        limit: 8,
        rankingContext: {
          userId: access.user.userId,
          travelDate: tripContext.startDate ?? undefined,
        },
      }),
      TOOL_TIMEOUT_MS
    ).catch((error: unknown) => {
      warnings.push(warningFor('Place search', error));
      return null;
    });

    if (placesResult?.error) warnings.push(`Place search: ${placesResult.error}`);
    if (placesResult && !placesResult.error) {
      toolSources.push(placesResult.source || 'places');
      if (placesResult.cached) cachedTools.push('places');
    }

    let weatherResult = null;
    if (wantsWeather) {
      weatherResult = await withTimeout(
        getWeather(tripContext.destination, tripContext.startDate ?? undefined),
        TOOL_TIMEOUT_MS
      ).catch((error: unknown) => {
        warnings.push(warningFor('Weather', error));
        return null;
      });

      if (weatherResult?.error) warnings.push(`Weather: ${weatherResult.error}`);
      if (weatherResult && !weatherResult.error) {
        toolSources.push(weatherResult.source || 'weather');
        if (weatherResult.cached) cachedTools.push('weather');
      }
    }

    let hotelsResult = null;
    if (wantsHotels) {
      hotelsResult = await withTimeout(
        findHotels(tripContext.destination, tripContext.startDate ?? undefined, tripContext.endDate ?? undefined, {
          currency,
          limit: 4,
        }),
        TOOL_TIMEOUT_MS
      ).catch((error: unknown) => {
        warnings.push(warningFor('Hotels', error));
        return null;
      });

      if (hotelsResult?.error) warnings.push(`Hotels: ${hotelsResult.error}`);
      if (hotelsResult && !hotelsResult.error) {
        toolSources.push(hotelsResult.source || 'hotels');
        if (hotelsResult.cached) cachedTools.push('hotels');
      }
    }

    let rentalsResult = null;
    if (wantsRentals) {
      rentalsResult = await withTimeout(
        findRentals(tripContext.destination, {
          currency,
          pickup: tripContext.startDate ?? undefined,
          dropoff: tripContext.endDate ?? undefined,
        }),
        TOOL_TIMEOUT_MS
      ).catch((error: unknown) => {
        warnings.push(warningFor('Rentals', error));
        return null;
      });

      if (rentalsResult?.error) warnings.push(`Rentals: ${rentalsResult.error}`);
      if (rentalsResult && !rentalsResult.error) {
        toolSources.push(rentalsResult.source || 'rentals');
        if (rentalsResult.cached) cachedTools.push('rentals');
      }
    }

    const aiResult = await generateAIObject({
      system: TRIP_ASSISTANT_SYSTEM_PROMPT,
      prompt: buildTripAssistantPrompt({
        question,
        trip: tripContext,
        places: placesResult?.data,
        weather: weatherResult?.data,
        hotels: hotelsResult?.data,
        rentals: rentalsResult?.data,
        toolWarnings: warnings,
      }),
      schema: tripAssistantResponseSchema,
      name: 'trip_assistant_response',
      temperature: 0.2,
      maxOutputTokens: 1800,
      kind: 'ai.trip.ask',
    });

    const response = {
      success: true,
      status: warnings.length ? ('partial' as const) : ('success' as const),
      answer: aiResult.data.answer,
      suggestions: aiResult.data.suggestions,
      warnings: [...new Set([...warnings, ...aiResult.data.warnings])].slice(0, 5),
      meta: {
        promptVersion: PROMPT_VERSION,
        provider: aiResult.provider,
        modelId: aiResult.modelId,
        toolSources: [...new Set(toolSources)],
        cachedTools: [...new Set(cachedTools)],
      },
    };

    await setCachedGeneration(cacheKey, response, CACHE_TTL_SECONDS);
    return NextResponse.json({ ...response, cached: false });
  } catch (error) {
    console.error('Trip AI ask failed:', error);
    return serverErrorResponse('Failed to answer question');
  }
}
