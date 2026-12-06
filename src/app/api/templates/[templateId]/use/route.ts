import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  badRequestResponse,
  forbiddenResponse,
  serverErrorResponse,
  unauthorizedResponse,
} from '@/middleware/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { createTrip } from '@/services/trip.service';
import { TemplateItineraryItem } from '@/types';
import { buildActivityNotes } from '@/utils/activity';

function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { templateId: string } }
) {
  try {
    const auth = await authenticateUser(request);
    if (!auth.authenticated || !auth.user) {
      return unauthorizedResponse();
    }

    const templateId = params.templateId;
    const body = await request.json().catch(() => ({}));
    const startDate =
      typeof body?.start_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.start_date)
        ? body.start_date
        : new Date().toISOString().slice(0, 10);

    const { data: template, error: templateError } = await supabaseAdmin
      .from('templates')
      .select('*')
      .eq('id', templateId)
      .single();

    if (templateError || !template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    if (!template.is_public && template.created_by !== auth.user.userId) {
      return forbiddenResponse('This template is private');
    }

    const itinerary: TemplateItineraryItem[] = Array.isArray(template.itinerary)
      ? template.itinerary
      : [];
    const maxDay = itinerary.reduce(
      (max, item) => Math.max(max, Number(item.day) || 1),
      1
    );
    const days = Math.max(1, Number(template.days) || maxDay || 1);
    const endDate = addDays(startDate, days - 1);

    if (!template.title) {
      return badRequestResponse('Template is missing a title');
    }

    const { trip, error } = await createTrip(auth.user.userId, {
      title: template.title,
      destination: template.location || undefined,
      description: template.description || undefined,
      start_date: startDate,
      end_date: endDate,
      cover_image: template.cover_image || undefined,
    });

    if (error || !trip) {
      return serverErrorResponse(error || 'Failed to create trip from template');
    }

    let activityError: string | null = null;

    if (itinerary.length > 0) {
      const perDayOrder = new Map<number, number>();
      const activities = itinerary
        .filter((item) => item && typeof item.title === 'string' && item.title.trim())
        .map((item) => {
          const day = Math.max(1, Number(item.day) || 1);
          const order = perDayOrder.get(day) || 0;
          perDayOrder.set(day, order + 1);

          return {
            trip_id: trip.id,
            title: item.title.trim(),
            activity_date: addDays(startDate, day - 1),
            location: item.location || null,
            notes:
              buildActivityNotes({
                category: item.category,
                notes: item.notes,
              }) || null,
            order_index: order,
          };
        });

      if (activities.length > 0) {
        const { error: insertError } = await supabaseAdmin
          .from('activities')
          .insert(activities);

        if (insertError) {
          activityError = insertError.message;
        }
      }
    }

    await supabaseAdmin
      .from('templates')
      .update({ use_count: (Number(template.use_count) || 0) + 1 })
      .eq('id', templateId);

    return NextResponse.json({ trip, activityError }, { status: 201 });
  } catch (error) {
    console.error('Error using template:', error);
    return serverErrorResponse('Failed to create trip from template');
  }
}
