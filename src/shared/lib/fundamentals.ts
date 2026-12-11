import { FundamentalSnapshot } from 'shared/api/market/schemas';
import { formatFinancialNumber } from './formatFinancialNumber';

export const fundamentalLabels: Record<
  keyof FundamentalSnapshot['metrics'],
  { label: string; unit: 'currency' | 'multiple' | 'percent' }
> = {
  marketCapitalization: { label: 'Капитализация', unit: 'currency' },
  revenueTtm: { label: 'Выручка · TTM', unit: 'currency' },
  ebitdaTtm: { label: 'EBITDA · TTM', unit: 'currency' },
  netIncomeTtm: { label: 'Чистая прибыль · TTM', unit: 'currency' },
  epsTtm: { label: 'EPS · TTM', unit: 'currency' },
  peRatioTtm: { label: 'P/E · TTM', unit: 'multiple' },
  priceToSalesTtm: { label: 'P/S · TTM', unit: 'multiple' },
  priceToBookTtm: { label: 'P/B · TTM', unit: 'multiple' },
  evToEbitdaMrq: { label: 'EV/EBITDA · MRQ', unit: 'multiple' },
  totalDebtToEbitdaMrq: { label: 'Долг/EBITDA · MRQ', unit: 'multiple' },
  dividendYieldDailyTtm: { label: 'Дивдоходность · TTM', unit: 'percent' },
  roe: { label: 'ROE', unit: 'percent' },
  roa: { label: 'ROA', unit: 'percent' },
};
export const formatFundamental = (
  value: number | null | undefined,
  unit: 'currency' | 'multiple' | 'percent',
  currency?: string | null,
) => {
  if (value == null || !Number.isFinite(value)) {
    return '—';
  }
  const formatted = formatFinancialNumber(value);
  if (unit === 'percent') {
    return `${formatted}%`;
  }
  if (unit === 'multiple') {
    return `${formatted}×`;
  }
  return `${formatted} ${currency ?? '(валюта неизвестна)'}`;
};
