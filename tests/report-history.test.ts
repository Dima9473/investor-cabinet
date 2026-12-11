import assert from 'node:assert/strict';
import test from 'node:test';

import { parseHistoricalReports, reportCsvHeaders } from '../src/shared/lib/reportHistory.ts';
const line = 'asset,2025-01-01,2025-12-31,annual,IFRS,consolidated,RUB,1000000,100,-10,0,https://example.org/report.pdf';
const csv = (row = line) => `${reportCsvHeaders.join(',')}\r\n${row}\r\n`;
test('historical imports normalize declared units, preserve explicit zero and negative profit', () => {
  const [row] = parseHistoricalReports(`\uFEFF${csv()}`, 'asset');
  assert.equal(row.revenue, 100000000); assert.equal(row.ebitda, -10000000); assert.equal(row.netIncome, 0);
});
test('quoted CSV fields are parsed and empty financial cells remain unknown', () => {
  const [row] = parseHistoricalReports(csv(line.replace(',100,-10,0,', ',"100",,,').replace('https://example.org/report.pdf', '"https://example.org/report,a.pdf"')), 'asset');
  assert.equal(row.netIncome, null);
});
test('mismatched companies, duplicate rows, mixed units, malformed dates and executable values are rejected', () => {
  for (const data of [csv(line.replace('asset,', 'other,')), csv(`${line}\n${line}`), csv(line.replace('1000000', 'million')), csv(line.replace('2025-12-31', '2025-02-30')), csv(line.replace('100,-10,0', '=1+1,-10,0')), csv(line.replace('https://example.org', 'javascript:alert(1)//')), csv(line.replace(',annual,', ',quarter,')), csv(line.replace('report.pdf', '"report.pdf'))]) {
    assert.throws(() => parseHistoricalReports(data, 'asset'));
  }
});
test('quarter and nine-month cumulative reports retain separate period identities', () => {
  const rows = parseHistoricalReports(csv(`${line.replace('2025-12-31,annual', '2025-03-31,quarter')}\n${line.replace('2025-12-31,annual', '2025-09-30,nineMonths')}`), 'asset');
  assert.equal(rows.length, 2); assert.equal(rows[0].periodType, 'nineMonths');
});
test('unsafe asset identifiers, oversized files and too many reports are rejected', () => {
  assert.throws(() => parseHistoricalReports(csv(), '=HYPERLINK("https://bad")'));
  assert.throws(() => parseHistoricalReports('x'.repeat(1_000_001), 'asset'));
  assert.throws(() => parseHistoricalReports(csv(Array(201).fill(line).join('\n')), 'asset'));
});
