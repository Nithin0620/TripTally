import {
  aiCurrencySchema,
  currencyConversionSchema,
  type AIToolResult,
  type CurrencyConversion,
} from '../schemas';
import { toolResult, toolSuccess, withToolCache } from './types';

export interface CurrencyToolOptions {
  rate?: number;
}

function conversion(
  amount: number,
  from: string,
  to: string,
  rate: number | null
): CurrencyConversion {
  return currencyConversionSchema.parse({
    amount,
    from,
    to,
    rate,
    converted_amount: rate === null ? null : Math.round(amount * rate * 100) / 100,
  });
}

export async function convertCurrency(
  amount: number,
  from: string,
  to: string,
  options: CurrencyToolOptions = {}
): Promise<AIToolResult<CurrencyConversion>> {
  const fromParsed = aiCurrencySchema.safeParse(from);
  const toParsed = aiCurrencySchema.safeParse(to);

  if (!Number.isFinite(amount) || amount < 0) {
    return toolResult(conversion(0, from, to, null), 'none', { error: 'Invalid amount' });
  }
  if (!fromParsed.success || !toParsed.success) {
    return toolResult(conversion(amount, from, to, null), 'none', {
      error: 'Unsupported currency code',
    });
  }

  return withToolCache(
    'currency',
    { amount, from, to, rate: options.rate ?? null },
    async () => {
      if (from === to) {
        return toolSuccess(conversion(amount, from, to, 1), 'identity');
      }

      if (typeof options.rate !== 'number' || !Number.isFinite(options.rate) || options.rate <= 0) {
        return toolResult(conversion(amount, from, to, null), 'none', {
          error: 'Live exchange rates unavailable; supply an explicit rate',
        });
      }

      return toolSuccess(conversion(amount, from, to, options.rate), 'explicit-rate');
    },
    3600
  );
}
