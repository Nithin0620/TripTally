import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/config/supabase';
import type {
  HotelStay,
  ItineraryPlan,
  Plan,
  RentalOption,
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
