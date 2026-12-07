// ============================================
// GET /api/trips/[tripId] - Get trip details
// PUT /api/trips/[tripId] - Update trip
// DELETE /api/trips/[tripId] - Delete trip
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser, badRequestResponse, serverErrorResponse } from '@/middleware/auth';
import {
  checkTripViewAccess,
  checkTripOwnership,
} from '@/middleware/role';
import {
  getTrip,
  updateTrip,
  deleteTrip,
} from '@/services/trip.service';
import { forbiddenResponse } from '@/middleware/auth';
import { notifyTripMembers } from '@/services/notification.service';

/**
 * GET /api/trips/[tripId] - Get trip details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tripId: string } }
) {
  try {
    const auth = await authenticateUser(request);

    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const { tripId } = params;

    // Check access
    const { hasAccess, error: roleError } = await checkTripViewAccess(
      auth.user!.userId,
      tripId
    );

    if (!hasAccess) {
      return forbiddenResponse(roleError ?? undefined);
    }

    const { trip, members, activities, expenses, error } = await getTrip(tripId);

    if (error) {
      return serverErrorResponse(error);
    }

    return NextResponse.json(
      { trip, members, activities, expenses },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching trip:', error);
    return serverErrorResponse('Failed to fetch trip');
  }
}

/**
 * PUT /api/trips/[tripId] - Update trip
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { tripId: string } }
) {
  try {
    const auth = await authenticateUser(request);

    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const { tripId } = params;

    // Check ownership (only owner can update trip)
    const { hasAccess, error: roleError } = await checkTripOwnership(
      auth.user!.userId,
      tripId
    );

    if (!hasAccess) {
      return forbiddenResponse(roleError ?? undefined);
    }

    const body = await request.json();
    const { title, destination, description, start_date, end_date, cover_image, currency, budget_limit } = body;

    if (destination !== undefined && typeof destination !== 'string') {
      return badRequestResponse('destination must be a string');
    }

    const { trip: existingTrip } = await getTrip(tripId);
    const effectiveStart = start_date || existingTrip?.start_date;
    const effectiveEnd = end_date || existingTrip?.end_date;
    const startTime = effectiveStart ? new Date(effectiveStart).getTime() : NaN;
    const endTime = effectiveEnd ? new Date(effectiveEnd).getTime() : NaN;
    if (Number.isNaN(startTime) || Number.isNaN(endTime) || startTime > endTime) {
      return badRequestResponse('start_date and end_date must be valid dates with start_date on or before end_date');
    }

    const updateData = {
      ...(title && { title }),
      ...(destination !== undefined && { destination }),
      ...(description !== undefined && { description }),
      ...(start_date && { start_date }),
      ...(end_date && { end_date }),
      ...(cover_image !== undefined && { cover_image }),
      ...(currency && { currency }),
      ...(budget_limit !== undefined && { budget_limit }),
    };

    const { trip, error } = await updateTrip(tripId, updateData);

    if (error) {
      return serverErrorResponse(error);
    }

    if (trip) {
      const { error: notificationError } = await notifyTripMembers(
        tripId,
        {
          type: 'trip_updated',
          title: 'Trip details updated',
          message: `${trip.title} was updated by a trip owner.`,
          trip_id: tripId,
          data: { updatedFields: Object.keys(updateData) },
        },
        { excludeUserId: auth.user!.userId }
      );

      if (notificationError) {
        console.warn('Trip updated but notification failed:', notificationError);
      }
    }

    return NextResponse.json({ trip }, { status: 200 });
  } catch (error) {
    console.error('Error updating trip:', error);
    return serverErrorResponse('Failed to update trip');
  }
}

/**
 * DELETE /api/trips/[tripId] - Delete trip
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { tripId: string } }
) {
  try {
    const auth = await authenticateUser(request);

    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const { tripId } = params;

    // Check ownership (only owner can delete trip)
    const { hasAccess, error: roleError } = await checkTripOwnership(
      auth.user!.userId,
      tripId
    );

    if (!hasAccess) {
      return forbiddenResponse(roleError ?? undefined);
    }

    const { error } = await deleteTrip(tripId);

    if (error) {
      return serverErrorResponse(error);
    }

    return NextResponse.json({ message: 'Trip deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting trip:', error);
    return serverErrorResponse('Failed to delete trip');
  }
}
