export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  shortLabel: string;
  rateFromInr: number;
  locale: string;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'INR (₹)',
    shortLabel: 'INR ₹',
    rateFromInr: 1,
    locale: 'en-IN',
    decimals: 0,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD ($)',
    shortLabel: 'USD $',
    rateFromInr: 0.012,
    locale: 'en-US',
    decimals: 2,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'EUR (€)',
    shortLabel: 'EUR €',
    rateFromInr: 0.011,
    locale: 'en-IE',
    decimals: 2,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'GBP (£)',
    shortLabel: 'GBP £',
    rateFromInr: 0.0095,
    locale: 'en-GB',
    decimals: 2,
  },
};

export const CURRENCY_LIST: CurrencyConfig[] = [
  CURRENCIES.INR,
  CURRENCIES.USD,
  CURRENCIES.EUR,
  CURRENCIES.GBP,
];

export function parseCurrencyCode(input?: string | null): CurrencyCode {
  if (!input) return 'INR';
  const upper = input.toUpperCase();
  if (upper.startsWith('USD') || upper.includes('$')) return 'USD';
  if (upper.startsWith('EUR') || upper.includes('€')) return 'EUR';
  if (upper.startsWith('GBP') || upper.includes('£')) return 'GBP';
  return 'INR';
}

export function convertFromInr(amountInr: number, currency: CurrencyCode): number {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.INR;
  const converted = amountInr * cfg.rateFromInr;
  if (cfg.decimals === 0) return Math.round(converted);
  return Math.round(converted * 100) / 100;
}

export function formatCurrencyFromInr(amountInr: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.INR;
  const val = convertFromInr(amountInr, currency);
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    }).format(val);
  } catch {
    return `${cfg.symbol}${val.toLocaleString(cfg.locale)}`;
  }
}

/**
 * Converts descriptive INR strings (e.g. "₹2,800 – ₹4,500 per night" or "Under ₹10,000")
 * dynamically into the currently selected header currency.
 */
export function convertInrText(text: string, currency: CurrencyCode = 'INR'): string {
  if (!text || currency === 'INR') return text;
  return text.replace(/₹\s?([\d,]+(?:\.\d+)?)/g, (_match, rawNum: string) => {
    const num = Number(rawNum.replace(/,/g, ''));
    if (!Number.isFinite(num) || num <= 0) return _match;
    return formatCurrencyFromInr(num, currency);
  });
}
