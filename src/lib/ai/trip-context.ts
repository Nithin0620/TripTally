import { supabaseAdmin } from '@/lib/supabase';

export interface TripAssistantActivityContext {
  title: string;
  date: string;
  location?: string | null;
  notes?: string | null;
}

export interface TripAssistantExpenseContext {
  title: string;
  amount: number;
  currency: string;
  category?: string | null;
  date?: string | null;
}

export interface TripAssistantContext {
  id: string;
  title: string;
  destination: string;
  description?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  currency: string;
  budgetLimit?: number | null;
  memberCount: number;
  activities: TripAssistantActivityContext[];
  expenses: TripAssistantExpenseContext[];
}

export async function getTripAssistantContext(tripId: string): Promise<TripAssistantContext | null> {
  const { data: trip, error: tripError } = await supabaseAdmin
    .from('trips')
    .select('id, title, destination, description, start_date, end_date, currency, budget_limit')
    .eq('id', tripId)
    .single();

  if (tripError || !trip) return null;

  const [activitiesResult, expensesResult, membersResult] = await Promise.all([
    supabaseAdmin
      .from('activities')
      .select('title, activity_date, location, notes')
      .eq('trip_id', tripId)
      .order('activity_date', { ascending: true })
      .limit(30),
    supabaseAdmin
      .from('expenses')
      .select('title, amount, currency, category, expense_date')
      .eq('trip_id', tripId)
      .order('expense_date', { ascending: false })
      .limit(30),
    supabaseAdmin
      .from('trip_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('trip_id', tripId),
  ]);

  return {
    id: trip.id,
    title: trip.title,
    destination: trip.destination,
    description: trip.description,
    startDate: trip.start_date,
    endDate: trip.end_date,
    currency: trip.currency ?? 'INR',
    budgetLimit: trip.budget_limit,
    memberCount: membersResult.count ?? 0,
    activities: (activitiesResult.data ?? []).map((activity) => ({
      title: activity.title,
      date: activity.activity_date,
      location: activity.location,
      notes: activity.notes,
    })),
    expenses: (expensesResult.data ?? []).map((expense) => ({
      title: expense.title,
      amount: Number(expense.amount) || 0,
      currency: expense.currency ?? trip.currency ?? 'INR',
      category: expense.category,
      date: expense.expense_date,
    })),
  };
}
