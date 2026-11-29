import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/config/supabase';
import { normalizePlaceName } from '@/lib/place-utils';
import type { TravelStyleProfile } from '@/types';
import type {
  HotelStay,
  ItineraryPlan,
  PlaceInteractionType,
  Plan,
  RentalOption,
  TravelStyleProfileInput,
} from './schemas';

type JsonRecord = Record<string, unknown>;

export interface AIPlanRow {
  id: string;
  user_id: string;
  trip_id: string | null;
  destination: string;
  request: JsonRecord;
  plan: Plan;
  itinerary: ItineraryPlan | null;
  transport: JsonRecord | null;
  weather: JsonRecord | null;
  hotels: HotelStay[];
  rentals: RentalOption[];
  currency: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface AIRefinementRow {
  id: string;
  plan_id: string;
  user_id: string;
  version_number: number;
  instruction: string;
  plan: Plan;
  itinerary: ItineraryPlan | null;
  created_at: string;
}

export interface TripActivityPayload {
  title: string;
  description: string;
  activity_date: string;
  location: string;
  order_index: number;
}

export interface SaveAIPlanInput {
  userId: string;
  planId?: string;
  plan: Plan;
  itinerary?: ItineraryPlan;
  transport?: JsonRecord;
  weather?: JsonRecord;
  startDate: string;
  endDate: string;
  currency: string;
  budgetLimit: number;
}

export interface SaveAIPlanResult {
  trip_id: string;
  plan_id: string;
  activity_count: number;
}

function errorMessage(error: { message?: string } | null, fallback: string): Error {
  return new Error(error?.message || fallback);
}

export function isValidDate(value: string | undefined): value is string {
  if (!value) return false;
  return Number.isFinite(Date.parse(value));
}

export function deriveTripDates(
  plan: Plan,
  startDate?: string,
  endDate?: string
): { startDate: string; endDate: string } {
  const effectiveStart = isValidDate(startDate)
    ? new Date(Date.parse(startDate)).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const parsedDuration = Number.parseInt(plan.duration, 10);
  const dayCount = Math.max(1, plan.days?.length || (Number.isFinite(parsedDuration) ? parsedDuration : 1));
  const fallbackEnd = new Date(
    Date.parse(effectiveStart) + (dayCount - 1) * 86_400_000
  )
    .toISOString()
    .slice(0, 10);
  const effectiveEnd = isValidDate(endDate)
    ? new Date(Date.parse(endDate)).toISOString().slice(0, 10)
    : fallbackEnd;

  if (Date.parse(effectiveEnd) < Date.parse(effectiveStart)) {
    throw new Error('endDate must be on or after startDate');
  }

  return { startDate: effectiveStart, endDate: effectiveEnd };
}

export function parseBudgetAmount(value: string, fallback = 2000): number {
  const match = value.match(/\d[\d,]*(?:\.\d+)?/);
  if (!match) return fallback;
  const parsed = Number.parseFloat(match[0].replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function buildTripActivities(plan: Plan, startDate: string): TripActivityPayload[] {
  const start = Date.parse(startDate);
  const effectiveStart = Number.isFinite(start) ? start : Date.now();

  return (plan.days ?? []).flatMap((day) => {
    const date = new Date(
      effectiveStart + Math.max(0, day.day - 1) * 86_400_000
    )
      .toISOString()
      .slice(0, 10);

    return (day.activities ?? []).map((activity, index) => ({
      title: activity.title,
      description: activity.description,
      activity_date: date,
      location: activity.location || plan.destination,
      order_index: index + 1,
    }));
  });
}

export async function getOwnedAIPlan(
  planId: string,
  userId: string,
  client: SupabaseClient = supabaseAdmin
): Promise<AIPlanRow | null> {
  const { data, error } = await client
    .from('ai_plans')
    .select('*')
    .eq('id', planId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw errorMessage(error, 'Failed to load AI plan');
  return (data as AIPlanRow | null) ?? null;
}

export async function createOwnedAIPlan(input: {
  planId: string;
  userId: string;
  plan: Plan;
  itinerary?: ItineraryPlan;
  transport?: JsonRecord;
  weather?: JsonRecord;
  currency?: string;
}, client: SupabaseClient = supabaseAdmin): Promise<AIPlanRow> {
  const { data, error } = await client
    .from('ai_plans')
    .insert({
      id: input.planId,
      user_id: input.userId,
      destination: input.plan.destination,
      request: {},
      plan: input.plan,
      itinerary: input.itinerary ?? null,
      transport: input.transport ?? null,
      weather: input.weather ?? null,
      currency: input.currency ?? 'INR',
      status: 'generated',
    })
    .select('*')
    .single();

  if (error) throw errorMessage(error, 'Failed to save AI plan');
  if (!data) throw new Error('Failed to save AI plan');
  return data as AIPlanRow;
}

export async function getAIPlanRefinements(
  planId: string,
  userId: string,
  client: SupabaseClient = supabaseAdmin
): Promise<AIRefinementRow[]> {
  const { data, error } = await client
    .from('ai_plan_refinements')
    .select('*')
    .eq('plan_id', planId)
    .eq('user_id', userId)
    .order('version_number', { ascending: false });

  if (error) throw errorMessage(error, 'Failed to load AI plan refinements');
  return (data as AIRefinementRow[]) ?? [];
}

export async function createAIPlanRefinement(input: {
  planId: string;
  userId: string;
  instruction: string;
  plan: Plan;
  itinerary: ItineraryPlan | null;
}, client: SupabaseClient = supabaseAdmin): Promise<AIRefinementRow> {
  const existing = await getAIPlanRefinements(input.planId, input.userId, client);
  const versionNumber = (existing[0]?.version_number ?? 0) + 1;

  const { data, error } = await client
    .from('ai_plan_refinements')
    .insert({
      plan_id: input.planId,
      user_id: input.userId,
      version_number: versionNumber,
      instruction: input.instruction,
      plan: input.plan,
      itinerary: input.itinerary,
    })
    .select('*')
    .single();

  if (error) throw errorMessage(error, 'Failed to save AI plan refinement');
  if (!data) throw new Error('Failed to save AI plan refinement');

  const { error: updateError } = await client
    .from('ai_plans')
    .update({
      plan: input.plan,
      itinerary: input.itinerary,
      status: 'refined',
    })
    .eq('id', input.planId)
    .eq('user_id', input.userId);

  if (updateError) throw errorMessage(updateError, 'Failed to update AI plan');

  return data as AIRefinementRow;
}

export async function saveAIPlanWithTrip(
  input: SaveAIPlanInput,
  client: SupabaseClient = supabaseAdmin
): Promise<SaveAIPlanResult> {
  const { data, error } = await client.rpc('create_ai_plan_trip', {
    p_user_id: input.userId,
    p_plan_id: input.planId ?? null,
    p_title: `Trip to ${input.plan.destination}`,
    p_description: input.plan.overview,
    p_destination: input.plan.destination,
    p_start_date: input.startDate,
    p_end_date: input.endDate,
    p_currency: input.currency,
    p_budget_limit: input.budgetLimit,
    p_activities: buildTripActivities(input.plan, input.startDate),
    p_plan: input.plan,
    p_itinerary: input.itinerary ?? null,
    p_transport: input.transport ?? null,
    p_weather: input.weather ?? null,
  });

  if (error) throw errorMessage(error, 'Failed to save AI plan');

  const result = data as SaveAIPlanResult | null;
  if (!result?.trip_id || !result.plan_id) {
    throw new Error('AI plan save did not return a trip and plan id');
  }

  return result;
}

export async function getTravelStyleProfile(
  userId: string,
  client: SupabaseClient = supabaseAdmin
): Promise<TravelStyleProfile | null> {
  const { data, error } = await client
    .from('travel_style_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw errorMessage(error, 'Failed to load travel style profile');
  return (data as TravelStyleProfile | null) ?? null;
}

export async function upsertTravelStyleProfile(
  input: TravelStyleProfileInput & { userId: string },
  client: SupabaseClient = supabaseAdmin
): Promise<TravelStyleProfile> {
  const { data, error } = await client
    .from('travel_style_profiles')
    .upsert(
      {
        user_id: input.userId,
        vibes: input.vibes,
        interests: input.interests,
        budget: input.budget ?? null,
        notes: input.notes ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error) throw errorMessage(error, 'Failed to save travel style profile');
  if (!data) throw new Error('Failed to save travel style profile');
  return data as TravelStyleProfile;
}

export async function recordPlaceInteraction(
  input: {
    userId: string;
    placeName: string;
    interactionType: PlaceInteractionType;
    metadata?: JsonRecord;
  },
  client: SupabaseClient = supabaseAdmin
): Promise<void> {
  const placeName = normalizePlaceName(input.placeName);
  if (!placeName) return;

  const { error } = await client.from('place_interactions').insert({
    user_id: input.userId,
    place_name: placeName,
    interaction_type: input.interactionType,
    metadata: input.metadata ?? {},
    created_at: new Date().toISOString(),
  });

  if (error) throw errorMessage(error, 'Failed to record place interaction');
}

const INTERACTION_WEIGHTS: Record<PlaceInteractionType, number> = {
  view: 1,
  search: 2,
  generate: 3,
  save: 5,
};

interface PlaceInteractionRow {
  user_id: string;
  place_name: string;
  interaction_type: string;
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function interactionWeight(value: string): number {
  return INTERACTION_WEIGHTS[value as PlaceInteractionType] ?? 0;
}

export async function getCollaborativePlaceScores(
  userId: string,
  placeNames: string[],
  client: SupabaseClient = supabaseAdmin
): Promise<Record<string, number>> {
  const candidates = uniqueStrings(placeNames.map(normalizePlaceName));
  if (!candidates.length) return {};

  const ownResult = await client
    .from('place_interactions')
    .select('place_name')
    .eq('user_id', userId)
    .limit(200);

  if (ownResult.error) return {};

  const ownPlaces = uniqueStrings(
    ((ownResult.data ?? []) as Array<{ place_name: string }>).map((row) =>
      normalizePlaceName(row.place_name)
    )
  );
  if (!ownPlaces.length) return {};

  const peerResult = await client
    .from('place_interactions')
    .select('user_id')
    .in('place_name', ownPlaces)
    .neq('user_id', userId)
    .limit(300);

  if (peerResult.error) return {};

  const peerIds = uniqueStrings(
    ((peerResult.data ?? []) as Array<{ user_id: string }>).map((row) => row.user_id)
  );
  if (!peerIds.length) return {};

  const candidateResult = await client
    .from('place_interactions')
    .select('user_id, place_name, interaction_type')
    .in('user_id', peerIds)
    .in('place_name', candidates)
    .limit(1000);

  if (candidateResult.error) return {};

  const totals = new Map<string, number>();
  for (const row of (candidateResult.data ?? []) as PlaceInteractionRow[]) {
    const key = normalizePlaceName(row.place_name);
    if (!key || !candidates.includes(key)) continue;
    totals.set(key, (totals.get(key) ?? 0) + interactionWeight(row.interaction_type));
  }

  const max = Math.max(0, ...totals.values());
  if (!max) return {};

  return Object.fromEntries(
    [...totals.entries()].map(([key, value]) => [key, Math.round((value / max) * 100)])
  );
}
