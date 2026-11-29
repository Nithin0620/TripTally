import { getPlaceByName } from '@/lib/places-db';
import {
  hotelStaySchema,
  type AICurrency,
  type AIToolResult,
  type HotelStay,
} from '../schemas';
import {
  fetchRapidApiHotels,
  isRapidApiConfigured,
} from '../providers/rapidapi';
import { safeToolError, toolResult, toolSuccess, withToolCache } from './types';

export type HotelFetcher = (
  destination: string,
  checkIn?: string,
  checkOut?: string
) => Promise<HotelStay[]>;

export interface HotelToolOptions {
  limit?: number;
  fetchHotels?: HotelFetcher;
  adults?: number;
  currency?: AICurrency;
}

function normalizeHotels(hotels: HotelStay[], limit: number): HotelStay[] {
  const seen = new Set<string>();
  return hotels
    .map((hotel) => hotelStaySchema.parse(hotel))
    .filter((hotel) => {
      const key = hotel.name.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

export async function findHotels(
  destination: string,
  checkIn?: string,
  checkOut?: string,
  options: HotelToolOptions = {}
): Promise<AIToolResult<HotelStay[]>> {
  const limit = Math.max(1, Math.min(options.limit ?? 4, 12));

  return withToolCache(
    'hotels',
    { destination, checkIn, checkOut, limit },
    async () => {
      try {
        if (options.fetchHotels) {
          const fetched = await options.fetchHotels(destination, checkIn, checkOut);
          return toolSuccess(normalizeHotels(fetched, limit), 'provider');
        }

        let liveError: string | null = null;
        if (isRapidApiConfigured()) {
          try {
            const fetched = await fetchRapidApiHotels(destination, {
              checkIn,
              checkOut,
              adults: options.adults,
              currency: options.currency,
            });
            const hotels = normalizeHotels(fetched, limit);
            if (hotels.length) {
              return toolSuccess(hotels, 'provider');
            }
          } catch (error) {
            liveError = safeToolError(error, 'Live hotel lookup failed');
          }
        }

        const place = await getPlaceByName(destination);
        const hotels = normalizeHotels(
          (place?.hotels ?? []).map((hotel) => ({
            name: hotel.name,
            description: hotel.description || '',
            price_range: hotel.price_range || '',
            image: hotel.image || undefined,
          })),
          limit
        );

        if (hotels.length) {
          return toolResult(hotels, 'database', { error: liveError });
        }
        return toolResult([], 'none', {
          error: liveError ?? 'Hotel data unavailable',
        });
      } catch (error) {
        return toolResult<HotelStay[]>([], 'hotels', {
          error: safeToolError(error, 'Hotel lookup failed'),
        });
      }
    },
    3600
  );
}
