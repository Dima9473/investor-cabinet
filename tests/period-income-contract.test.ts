import assert from 'node:assert/strict';
import test from 'node:test';

import { analyticsDataSchema } from '../src/shared/api/investor/schemas.ts';

const money = { currency: 'RUB', units: '1', nano: 0 };
const base = {
  accountId: 'a', accountIds: ['a'], scope: 'account',
  asOf: '2026-10-03T10:00:00.000Z', baseCurrency: 'RUB',
  contribution: [], income: [], performance: [],
  quality: { coveragePercent: 0, estimated: false, methodology: 'unavailable', warnings: [] },
  risk: { diversificationScore: null, largestPositionPercent: null, maxDrawdownPercent: null, volatilityPercent: null },
};
const calculated = {
  status: 'calculated', from: '2026-09-03T21:00:00.000Z', to: base.asOf,
  estimated: true, methodology: 'operations-reconstruction', returnPercent: null,
  amount: money, startValue: money, endValue: money, deposits: money, withdrawals: money, warnings: [],
};

test('legacy analytics without period income remains compatible', () => {
  assert.equal(analyticsDataSchema.safeParse(base).success, true);
});

test('calculated income requires all money values and normalizes currency', () => {
  const parsed = analyticsDataSchema.parse({ ...base, periodIncome: calculated });
  assert.equal(parsed.periodIncome?.amount?.currency, 'rub');
  assert.equal(analyticsDataSchema.safeParse({ ...base, periodIncome: { ...calculated, amount: null } }).success, false);
});

test('unavailable income cannot carry a partial or fabricated financial result', () => {
  const unavailable = { ...calculated, status: 'unavailable', amount: null, startValue: null, endValue: null, deposits: null, withdrawals: null };
  assert.equal(analyticsDataSchema.safeParse({ ...base, periodIncome: unavailable }).success, true);
  assert.equal(analyticsDataSchema.safeParse({ ...base, periodIncome: { ...unavailable, amount: money } }).success, false);
});

test('mixed currencies cannot enter the period income card', () => {
  assert.equal(analyticsDataSchema.safeParse({ ...base, periodIncome: { ...calculated, startValue: { ...money, currency: 'USD' } } }).success, false);
});

test('invalid date and an unrecognized calculation method fail at the API boundary', () => {
  for (const change of [{ from: 'bad date' }, { methodology: 'current-holdings-backcast' }]) {
    assert.equal(analyticsDataSchema.safeParse({ ...base, periodIncome: { ...calculated, ...change } }).success, false);
  }
});
