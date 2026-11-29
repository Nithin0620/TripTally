import {
  rentalOptionSchema,
  type AICurrency,
  type AIToolResult,
  type RentalOption,
} from '../schemas';
import {
  fetchRapidApiRentals,
  isRapidApiConfigured,
} from '../providers/rapidapi';
import { safeToolError, toolResult, toolSuccess, withToolCache } from './types';

export type RentalFetcher = (
  destination: string,
  options: { pickup?: string; dropoff?: string; currency: AICurrency }
) => Promise<RentalOption[]>;

export interface RentalToolOptions {
  currency?: AICurrency;
  pickup?: string;
  dropoff?: string;
  pickupDate?: string;
  dropoffDate?: string;
  countryOfResidence?: string;
  fetchRentals?: RentalFetcher;
}

function normalizeRentals(rentals: RentalOption[], currency: AICurrency): RentalOption[] {
  const seen = new Set<string>();
  return rentals
    .map((rental) =>
      rentalOptionSchema.parse({
        ...rental,
        currency: rental.currency ?? currency,
        price_per_day:
          typeof rental.price_per_day === 'number' && Number.isFinite(rental.price_per_day)
            ? rental.price_per_day
            : null,
        notes: rental.notes || 'Live availability unavailable.',
      })
    )
    .filter((rental) => {
      const key = `${rental.company}:${rental.vehicle_type}`.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export async function findRentals(
  destination: string,
  options: RentalToolOptions = {}
): Promise<AIToolResult<RentalOption[]>> {
  const currency = options.currency ?? 'INR';

  return withToolCache(
    'rentals',
    { destination, currency, pickup: options.pickup, dropoff: options.dropoff },
    async () => {
      try {
        if (options.fetchRentals) {
          const fetched = await options.fetchRentals(destination, {
            pickup: options.pickup,
            dropoff: options.dropoff,
            currency,
          });
          return toolSuccess(normalizeRentals(fetched, currency), 'provider');
        }

        if (isRapidApiConfigured()) {
          try {
            const fetched = await fetchRapidApiRentals(destination, {
              pickup: options.pickup,
              pickupDate: options.pickupDate,
              dropoffDate: options.dropoffDate,
              currency,
              countryOfResidence: options.countryOfResidence,
            });
            const rentals = normalizeRentals(fetched, currency);
            if (rentals.length) {
              return toolSuccess(rentals, 'provider');
            }
          } catch (error) {
            return toolResult([], 'none', {
              error: safeToolError(error, 'Live rental lookup failed'),
            });
          }
        }

        return toolResult([], 'none', { error: 'Live rental pricing unavailable' });
      } catch (error) {
        return toolResult<RentalOption[]>([], 'rentals', {
          error: safeToolError(error, 'Rental lookup failed'),
        });
      }
    },
    1800
  );
}
