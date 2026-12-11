import assert from 'node:assert/strict';
import test from 'node:test';

import {
  earliestInvestmentOpening,
  moscowDate,
  overviewRange,
  parseOverviewPeriod,
  validateOverviewDates,
} from '../src/pages/Overview/model/period.ts';

const now = new Date('2026-10-03T12:00:00Z');

test('preset includes seven Moscow calendar days and stops at the current instant', () => {
  const range = overviewRange({ period: '1w' }, now);
  assert.equal(range.fromDate, '2026-09-27');
  assert.equal(range.toDate, '2026-10-03');
  assert.equal(range.from, '2026-09-26T21:00:00.000Z');
  assert.equal(range.to, now.toISOString());
});

test('all-time starts exactly at account opening and is not limited to 365 days', () => {
  const openedAt = earliestInvestmentOpening([{ openedAt: '2012-03-18T10:30:00Z' }, { openedAt: '2023-11-02T00:00:00Z' }]);
  const range = overviewRange({ period: 'all', openedAt }, now);
  assert.equal(parseOverviewPeriod('all'), 'all');
  assert.equal(range.from, '2012-03-18T10:30:00.000Z');
  assert.equal(range.fromDate, '2012-03-18');
  assert.equal(range.to, now.toISOString());
  assert.equal(range.error, null);
  assert.equal(earliestInvestmentOpening([{ openedAt: '2023-11-02T00:00:00Z' }]), '2023-11-02T00:00:00.000Z');
});

test('all-time never substitutes a year for missing or invalid opening dates', () => {
  for (const openedAt of [undefined, 'invalid', '2026-10-04T00:00:00Z']) {
    const range = overviewRange({ period: 'all', openedAt }, now);
    assert.ok(range.error);
    assert.equal(range.from, undefined);
  }
  assert.equal(earliestInvestmentOpening([]), undefined);
  assert.equal(earliestInvestmentOpening([{ openedAt: '2022-01-01T00:00:00Z' }, {}]), undefined);
});

test('custom range includes the entire last historical day', () => {
  const range = overviewRange(
    { period: 'custom', from: '2026-09-10', to: '2026-09-12' },
    now,
  );
  assert.equal(range.from, '2026-09-09T21:00:00.000Z');
  assert.equal(range.to, '2026-09-12T20:59:59.999Z');
  assert.equal(range.error, null);
});

test('invalid, reversed, future and excessive custom ranges never produce a request', () => {
  for (const [from, to] of [
    ['2026-02-30', '2026-03-01'],
    ['', '2026-09-12'],
    ['2026-09-13', '2026-09-12'],
    ['2026-09-12', '2026-10-04'],
    ['2025-10-02', '2026-10-03'],
  ]) {
    const range = overviewRange({ period: 'custom', from, to }, now);
    assert.ok(range.error);
    assert.equal(range.from, undefined);
    assert.equal(range.to, undefined);
  }
});

test('one-day and leap-day ranges are valid, and the 365-day limit is inclusive', () => {
  assert.equal(
    validateOverviewDates('2024-02-29', '2024-02-29', '2026-10-03'),
    null,
  );
  const range = overviewRange({ period: '1y' }, now);
  assert.equal(
    validateOverviewDates(range.fromDate, range.toDate, '2026-10-03'),
    null,
  );
});

test('Moscow date rolls over independently of the browser timezone and unknown presets default safely', () => {
  assert.equal(moscowDate(new Date('2026-10-03T21:30:00Z')), '2026-10-04');
  assert.equal(parseOverviewPeriod('invalid'), '1m');
});
