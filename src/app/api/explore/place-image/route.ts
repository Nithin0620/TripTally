import { NextRequest, NextResponse } from 'next/server';
import { withToolCache, toolSuccess } from '@/lib/ai/tools/types';
import { resolvePlaceImages } from '@/lib/place-images';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() || '';
  if (query.length < 2) {
    return NextResponse.json({ url: null, source: 'none' }, { status: 400 });
  }

  try {
    const cached = await withToolCache(
      'explore.place.image',
      query.toLowerCase(),
      async () => {
        const resolved = await resolvePlaceImages(query, 1);
        return toolSuccess(
          {
            url: resolved.images[0] ?? null,
            source: resolved.source,
          },
          resolved.source
        );
      },
      86400
    );

    return NextResponse.json(cached.data, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      },
    });
  } catch {
    return NextResponse.json({ url: null, source: 'none' }, { status: 200 });
  }
}
