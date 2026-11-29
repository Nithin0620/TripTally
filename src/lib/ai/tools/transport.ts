import {
  transportOptionSchema,
  type AICabinClass,
  type AICurrency,
  type AIToolResult,
  type TransportOption,
} from '../schemas';
import { safeToolError, toolResult, toolSuccess, withToolCache } from './types';

export type TransportFetcher = (
  from: string,
  to: string,
  options: { currency: AICurrency; cabinClass: AICabinClass; adults: number }
) => Promise<TransportOption[]>;

export interface TransportToolOptions {
  currency?: AICurrency;
  cabinClass?: AICabinClass;
  adults?: number;
  fetchTransport?: TransportFetcher;
}

function heuristicOptions(
  from: string,
  to: string,
  currency: AICurrency,
  cabinClass: AICabinClass,
  adults: number
): TransportOption[] {
  return [
    {
      mode: 'train',
      provider: 'Rail',
      from,
      to,
      duration_minutes: 420,
      price: null,
      currency,
      notes: `Estimated for ${adults} traveller(s); live fares unavailable.`,
    },
    {
      mode: 'flight',
      provider: 'Air',
      from,
      to,
      duration_minutes: 120,
      price: null,
      currency,
      notes: `${cabinClass} cabin; live fares unavailable.`,
    },
    {
      mode: 'bus',
      provider: 'Road',
      from,
      to,
      duration_minutes: 600,
      price: null,
      currency,
      notes: `Estimated for ${adults} traveller(s); live fares unavailable.`,
    },
  ].map((option) => transportOptionSchema.parse(option));
}

function dedupeOptions(options: TransportOption[]): TransportOption[] {
  const seen = new Set<string>();
  return options.filter((option) => {
    const key = `${option.mode}:${option.provider}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function getTransportOptions(
  from: string | undefined,
  to: string,
  options: TransportToolOptions = {}
): Promise<AIToolResult<TransportOption[]>> {
  const currency = options.currency ?? 'INR';
  const cabinClass = options.cabinClass ?? 'economy';
  const adults = Math.max(1, options.adults ?? 1);
  const normalizedFrom = from?.trim().toLowerCase();
  const normalizedTo = to.trim().toLowerCase();

  if (!normalizedFrom || normalizedFrom === normalizedTo) {
    return toolResult([], 'none', {
      error: normalizedFrom ? 'Origin and destination are the same' : 'Origin not supplied',
    });
  }

  return withToolCache(
    'transport',
    { from, to, currency, cabinClass, adults },
    async () => {
      try {
        if (options.fetchTransport) {
          const fetched = await options.fetchTransport(from as string, to, {
            currency,
            cabinClass,
            adults,
          });
          const parsed = dedupeOptions(fetched.map((option) => transportOptionSchema.parse(option)));
          return toolSuccess(parsed, 'provider');
        }

        return toolResult(
          heuristicOptions(from as string, to, currency, cabinClass, adults),
          'heuristic',
          { error: 'Live transport pricing unavailable' }
        );
      } catch (error) {
        return toolResult<TransportOption[]>([], 'transport', {
          error: safeToolError(error, 'Transport lookup failed'),
        });
      }
    },
    1800
  );
}
