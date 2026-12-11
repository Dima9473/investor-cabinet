import { z } from 'zod';

import { moneySchema } from 'shared/api/investor/schemas';

const timestamp = z.string().datetime({ offset: true });
const decimal = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/)
  .refine((value) => Number.isFinite(Number(value)));
const quality = {
  status: z.enum(['complete', 'partial']),
  warnings: z.array(z.string()),
};
const unit = z.enum(['currency', 'percent-nominal', 'points']);
export const instrumentSchema = z.object({
  uid: z.string().min(1),
  name: z.string().min(1),
  ticker: z.string().min(1),
  kind: z.enum([
    'share',
    'bond',
    'etf',
    'index',
    'currency',
    'future',
    'other',
  ]),
  currency: z.string().nullable(),
  figi: z.string().optional(),
  isin: z.string().optional(),
  lot: z.number().int().positive().nullable(),
  sector: z.string().optional(),
  exchange: z.string().optional(),
  country: z.string().optional(),
  maturityDate: timestamp.optional(),
  nominal: moneySchema.nullable(),
  accruedInterest: moneySchema.nullable(),
  assetUid: z.string().optional(),
  riskLevel: z.enum(['low', 'moderate', 'high']).optional(),
  couponPaymentsPerYear: z.number().int().nonnegative().optional(),
  floatingCoupon: z.boolean().optional(),
  amortization: z.boolean().optional(),
  perpetual: z.boolean().optional(),
  focusType: z.string().optional(),
});
const nullableMetric = z.number().finite().nullable();
export const fundamentalSnapshotSchema = z.object({
  assetUid: z.string().min(1),
  fetchedAt: timestamp,
  currency: z.string().nullable(),
  fiscalPeriodStart: timestamp.nullable(),
  fiscalPeriodEnd: timestamp.nullable(),
  metrics: z.object({
    marketCapitalization: nullableMetric,
    revenueTtm: nullableMetric,
    ebitdaTtm: nullableMetric,
    netIncomeTtm: nullableMetric,
    epsTtm: nullableMetric,
    peRatioTtm: nullableMetric,
    priceToSalesTtm: nullableMetric,
    priceToBookTtm: nullableMetric,
    evToEbitdaMrq: nullableMetric,
    totalDebtToEbitdaMrq: nullableMetric,
    dividendYieldDailyTtm: nullableMetric,
    roe: nullableMetric,
    roa: nullableMetric,
  }),
});
export const fundamentalsDataSchema = z.object({
  ...quality,
  instrumentUid: z.string().min(1),
  snapshot: fundamentalSnapshotSchema.nullable(),
  fetchedAt: timestamp,
});
export const catalogItemSchema = instrumentSchema.extend({
  fundamentals: fundamentalSnapshotSchema.nullable().optional(),
  quote: z
    .object({
      value: decimal,
      unit,
      currency: z.string().nullable(),
      observedAt: timestamp.nullable(),
    })
    .nullable(),
});
export const catalogDataSchema = z.object({
  ...quality,
  items: z.array(catalogItemSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  facets: z
    .object({
      currencies: z.array(z.string()),
      sectors: z.array(z.string()),
      focusTypes: z.array(z.string()),
    })
    .optional(),
});
export const instrumentDataSchema = z.object({
  ...quality,
  instrument: catalogItemSchema,
});
export const historyDataSchema = z.object({
  ...quality,
  instrument: instrumentSchema,
  unit,
  points: z.array(z.object({ at: timestamp, value: decimal })),
});
export const eventSchema = z.object({
  id: z.string().min(1),
  instrumentUid: z.string().min(1),
  name: z.string(),
  ticker: z.string(),
  kind: z.enum(['dividend', 'coupon', 'redemption', 'report']),
  date: timestamp,
  dateKind: z.enum(['record', 'payment', 'report', 'event']),
  paymentDate: timestamp.nullable(),
  recordDate: timestamp.nullable(),
  lastBuyDate: timestamp.nullable(),
  amountPerSecurity: moneySchema.nullable(),
  status: z.enum(['announced', 'cancelled']),
  holding: z
    .object({ quantity: decimal, accountIds: z.array(z.string()) })
    .nullable(),
});
export const calendarDataSchema = z.object({
  ...quality,
  events: z.array(eventSchema),
  requestedInstruments: z.number().int().nonnegative(),
  loadedInstruments: z.number().int().nonnegative(),
  holdingsAsOf: timestamp.nullable(),
});
export const marketDataSchema = z.object({
  ...quality,
  items: z.array(
    catalogItemSchema.extend({
      changePercent: z.number().finite().nullable(),
      changeFrom: timestamp.nullable(),
    }),
  ),
});
export type CatalogItem = z.infer<typeof catalogItemSchema>;
export type CatalogKind = 'share' | 'bond' | 'etf' | 'index';
export type CalendarEvent = z.infer<typeof eventSchema>;
export type CalendarData = z.infer<typeof calendarDataSchema>;
export type CatalogData = z.infer<typeof catalogDataSchema>;
export type InstrumentData = z.infer<typeof instrumentDataSchema>;
export type HistoryData = z.infer<typeof historyDataSchema>;
export type MarketData = z.infer<typeof marketDataSchema>;
export type FundamentalSnapshot = z.infer<typeof fundamentalSnapshotSchema>;
export type FundamentalsData = z.infer<typeof fundamentalsDataSchema>;
export const macroDataSchema = z.object({
  ...quality,
  fetchedAt: timestamp,
  indicators: z.array(
    z.object({
      id: z.enum(['keyRate', 'ruonia', 'inflation']),
      value: nullableMetric,
      unit: z.literal('percent'),
      observedDate: z.string().date().nullable(),
      period: z
        .string()
        .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
        .nullable(),
      sourceUrl: z.string().url(),
    }),
  ),
});
export type MacroData = z.infer<typeof macroDataSchema>;
export const companyComparisonDataSchema = z.object({
  ...quality,
  companies: z.array(z.object({
    requestedId: z.string().min(1), instrument: instrumentSchema.nullable(),
    snapshot: fundamentalSnapshotSchema.nullable(), warnings: z.array(z.string()),
  })).min(2).max(4),
});
export const reportHistoryDataSchema = z.object({
  ...quality, instrumentUid: z.string().min(1), from: timestamp, to: timestamp,
  events: z.array(z.object({
    id: z.string(), reportDate: timestamp,
    periodYear: z.number().int().nullable(), periodNumber: z.number().int().nullable(),
    periodType: z.enum(['annual', 'quarter', 'semiannual', 'unknown']),
  })),
});
export type CompanyComparisonData = z.infer<typeof companyComparisonDataSchema>;
export type ReportHistoryData = z.infer<typeof reportHistoryDataSchema>;
