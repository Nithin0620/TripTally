import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  serverErrorResponse,
  unauthorizedResponse,
} from '@/middleware/auth';
import { deleteRating } from '@/services/rating.service';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { ratingId: string } }
) {
  try {
    const auth = await authenticateUser(request);
    if (!auth.authenticated || !auth.user) {
      return unauthorizedResponse();
    }

    const { success, error } = await deleteRating(
      params.ratingId,
      auth.user.userId
    );

    if (error) {
      return serverErrorResponse(error);
    }

    return NextResponse.json({ success }, { status: 200 });
  } catch (error) {
    console.error('DELETE /api/ratings/[ratingId] error:', error);
    return serverErrorResponse('Failed to delete rating');
  }
}
