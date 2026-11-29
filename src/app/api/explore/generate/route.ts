import { NextRequest, NextResponse } from 'next/server';
import { safeErrorMessage } from '@/lib/ai/provider';
import { placeCategorySchema, type GeneratedPlace } from '@/lib/ai/schemas';
import { generatePlacesForCategory } from '@/lib/explore-ai';
import { Place } from '@/types';

/**
 * POST /api/explore/generate
 *
 * Generate AI-powered travel destinations for a given category
 *
 * Request body:
 * {
 *   category: "Beaches" | "Mountains" | "Cities" | "Spiritual" | "Luxury"
 * }
 *
 * Response:
 * {
 *   places: Place[],
 *   success: boolean,
 *   error?: string
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { category?: string };
    const parsed = placeCategorySchema.safeParse(body.category);

    if (!parsed.success) {
      return NextResponse.json(
        {
          places: [],
          success: false,
          error: `Invalid category. Must be one of: ${placeCategorySchema.options.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const category = parsed.data;
    const generatedPlaces: GeneratedPlace[] = await generatePlacesForCategory(category);

    const places: Place[] = generatedPlaces.map((place, idx) => ({
      id: `ai-${Date.now()}-${idx}`,
      name: place.name,
      category,
      state: place.state,
      description: place.description,
      best_time_to_visit: place.best_time_to_visit,
      avg_budget: place.avg_budget,
      travel_duration: place.travel_duration,
      hero_image: `https://images.unsplash.com/photo-${1506905925346}-21bda4d32df4}?w=1200&q=80`,
      gallery_images: [
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',
        'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=600&q=80',
        'https://images.unsplash.com/photo-1502632928485-d3a5aefccf4f?w=600&q=80',
      ],
      hotels: [
        {
          name: `Luxury Resort in ${place.name}`,
          image: 'https://images.unsplash.com/photo-1571508601155-1e6dff1e5744?w=400&q=80',
          description: 'Premium 5-star hotel with world-class amenities and service',
          price_range: '₹10,000 - ₹25,000 per night',
        },
        {
          name: `Boutique Hotel in ${place.name}`,
          image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400&q=80',
          description: 'Contemporary boutique property with personalized service',
          price_range: '₹5,000 - ₹12,000 per night',
        },
        {
          name: `Heritage Guesthouse in ${place.name}`,
          image: 'https://images.unsplash.com/photo-1507238691854-56c1cbbb4b39?w=400&q=80',
          description: 'Charming property preserving local architecture and culture',
          price_range: '₹2,000 - ₹5,000 per night',
        },
      ],
      restaurants: [
        {
          name: `Traditional ${place.name} Cuisine`,
          image: 'https://images.unsplash.com/photo-1498855926480-d98e83099315?w=400&q=80',
          description: 'Authentic local restaurant serving traditional regional dishes',
          cuisine: 'Regional Indian',
        },
        {
          name: `Modern ${place.name} Bistro`,
          image: 'https://images.unsplash.com/photo-1504674900150-2b5e1c6b0c0e?w=400&q=80',
          description: 'Contemporary dining with fusion of traditional and international flavors',
          cuisine: 'Fusion & Modern',
        },
        {
          name: 'Rooftop Dining Experience',
          image: 'https://images.unsplash.com/photo-1550632066-e89685900b29?w=400&q=80',
          description: 'Premium restaurant with views and curated tasting menus',
          cuisine: 'Fine Dining',
        },
      ],
      created_at: new Date().toISOString(),
    }));

    return NextResponse.json({
      places,
      success: true,
    });
  } catch (error) {
    console.error('Error generating places:', error);

    return NextResponse.json(
      {
        places: [],
        success: false,
        error: safeErrorMessage(error),
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/explore/generate
 *
 * Method not allowed - use POST instead
 */
export async function GET() {
  return NextResponse.json(
    {
      error: 'Method not allowed. Use POST request instead.',
      example: {
        method: 'POST',
        body: { category: 'Beaches' },
      },
    },
    { status: 405 }
  );
}
