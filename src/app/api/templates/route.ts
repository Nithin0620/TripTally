// ============================================
// POST /api/templates - Create template
// GET /api/templates - List templates
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser, badRequestResponse, serverErrorResponse } from '@/middleware/auth';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * POST /api/templates - Create template
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateUser(request);

    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const body = await request.json();
    const { title, location, days, budget_range, description, cover_image, itinerary, is_public } = body;

    // Validation
    if (!title) {
      return badRequestResponse('Missing required field: title');
    }

    if (itinerary !== undefined && !Array.isArray(itinerary)) {
      return badRequestResponse('itinerary must be an array');
    }

    const { data: template, error } = await supabaseAdmin
      .from('templates')
      .insert({
        title,
        location,
        days,
        budget_range,
        description,
        cover_image,
        itinerary: itinerary ?? [],
        is_public: is_public ?? true,
        created_by: auth.user!.userId,
      })
      .select()
      .single();

    if (error) {
      return serverErrorResponse(error.message);
    }

    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    console.error('Error creating template:', error);
    return serverErrorResponse('Failed to create template');
  }
}

/**
 * GET /api/templates - List templates
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includePrivate = searchParams.get('includePrivate') === 'true';

    let query = supabaseAdmin
      .from('templates')
      .select(
        `
        *,
        users!created_by(id, name, email, profile_image)
      `
      );

    // Filter by public/private
    if (!includePrivate) {
      query = query.eq('is_public', true);
    }

    const { data: templates, error } = await query.order('created_at', {
      ascending: false,
    });

    if (error) {
      return serverErrorResponse(error.message);
    }

    const templateRows = templates || [];
    const { data: ratings } = await supabaseAdmin
      .from('ratings')
      .select('target_id, rating')
      .eq('target_type', 'template');

    const ratingTotals = new Map<string, { sum: number; count: number }>();
    (ratings || []).forEach((rating) => {
      const current = ratingTotals.get(rating.target_id) || { sum: 0, count: 0 };
      ratingTotals.set(rating.target_id, {
        sum: current.sum + Number(rating.rating),
        count: current.count + 1,
      });
    });

    const enrichedTemplates = templateRows.map((template) => {
      const total = ratingTotals.get(template.id);
      return {
        ...template,
        rating_average: total ? Number((total.sum / total.count).toFixed(1)) : 0,
        rating_count: total?.count || 0,
      };
    });

    return NextResponse.json({ templates: enrichedTemplates }, { status: 200 });
  } catch (error) {
    console.error('Error fetching templates:', error);
    return serverErrorResponse('Failed to fetch templates');
  }
}
