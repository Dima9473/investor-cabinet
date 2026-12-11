import assert from 'node:assert/strict';
import test from 'node:test';

import { companyMultiples, compoundGrowth, positionRisk } from '../src/shared/lib/calculators.ts';
import { formatFinancialNumber } from '../src/shared/lib/formatFinancialNumber.ts';

const company = { marketCap: 1000, revenue: 500, ebitda: 100, netProfit: 50, debt: 200, cash: 100, equity: 400, averageEquity: 500, averageAssets: 1000, weightedShares: 20, preferredDividends: 10 };
const risk = { capital: 100000, riskPercent: 1, entry: 100, stop: 95, target: 110, lot: 10, commissionPercent: 0, slippage: 0 };
test('company valuation uses common earnings for EPS and average equity/assets for returns', () => {
  assert.deepEqual(companyMultiples(company), { enterpriseValue: 1100, eps: 2, pe: 20, ps: 2, pb: 2.5, evEbitda: 11, debtEbitda: 2, roe: 10, roa: 5 });
});
test('losses and zero denominators are not fabricated meaningful P/E or EV/EBITDA', () => {
  const result = companyMultiples({ ...company, netProfit: -50, ebitda: 0, equity: -1, averageEquity: 0, averageAssets: 0 });
  assert.equal(result.pe, null); assert.equal(result.evEbitda, null); assert.equal(result.pb, null);
  assert.equal(result.roe, null); assert.equal(result.roa, null); assert.equal(result.eps, -3);
  assert.equal(companyMultiples({ ...company, debt: 0 }).debtEbitda, 0);
});
test('zero interest, monthly capitalization and month-end contributions have known results', () => {
  assert.equal(compoundGrowth({ initial: 1000, monthly: 100, annualRate: 0, years: 2, inflation: 0 }).value, 3400);
  const result = compoundGrowth({ initial: 1000, monthly: 100, annualRate: 12, years: 1, inflation: 5 });
  const expected = 1000 * 1.01 ** 12 + 100 * ((1.01 ** 12 - 1) / 0.01);
  assert.ok(Math.abs(result.value - expected) < 1e-8);
  assert.ok(Math.abs(result.purchasingPower - expected / 1.05) < 1e-8);
  assert.equal(result.points.length, 2); assert.equal(result.contributed, 2200);
});
test('negative return reduces capital without pretending it is an investment forecast', () => {
  const result = compoundGrowth({ initial: 1000, monthly: 0, annualRate: -12, years: 1, inflation: 0 });
  assert.ok(Math.abs(result.value - 1000 * 0.99 ** 12) < 1e-8); assert.ok(result.income < 0);
});
test('risk sizing floors whole lots and respects both risk and cash budgets', () => {
  const result = positionRisk(risk);
  assert.equal(result.lots, 20); assert.equal(result.quantity, 200); assert.equal(result.loss, 1000); assert.equal(result.potential, 2000);
  assert.ok(result.cost <= risk.capital); assert.ok(result.loss <= result.riskBudget);
  assert.equal(positionRisk({ ...risk, capital: 500, riskPercent: 100 }).lots, 0);
});
test('commissions and slippage reduce quantity; too small budget yields zero lots, not a fractional lot', () => {
  const result = positionRisk({ ...risk, commissionPercent: 0.3, slippage: 1 });
  assert.ok(result.quantity < 200); assert.ok(result.loss <= result.riskBudget); assert.ok(result.cost <= risk.capital);
  assert.equal(positionRisk({ ...risk, capital: 10 }).quantity, 0);
});
test('invalid, non-finite, fractional and overflowing scenarios are rejected', () => {
  assert.throws(() => companyMultiples({ ...company, weightedShares: 0 }));
  assert.throws(() => companyMultiples({ ...company, netProfit: NaN }));
  assert.throws(() => positionRisk({ ...risk, lot: 1.5 }));
  assert.throws(() => positionRisk({ ...risk, stop: 100 }));
  assert.throws(() => compoundGrowth({ initial: 1e12, monthly: 1e12, annualRate: 100, years: 50, inflation: 0 }));
  assert.throws(() => positionRisk({ ...risk, capital: 1e12, entry: 0.000002, stop: 0.000001, target: 0.000003, riskPercent: 100, lot: 1 }));
});
test('small nonzero amounts and ratios never turn into misleading minus zero', () => {
  assert.match(formatFinancialNumber(-0.001), /0,001/);
  assert.notEqual(formatFinancialNumber(-0.000001), '-0');
  assert.equal(formatFinancialNumber(-0), '0');
  assert.match(formatFinancialNumber(1e-12), /E/);
});
