import { ApiEnvelope } from 'shared/api/investor';
import { demoPortfolio } from 'shared/api/investor/demo';
import { moneyToApproximateNumber } from 'shared/lib/formatInvestor';
import {
  CalendarData,
  CatalogItem,
  FundamentalSnapshot,
  MacroData,
  MarketData,
} from './schemas';

import { CalendarRequest } from './types';

export const demoEnvelope = <T>(data: T): ApiEnvelope<T> => ({
  data,
  meta: { source: 'demo', generatedAt: new Date().toISOString() },
});
export const demoInstruments = (): CatalogItem[] =>
  demoPortfolio({ scope: 'all' }).data.positions.map((item) => ({
    uid: item.instrumentUid,
    assetUid: item.instrumentUid,
    name: item.name,
    ticker: item.ticker,
    kind: item.instrumentType,
    currency: item.currentPrice.currency.toUpperCase(),
    lot: 1,
    figi: item.figi,
    sector: 'Демонстрационный пример',
    focusType: item.instrumentType === 'etf' ? 'equity' : undefined,
    riskLevel: item.instrumentType === 'bond' ? 'moderate' : undefined,
    floatingCoupon: item.instrumentType === 'bond' ? false : undefined,
    couponPaymentsPerYear: item.instrumentType === 'bond' ? 12 : undefined,
    maturityDate:
      item.instrumentType === 'bond' ? '2029-01-01T00:00:00Z' : undefined,
    fundamentals:
      item.instrumentType === 'share'
        ? demoFundamentals(item.instrumentUid)
        : undefined,
    exchange: 'MOEX',
    nominal:
      item.instrumentType === 'bond'
        ? { units: '1000', nano: 0, currency: 'RUB' }
        : null,
    accruedInterest: null,
    quote: {
      value: String(
        moneyToApproximateNumber(item.currentPrice) /
          (item.instrumentType === 'bond' ? 10 : 1),
      ),
      unit: item.instrumentType === 'bond' ? 'percent-nominal' : 'currency',
      currency: item.currentPrice.currency.toUpperCase(),
      observedAt: new Date().toISOString(),
    },
  }));
export const demoFundamentals = (assetUid: string): FundamentalSnapshot => ({
  assetUid,
  fetchedAt: new Date().toISOString(),
  currency: 'RUB',
  fiscalPeriodStart: '2025-01-01T00:00:00Z',
  fiscalPeriodEnd: '2025-12-31T00:00:00Z',
  metrics: {
    marketCapitalization: 100_000_000_000,
    revenueTtm: 80_000_000_000,
    ebitdaTtm: 25_000_000_000,
    netIncomeTtm: 12_000_000_000,
    epsTtm: 24,
    peRatioTtm: 8.3,
    priceToSalesTtm: 1.25,
    priceToBookTtm: 1.2,
    evToEbitdaMrq: 5,
    totalDebtToEbitdaMrq: 1.4,
    dividendYieldDailyTtm: 7.5,
    roe: 16,
    roa: 6,
  },
});
export const demoMacro = (): MacroData => ({
  fetchedAt: new Date().toISOString(),
  status: 'partial',
  warnings: ['Синтетические данные, не текущая статистика ЦБ.'],
  indicators: [
    {
      id: 'keyRate',
      value: 15,
      unit: 'percent',
      observedDate: '2026-01-01',
      period: null,
      sourceUrl: 'https://www.cbr.ru/hd_base/KeyRate/',
    },
    {
      id: 'ruonia',
      value: 14.8,
      unit: 'percent',
      observedDate: '2026-01-12',
      period: null,
      sourceUrl: 'https://www.cbr.ru/hd_base/ruonia/dynamics/',
    },
    {
      id: 'inflation',
      value: 6.5,
      unit: 'percent',
      observedDate: null,
      period: '2025-12',
      sourceUrl: 'https://www.cbr.ru/hd_base/infl/',
    },
  ],
});
export const demoMarket = (): MarketData => ({
  status: 'complete',
  warnings: [],
  items: [
    {
      uid: 'demo-imoex',
      ticker: 'IMOEX',
      name: 'Индекс МосБиржи',
      value: 2850,
      change: 1.8,
    },
    {
      uid: 'demo-rgbi',
      ticker: 'RGBI',
      name: 'Индекс государственных облигаций',
      value: 108.4,
      change: -0.6,
    },
    {
      uid: 'demo-rvi',
      ticker: 'RVI',
      name: 'Индекс волатильности',
      value: 29.7,
      change: -2.4,
    },
  ].map((item) => ({
    uid: item.uid,
    name: item.name,
    ticker: item.ticker,
    kind: 'index',
    currency: null,
    lot: null,
    nominal: null,
    accruedInterest: null,
    quote: {
      value: String(item.value),
      unit: 'points',
      currency: null,
      observedAt: new Date().toISOString(),
    },
    changePercent: item.change,
    changeFrom: new Date(Date.now() - 7 * 86_400_000).toISOString(),
  })),
});
export const demoCalendar = (request: CalendarRequest): CalendarData => {
  const selection =
    request.mode === 'portfolio' ? request : { scope: 'all' as const };
  const portfolio = demoPortfolio(selection).data;
  const instruments =
    request.mode === 'instruments'
      ? demoInstruments().filter((item) =>
          request.instrumentIds.includes(item.uid),
        )
      : demoInstruments();
  const eligible = instruments.filter((item) =>
    ['share', 'bond', 'etf'].includes(item.kind),
  );
  const from = Date.parse(request.from);
  const events = eligible
    .map((item, index) => {
      const at = new Date(from + (index + 2) * 86_400_000).toISOString();
      const holding = portfolio.positions.find(
        (position) => position.instrumentUid === item.uid,
      );
      return {
        id: `demo-${item.uid}-${at}`,
        instrumentUid: item.uid,
        name: item.name,
        ticker: item.ticker,
        kind:
          item.kind === 'bond' ? ('coupon' as const) : ('dividend' as const),
        date: at,
        dateKind:
          item.kind === 'bond' ? ('payment' as const) : ('record' as const),
        recordDate: at,
        paymentDate: item.kind === 'bond' ? at : null,
        lastBuyDate: null,
        amountPerSecurity: {
          currency: 'RUB',
          units: String(15 + index * 5),
          nano: 0,
        },
        status: 'announced' as const,
        holding:
          request.mode === 'portfolio' && holding
            ? { quantity: holding.quantity, accountIds: holding.accountIds }
            : null,
      };
    })
    .filter((item) => Date.parse(item.date) <= Date.parse(request.to));
  return {
    events,
    holdingsAsOf: request.mode === 'portfolio' ? portfolio.asOf : null,
    loadedInstruments: eligible.length,
    requestedInstruments: eligible.length,
    status: 'complete',
    warnings: [],
  };
};
