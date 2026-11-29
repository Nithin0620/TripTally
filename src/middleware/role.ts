// ============================================
// Role-Based Access Control Middleware
// ============================================

import { supabaseAdmin } from '@/lib/supabase';
import { forbiddenResponse } from './auth';

type TripRole = 'owner' | 'editor' | 'viewer';

const rolePermissions: Record<TripRole, TripRole[]> = {
  owner: ['owner'],
  editor: ['owner', 'editor'],
  viewer: ['owner', 'editor', 'viewer'],
};

/**
 * Check if user has required role on trip
 */
export async function checkTripRole(
  userId: string,
  tripId: string,
  requiredRole: TripRole
) {
  try {
    const { data, error } = await supabaseAdmin
      .from('trip_members')
      .select('role')
      .eq('trip_id', tripId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      // Fallback: check if user is the trip creator
      try {
        const { data: trip } = await supabaseAdmin
          .from('trips')
          .select('created_by')
          .eq('id', tripId)
          .single();

        if (trip && trip.created_by === userId) {
          // Self-heal: ensure creator is recorded as owner in trip_members
          try {
            await supabaseAdmin.from('trip_members').insert({
              trip_id: tripId,
              user_id: userId,
              role: 'owner',
            });
          } catch {}

          return { hasAccess: true, role: 'owner' as TripRole, error: null };
        }
      } catch (fallbackError) {
        console.error('Error during creator fallback check:', fallbackError);
      }

      return { hasAccess: false, role: null, error: 'Not a trip member' };
    }

    const userRole = data.role as TripRole;
    const hasAccess = rolePermissions[requiredRole].includes(userRole);

    return {
      hasAccess,
      role: userRole,
      error: hasAccess ? null : 'Insufficient permissions for this action',
    };
  } catch (error) {
    console.error('Error checking trip role:', error);
    return { hasAccess: false, role: null, error: 'Failed to verify permissions' };
  }
}

/**
 * Verify user is trip owner
 */
export async function checkTripOwnership(userId: string, tripId: string) {
  const roleCheck = await checkTripRole(userId, tripId, 'owner');
  if (roleCheck.hasAccess) return roleCheck;

  // Fallback: check if user is the direct creator in trips table
  try {
    const { data: trip } = await supabaseAdmin
      .from('trips')
      .select('created_by')
      .eq('id', tripId)
      .single();

    if (trip && trip.created_by === userId) {
      return { hasAccess: true, role: 'owner' as TripRole, error: null };
    }
  } catch (err) {
    console.error('Error checking trip creator fallback:', err);
  }

  return roleCheck;
}

/**
 * Verify user can edit trip content (owner or editor)
 */
export async function checkTripEditAccess(userId: string, tripId: string) {
  return checkTripRole(userId, tripId, 'editor');
}

/**
 * Verify user can view trip (any role)
 */
export async function checkTripViewAccess(userId: string, tripId: string) {
  return checkTripRole(userId, tripId, 'viewer');
}

/**
 * Middleware function to require specific trip role
 */
export async function requireTripRole(
  userId: string,
  tripId: string,
  requiredRole: TripRole
) {
  const { hasAccess, error } = await checkTripRole(userId, tripId, requiredRole);

  if (!hasAccess) {
    return forbiddenResponse(error || 'Insufficient permissions');
  }

  return null; // No error, access granted
}

/**
 * Get all trips for user
 */
export async function getUserTrips(userId: string, limit?: number, offset?: number) {
  try {
    const resolvedLimit = typeof limit === 'number' ? limit : 20;
    const resolvedOffset = typeof offset === 'number' ? offset : 0;
    const from = Math.max(0, resolvedOffset);
    const to = from + Math.max(1, resolvedLimit) - 1;

    const { data, error, count } = await supabaseAdmin
      .from('trip_members')
      .select('trip_id, role, trips(id, title, destination, description, start_date, end_date, cover_image, created_by, currency, budget_limit, created_at)', {
        count: 'exact',
      })
      .eq('user_id', userId)
      .range(from, to);

    if (error) throw error;

    const trips = (data || [])
      .filter((item: any) => Boolean(item && item.trips))
      .map((item: any) => ({
        ...(typeof item.trips === 'object' ? item.trips : {}),
        role: item.role,
      }));

    return { trips, total: count || 0, error: null };
  } catch {
    return { trips: [], total: 0, error: 'Failed to fetch trips' };
  }
}
